import type { PublicProfile } from "@/lib/schema/profile";
import type {
  AnswerRecord,
  ExperienceState,
  GameResult,
} from "@/engine/types";

export type ExperienceAction =
  | { type: "UNLOCK_TIME" }
  | { type: "PASSCODE_SOLVED" }
  | { type: "START_INVESTIGATION" }
  | { type: "SUBMIT_ANSWER"; answer: AnswerRecord }
  | { type: "NEXT_QUESTION"; totalQuestions: number }
  | { type: "COMPLETE_GAME"; result: GameResult; totalGames: number }
  | { type: "FINISH_TWIST" }
  | { type: "BLOW_CANDLE"; index: number }
  | { type: "BLOW_ALL_CANDLES" }
  | { type: "SKIP_TO_CELEBRATION" }
  | { type: "REPLAY"; candleCount: number };

export function getInitialStage(profile: PublicProfile): ExperienceState["stage"] {
  if (profile.unlockAt) {
    const unlockTime = new Date(profile.unlockAt).getTime();
    if (!Number.isNaN(unlockTime) && unlockTime > Date.now()) {
      return "LOCKED";
    }
  }
  if (profile.hasPasscode) {
    return "PASSCODE";
  }
  return "INTRO";
}

export function createInitialState(
  profile: PublicProfile,
  candleCount = 5,
  seedOffset = 0
): ExperienceState {
  return {
    stage: getInitialStage(profile),
    questionIndex: 0,
    answers: [],
    showingReaction: null,
    suspicion: 18,
    callbacks: {},
    gameIndex: 0,
    gameResults: [],
    candlesLit: Array.from({ length: candleCount }, () => true),
    candlesExtinguished: false,
    seedOffset,
  };
}

export function experienceReducer(
  state: ExperienceState,
  action: ExperienceAction
): ExperienceState {
  switch (action.type) {
    case "UNLOCK_TIME":
      return { ...state, stage: "INTRO" };

    case "PASSCODE_SOLVED":
      return { ...state, stage: "INTRO" };

    case "START_INVESTIGATION":
      return {
        ...state,
        stage: "INTERROGATION",
        questionIndex: 0,
        showingReaction: null,
      };

    case "SUBMIT_ANSWER": {
      const nextSuspicion = Math.max(
        5,
        Math.min(99, state.suspicion + action.answer.suspicionDelta)
      );
      const nextCallbacks = { ...state.callbacks };
      if (action.answer.callbackId && action.answer.callbackValue) {
        nextCallbacks[action.answer.callbackId] = action.answer.callbackValue;
      }
      return {
        ...state,
        suspicion: nextSuspicion,
        answers: [...state.answers, action.answer],
        showingReaction: action.answer,
        callbacks: nextCallbacks,
      };
    }

    case "NEXT_QUESTION": {
      const nextIdx = state.questionIndex + 1;
      if (nextIdx >= action.totalQuestions) {
        return {
          ...state,
          showingReaction: null,
          stage: "MINI_GAME",
          gameIndex: 0,
        };
      }
      return {
        ...state,
        questionIndex: nextIdx,
        showingReaction: null,
      };
    }

    case "COMPLETE_GAME": {
      const nextResults = [...state.gameResults, action.result];
      const nextGameIdx = state.gameIndex + 1;
      if (nextGameIdx >= action.totalGames) {
        return {
          ...state,
          gameResults: nextResults,
          suspicion: 100,
          stage: "PLOT_TWIST",
        };
      }
      return {
        ...state,
        gameResults: nextResults,
        gameIndex: nextGameIdx,
      };
    }

    case "FINISH_TWIST":
      return {
        ...state,
        stage: "CELEBRATION",
      };

    case "BLOW_CANDLE": {
      const updated = state.candlesLit.map((lit, i) =>
        i === action.index ? false : lit
      );
      const allOut = updated.every((lit) => !lit);
      return {
        ...state,
        candlesLit: updated,
        candlesExtinguished: allOut,
      };
    }

    case "BLOW_ALL_CANDLES":
      return {
        ...state,
        candlesLit: state.candlesLit.map(() => false),
        candlesExtinguished: true,
      };

    case "SKIP_TO_CELEBRATION":
      return {
        ...state,
        stage: "CELEBRATION",
      };

    case "REPLAY":
      return {
        stage: "INTRO",
        questionIndex: 0,
        answers: [],
        showingReaction: null,
        suspicion: 18,
        callbacks: {},
        gameIndex: 0,
        gameResults: [],
        candlesLit: Array.from({ length: action.candleCount }, () => true),
        candlesExtinguished: false,
        seedOffset: state.seedOffset + 1,
      };

    default:
      return state;
  }
}

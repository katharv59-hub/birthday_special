import type { PublicProfile } from "@/lib/schema/profile";
import type { ExperienceState } from "@/engine/types";

export type ExperienceAction =
  | { type: "UNLOCK_TIME" }
  | { type: "PASSCODE_SOLVED" }
  | { type: "ACCEPT_WELCOME" }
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
  return "WELCOME";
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
    suspicion: 0,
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
      return { ...state, stage: "WELCOME" };

    case "PASSCODE_SOLVED":
      return { ...state, stage: "WELCOME" };

    case "ACCEPT_WELCOME":
      return { ...state, stage: "CELEBRATION" };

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
        stage: "WELCOME",
        questionIndex: 0,
        answers: [],
        showingReaction: null,
        suspicion: 0,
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

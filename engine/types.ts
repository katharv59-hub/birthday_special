import type { AvoidTopic, MiniGameId, RoastLevel } from "@/lib/schema/profile";

export type SlotName =
  | "name"
  | "nickname"
  | "trait"
  | "habit"
  | "insideJoke"
  | "catchphrase"
  | "favoriteFood"
  | "hobby"
  | "show"
  | "incident";

export type QuestionKind =
  | "choice"
  | "slider"
  | "speed-tap"
  | "lie-detector"
  | "rank";

export type ReactionEffect = "shake" | "stamp" | "glitch" | "flash" | "none";

export interface QuestionOptionTemplate {
  id: string;
  label: string;
  reaction: string | string[];
  suspicionDelta: number;
  effect?: ReactionEffect;
  callbackValue?: string;
}

export interface QuestionTemplate {
  id: string;
  kind: QuestionKind;
  prompt: string;
  subtitle?: string;
  options?: QuestionOptionTemplate[];
  sliderConfig?: {
    minLabel: string;
    maxLabel: string;
    lowReaction: string;
    midReaction: string;
    highReaction: string;
  };
  rankItems?: string[];
  rankReaction?: string;
  requires?: SlotName[];
  prefers?: SlotName[];
  tags: (AvoidTopic | string)[];
  minRoast: RoastLevel;
  maxRoast: RoastLevel;
  weight: number;
  phase: "warmup" | "core" | "peak" | "cooldown";
  callbackId?: string;
}

export interface RenderedOption {
  id: string;
  label: string;
  reaction: string;
  suspicionDelta: number;
  effect: ReactionEffect;
  callbackValue?: string;
}

export interface RenderedQuestion {
  id: string;
  kind: QuestionKind;
  prompt: string;
  subtitle?: string;
  options?: RenderedOption[];
  sliderConfig?: {
    minLabel: string;
    maxLabel: string;
    lowReaction: string;
    midReaction: string;
    highReaction: string;
  };
  rankItems?: string[];
  rankReaction?: string;
  tags: string[];
  phase: "warmup" | "core" | "peak" | "cooldown";
  callbackId?: string;
  usedSlots: SlotName[];
}

export interface GameResult {
  gameId: MiniGameId;
  score: number;
  outcome: "great" | "okay" | "chaotic";
  summaryLine: string;
}

export type ExperienceStage =
  | "LOCKED"
  | "PASSCODE"
  | "INTRO"
  | "INTERROGATION"
  | "MINI_GAME"
  | "PLOT_TWIST"
  | "CELEBRATION";

export interface AnswerRecord {
  questionId: string;
  answerLabel: string;
  reaction: string;
  suspicionDelta: number;
  effect: ReactionEffect;
  callbackId?: string;
  callbackValue?: string;
}

export interface ExperienceState {
  stage: ExperienceStage;
  questionIndex: number;
  answers: AnswerRecord[];
  showingReaction: AnswerRecord | null;
  suspicion: number;
  callbacks: Record<string, string>;
  gameIndex: number;
  gameResults: GameResult[];
  candlesLit: boolean[];
  candlesExtinguished: boolean;
  seedOffset: number;
}

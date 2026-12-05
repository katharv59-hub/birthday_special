import { z } from "zod";

export const RoastLevelSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);
export type RoastLevel = z.infer<typeof RoastLevelSchema>;

export const AvoidTopicSchema = z.enum([
  "appearance",
  "age",
  "weight",
  "relationships",
  "money",
  "career",
  "family",
  "health",
]);
export type AvoidTopic = z.infer<typeof AvoidTopicSchema>;

export const MiniGameIdSchema = z.enum([
  "brain-cells",
  "dodge-responsibilities",
]);
export type MiniGameId = z.infer<typeof MiniGameIdSchema>;

export const InsideJokeSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(200),
  setup: z.string().trim().max(200).optional(),
  safeToTease: z.boolean().default(true),
});
export type InsideJoke = z.infer<typeof InsideJokeSchema>;

export const PhotoItemSchema = z.object({
  url: z.string().trim().min(1),
  caption: z.string().trim().max(120).optional(),
});
export type PhotoItem = z.infer<typeof PhotoItemSchema>;

export const BirthdayProfileSchema = z.object({
  id: z.string().min(1),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/, "Slug must be 2–40 lowercase letters, numbers, or hyphens"),
  accessToken: z.string().min(6).max(64),
  requireToken: z.boolean().default(true),

  name: z.string().trim().min(1, "Recipient name is required").max(60),
  nickname: z.string().trim().max(40).optional(),
  pronouns: z.enum(["he", "she", "they", "none"]).default("none"),
  relationship: z.string().trim().max(40).optional(),

  traits: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  habits: z.array(z.string().trim().min(1).max(100)).max(12).default([]),
  favorites: z
    .object({
      food: z.array(z.string().trim().min(1).max(50)).max(8).default([]),
      hobbies: z.array(z.string().trim().min(1).max(50)).max(8).default([]),
      shows: z.array(z.string().trim().min(1).max(60)).max(8).default([]),
    })
    .default({ food: [], hobbies: [], shows: [] }),
  catchphrases: z.array(z.string().trim().min(1).max(100)).max(8).default([]),
  insideJokes: z.array(InsideJokeSchema).max(10).default([]),
  incidents: z.array(z.string().trim().min(1).max(300)).max(6).default([]),

  roastLevel: RoastLevelSchema.default(2),
  boundaries: z
    .object({
      neverMention: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
      avoidTopics: z
        .array(AvoidTopicSchema)
        .default(["appearance", "weight", "health"]),
    })
    .default({
      neverMention: [],
      avoidTopics: ["appearance", "weight", "health"],
    }),

  questionCount: z.number().int().min(3).max(10).default(5),
  enabledGames: z.array(MiniGameIdSchema).min(1).default(["brain-cells"]),
  allowSkip: z.boolean().default(false),
  theme: z.enum(["noir", "arcade", "neon"]).default("noir"),
  seed: z.string().trim().max(64).optional(),

  birthdayMessage: z
    .string()
    .trim()
    .min(1, "Birthday message is required")
    .max(4000),
  senderName: z.string().trim().max(60).optional(),
  photos: z.array(PhotoItemSchema).max(8).default([]),
  musicTrack: z.enum(["warm", "playful", "none"]).default("warm"),
  showAge: z.boolean().default(false),
  age: z.number().int().min(1).max(120).optional(),

  unlockAt: z.string().optional(),
  passcodeQuestion: z.string().trim().max(120).optional(),
  passcodeAnswer: z.string().trim().max(80).optional(),
  status: z.enum(["draft", "ready", "archived"]).default("ready"),

  privateNotes: z.string().max(2000).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type BirthdayProfile = z.infer<typeof BirthdayProfileSchema>;

export const PublicProfileSchema = BirthdayProfileSchema.omit({
  accessToken: true,
  requireToken: true,
  privateNotes: true,
  passcodeAnswer: true,
  status: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  hasPasscode: z.boolean().default(false),
});

export type PublicProfile = z.infer<typeof PublicProfileSchema>;

export function sanitizeProfileForPublic(profile: BirthdayProfile): PublicProfile {
  return {
    id: profile.id,
    slug: profile.slug,
    name: profile.name,
    nickname: profile.nickname,
    pronouns: profile.pronouns,
    relationship: profile.relationship,
    traits: profile.traits,
    habits: profile.habits,
    favorites: profile.favorites,
    catchphrases: profile.catchphrases,
    insideJokes: profile.insideJokes.filter((j) => j.safeToTease),
    incidents: profile.incidents,
    roastLevel: profile.roastLevel,
    boundaries: profile.boundaries,
    questionCount: profile.questionCount,
    enabledGames: profile.enabledGames,
    allowSkip: profile.allowSkip,
    theme: profile.theme,
    seed: profile.seed,
    birthdayMessage: profile.birthdayMessage,
    senderName: profile.senderName,
    photos: profile.photos,
    musicTrack: profile.musicTrack,
    showAge: profile.showAge,
    age: profile.age,
    unlockAt: profile.unlockAt,
    passcodeQuestion: profile.passcodeQuestion,
    hasPasscode: Boolean(profile.passcodeQuestion && profile.passcodeAnswer),
  };
}

export function getPersonalizationScore(profile: Partial<BirthdayProfile>): {
  score: number;
  tier: 0 | 1 | 2 | 3;
  label: string;
} {
  let score = 0;
  if (profile.name?.trim()) score += 15;
  if (profile.nickname?.trim()) score += 10;
  if ((profile.traits?.length ?? 0) > 0) score += 15;
  if ((profile.habits?.length ?? 0) > 0) score += 15;
  if (
    (profile.favorites?.food?.length ?? 0) +
      (profile.favorites?.hobbies?.length ?? 0) +
      (profile.favorites?.shows?.length ?? 0) >
    0
  ) {
    score += 10;
  }
  if ((profile.catchphrases?.length ?? 0) > 0) score += 10;
  if ((profile.insideJokes?.length ?? 0) > 0) score += 10;
  if ((profile.incidents?.length ?? 0) > 0) score += 10;
  if ((profile.photos?.length ?? 0) > 0) score += 5;

  const clamped = Math.min(100, score);
  if (clamped >= 80) return { score: clamped, tier: 3, label: "Full Dossier" };
  if (clamped >= 50) return { score: clamped, tier: 2, label: "Rich Personalization" };
  if (clamped >= 25) return { score: clamped, tier: 1, label: "Light Personalization" };
  return { score: clamped, tier: 0, label: "Minimal" };
}

export const ReactionSchema = z.object({
  id: z.string().min(1),
  profileId: z.string().min(1),
  profileSlug: z.string().min(1),
  emoji: z.string().trim().min(1).max(16),
  message: z.string().trim().max(600).optional(),
  suspicionScore: z.number().int().min(0).max(100).optional(),
  gameOutcome: z.string().max(40).optional(),
  createdAt: z.string(),
});

export type Reaction = z.infer<typeof ReactionSchema>;

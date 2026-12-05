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

export function isAllowedPhotoUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  return false;
}

export const PhotoItemSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(2_500_000)
    .refine(isAllowedPhotoUrl, "Photo must be an http(s) URL, local path, or uploaded image"),
  caption: z.string().trim().max(120).optional(),
});
export type PhotoItem = z.infer<typeof PhotoItemSchema>;

export const RecipientTypeSchema = z.enum([
  "girl",
  "boy",
  "close-friend",
  "best-friend",
  "special-someone",
  "family",
  "custom",
]);
export type RecipientType = z.infer<typeof RecipientTypeSchema>;

export const RelationshipPresetSchema = z.enum([
  "friend",
  "best-friend",
  "classmate",
  "partner",
  "sibling",
  "cousin",
  "parent",
  "other",
]);
export type RelationshipPreset = z.infer<typeof RelationshipPresetSchema>;

export const ExperienceMoodSchema = z.enum([
  "funny",
  "cute",
  "emotional",
  "romantic",
  "mixed",
]);
export type ExperienceMood = z.infer<typeof ExperienceMoodSchema>;

export const MixedMoodWeightsSchema = z.object({
  funny: z.number().int().min(0).max(100).default(40),
  cute: z.number().int().min(0).max(100).default(30),
  emotional: z.number().int().min(0).max(100).default(30),
  romantic: z.number().int().min(0).max(100).default(0),
});
export type MixedMoodWeights = z.infer<typeof MixedMoodWeightsSchema>;

export const ExperienceLanguageSchema = z.enum([
  "en",
  "hi",
  "mr",
  "hinglish",
]);
export type ExperienceLanguage = z.infer<typeof ExperienceLanguageSchema>;

export const HumorLevelSchema = z.enum(["mild", "moderate", "high", "chaotic"]);
export type HumorLevel = z.infer<typeof HumorLevelSchema>;

export const EmotionalIntensitySchema = z.enum(["light", "balanced", "deep"]);
export type EmotionalIntensity = z.infer<typeof EmotionalIntensitySchema>;

export const RomanticIntensitySchema = z.enum(["subtle", "moderate", "strong"]);
export type RomanticIntensity = z.infer<typeof RomanticIntensitySchema>;

export const AgeStyleSchema = z.enum([
  "minimal",
  "funny",
  "cute",
  "emotional",
  "romantic",
]);
export type AgeStyle = z.infer<typeof AgeStyleSchema>;

export const AgePlacementSchema = z.object({
  openingInvitation: z.boolean().default(false),
  cakeCelebration: z.boolean().default(true),
  finalWishes: z.boolean().default(false),
});
export type AgePlacement = z.infer<typeof AgePlacementSchema>;

export const ContentSourceSchema = z.enum([
  "default",
  "manual",
  "ai",
  "fallback",
  "mixed",
]);
export type ContentSource = z.infer<typeof ContentSourceSchema>;

export const MoodInteractionMessagesSchema = z.object({
  funny: z.string().trim().max(220).optional(),
  cute: z.string().trim().max(220).optional(),
  emotional: z.string().trim().max(220).optional(),
  romantic: z.string().trim().max(220).optional(),
});
export type MoodInteractionMessages = z.infer<
  typeof MoodInteractionMessagesSchema
>;

export const ExperienceContentSchema = z.object({
  openingHeadline: z.string().trim().max(180).optional(),
  openingQuestion: z.string().trim().max(180).optional(),
  yesButtonLabel: z.string().trim().max(48).optional(),
  noButtonLabel: z.string().trim().max(48).optional(),
  yesReactionMessage: z.string().trim().max(200).optional(),
  noClickMessages: z.array(z.string().trim().min(1).max(160)).max(6).optional(),
  catDialogues: z.array(z.string().trim().min(1).max(180)).max(6).optional(),
  moodMessages: MoodInteractionMessagesSchema.optional(),
  transitionMessage: z.string().trim().max(160).optional(),
  memoriesHeading: z.string().trim().max(120).optional(),
  memoriesSubtitle: z.string().trim().max(180).optional(),
  memoryCaptions: z.array(z.string().trim().max(120)).max(8).optional(),
  cakeRevealTitle: z.string().trim().max(140).optional(),
  cakeRevealMessage: z.string().trim().max(240).optional(),
  ageMessage: z.string().trim().max(180).optional(),
  contentSource: ContentSourceSchema.optional(),
  lastGeneratedAt: z.string().optional(),
});
export type ExperienceContent = z.infer<typeof ExperienceContentSchema>;

export const CustomAudioTrackSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(100),
  artist: z.string().trim().max(80).default("Custom Upload"),
  fileName: z.string().trim().min(1).max(160),
  mimeType: z.string().trim().min(1).max(80),
  sizeBytes: z.number().int().min(1).max(15_000_000),
  durationSeconds: z.number().min(0.5).max(1800).optional(),
  storageBackend: z.enum(["supabase", "local"]),
  storagePath: z.string().trim().max(300).optional(),
  playbackUrl: z.string().trim().max(2048).optional(),
  authorizedRights: z.boolean().default(true),
});
export type CustomAudioTrack = z.infer<typeof CustomAudioTrackSchema>;

export const MusicConfigSchema = z.object({
  source: z.enum(["builtin", "upload"]).default("builtin"),
  builtinTrackId: z.string().trim().min(1).max(60).default("warm"),
  customTrack: CustomAudioTrackSchema.optional(),
  trimStart: z.number().min(0).max(1800).default(0),
  trimEnd: z.number().min(0).max(1800).optional(),
  musicVolume: z.number().min(0).max(1).default(0.75),
  sfxVolume: z.number().min(0).max(1).default(0.85),
  fadeInSeconds: z.number().min(0).max(10).default(1.2),
  fadeOutSeconds: z.number().min(0).max(10).default(1.5),
  loop: z.boolean().default(true),
  playbackDurationSeconds: z.number().min(0).max(600).default(0),
  recentTrackIds: z.array(z.string().trim().max(80)).max(8).default([]),
});
export type MusicConfig = z.infer<typeof MusicConfigSchema>;

export const CatStickerExpressionSchema = z.enum([
  "happy",
  "crying",
  "judging",
  "shocked",
  "smug",
  "pleading",
  "laughing",
  "angry",
  "blushing",
]);
export type CatStickerExpression = z.infer<typeof CatStickerExpressionSchema>;

export const CatReactionStyleSchema = z.enum([
  "auto",
  "funny",
  "cute",
  "emotional",
  "romantic",
  "judging",
  "chaotic",
  "custom",
]);
export type CatReactionStyle = z.infer<typeof CatReactionStyleSchema>;

export const CatConfigSchema = z.object({
  enabled: z.boolean().default(true),
  reactionStyle: CatReactionStyleSchema.default("auto"),
  stageOverrides: z
    .object({
      opening: CatStickerExpressionSchema.optional(),
      noEscalation: CatStickerExpressionSchema.optional(),
      surprise: CatStickerExpressionSchema.optional(),
      celebration: CatStickerExpressionSchema.optional(),
    })
    .optional(),
});
export type CatConfig = z.infer<typeof CatConfigSchema>;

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
  recipientType: RecipientTypeSchema.default("close-friend"),
  customRecipientType: z.string().trim().max(60).optional(),
  relationshipPreset: RelationshipPresetSchema.default("friend"),
  relationship: z.string().trim().max(80).optional(),
  mood: ExperienceMoodSchema.default("cute"),
  mixedMoodWeights: MixedMoodWeightsSchema.default({
    funny: 40,
    cute: 30,
    emotional: 30,
    romantic: 0,
  }),
  language: ExperienceLanguageSchema.default("en"),
  languageInstructions: z.string().trim().max(240).optional(),
  humorLevel: HumorLevelSchema.default("moderate"),
  emotionalIntensity: EmotionalIntensitySchema.default("balanced"),
  romanticIntensity: RomanticIntensitySchema.default("subtle"),
  personalDetails: z.string().trim().max(1200).optional(),
  personalMemories: z.array(z.string().trim().min(1).max(300)).max(10).default([]),
  aiInstructions: z.string().trim().max(500).optional(),
  experienceContent: ExperienceContentSchema.optional(),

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
    .max(4000)
    .default(""),
  senderName: z.string().trim().max(60).optional(),
  catMessages: z.array(z.string().trim().min(1).max(160)).max(6).optional(),
  catConfig: CatConfigSchema.optional(),
  photos: z.array(PhotoItemSchema).max(8).default([]),
  musicTrack: z.enum(["warm", "playful", "none"]).default("warm"),
  musicConfig: MusicConfigSchema.optional(),
  showAge: z.boolean().default(false),
  age: z.number().int().min(1).max(120).optional(),
  ageStyle: AgeStyleSchema.default("minimal"),
  agePlacement: AgePlacementSchema.default({
    openingInvitation: false,
    cakeCelebration: true,
    finalWishes: false,
  }),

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
  personalDetails: true,
  personalMemories: true,
  aiInstructions: true,
}).extend({
  hasPasscode: z.boolean().default(false),
});

export type PublicProfile = z.infer<typeof PublicProfileSchema>;

export function sanitizeProfileForPublic(profile: BirthdayProfile): PublicProfile {
  let sanitizedCustomTrack: CustomAudioTrack | undefined;
  if (profile.musicConfig?.customTrack) {
    sanitizedCustomTrack = { ...profile.musicConfig.customTrack };
    delete sanitizedCustomTrack.storagePath;
  }

  const sanitizedMusicConfig: MusicConfig | undefined = profile.musicConfig
    ? {
        ...profile.musicConfig,
        customTrack: sanitizedCustomTrack,
      }
    : undefined;

  return {
    id: profile.id,
    slug: profile.slug,
    name: profile.name,
    nickname: profile.nickname,
    pronouns: profile.pronouns,
    recipientType: profile.recipientType,
    customRecipientType: profile.customRecipientType,
    relationshipPreset: profile.relationshipPreset,
    relationship: profile.relationship,
    mood: profile.mood,
    mixedMoodWeights: profile.mixedMoodWeights,
    language: profile.language,
    languageInstructions: profile.languageInstructions,
    humorLevel: profile.humorLevel,
    emotionalIntensity: profile.emotionalIntensity,
    romanticIntensity: profile.romanticIntensity,
    experienceContent: profile.experienceContent,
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
    catMessages: profile.catMessages,
    catConfig: profile.catConfig,
    photos: profile.photos,
    musicTrack: profile.musicTrack,
    musicConfig: sanitizedMusicConfig,
    showAge: profile.showAge,
    age: profile.age,
    ageStyle: profile.ageStyle,
    agePlacement: profile.agePlacement,
    unlockAt: profile.unlockAt,
    passcodeQuestion: profile.passcodeQuestion,
    hasPasscode: Boolean(profile.passcodeQuestion && profile.passcodeAnswer),
  };
}

export function resolveMusicConfig(profile: {
  musicTrack: "warm" | "playful" | "none";
  musicConfig?: MusicConfig;
}): MusicConfig {
  if (profile.musicConfig) {
    return profile.musicConfig;
  }
  return {
    source: "builtin",
    builtinTrackId: profile.musicTrack || "warm",
    trimStart: 0,
    musicVolume: 0.75,
    sfxVolume: 0.85,
    fadeInSeconds: 1.2,
    fadeOutSeconds: 1.5,
    loop: true,
    playbackDurationSeconds: 0,
    recentTrackIds: [],
  };
}

export function resolveCatConfig(profile?: {
  catConfig?: CatConfig;
}): CatConfig {
  if (profile?.catConfig) {
    return profile.catConfig;
  }
  return {
    enabled: true,
    reactionStyle: "auto",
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

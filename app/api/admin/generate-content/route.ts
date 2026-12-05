import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { assertSameOrigin } from "@/lib/security/origin";
import { checkRateLimit, getClientIpHash } from "@/lib/security/rateLimit";
import {
  AgeStyleSchema,
  EmotionalIntensitySchema,
  ExperienceLanguageSchema,
  ExperienceMoodSchema,
  HumorLevelSchema,
  MixedMoodWeightsSchema,
  RecipientTypeSchema,
  RelationshipPresetSchema,
  RomanticIntensitySchema,
} from "@/lib/schema/profile";
import {
  generateFallbackExperienceContent,
  type GeneratableSection,
  type GeneratedExperienceBundle,
} from "@/lib/content/experienceContent";
import {
  generateFullWithGemini,
  generateSectionWithGemini,
  type SectionPayload,
} from "@/lib/ai/gemini";

const SectionEnum = z.enum([
  "opening",
  "yesNo",
  "catDialogues",
  "moodMessages",
  "memories",
  "cakeReveal",
  "age",
  "wishes",
]);

const GenerateRequestSchema = z.object({
  mode: z.enum(["full", "section"]).default("full"),
  section: SectionEnum.optional(),
  variationIndex: z.number().int().min(0).max(1000).default(0),
  name: z.string().trim().min(1, "Recipient name is required").max(60),
  nickname: z.string().trim().max(40).optional(),
  pronouns: z.enum(["he", "she", "they", "none"]).default("none"),
  recipientType: RecipientTypeSchema.default("close-friend"),
  customRecipientType: z.string().trim().max(60).optional(),
  relationshipPreset: RelationshipPresetSchema.default("friend"),
  relationship: z.string().trim().max(80).optional(),
  mood: ExperienceMoodSchema.default("cute"),
  mixedMoodWeights: MixedMoodWeightsSchema.optional(),
  language: ExperienceLanguageSchema.default("en"),
  languageInstructions: z.string().trim().max(240).optional(),
  humorLevel: HumorLevelSchema.default("moderate"),
  emotionalIntensity: EmotionalIntensitySchema.default("balanced"),
  romanticIntensity: RomanticIntensitySchema.default("subtle"),
  showAge: z.boolean().default(false),
  age: z.number().int().min(1).max(120).optional(),
  ageStyle: AgeStyleSchema.default("minimal"),
  personalDetails: z.string().trim().max(1200).optional(),
  personalMemories: z.array(z.string().trim().max(300)).max(10).default([]),
  insideJokes: z.array(z.string().trim().max(200)).max(10).default([]),
  photoCount: z.number().int().min(0).max(8).default(0),
  photoCaptions: z.array(z.string().trim().max(120)).max(8).default([]),
  aiInstructions: z.string().trim().max(500).optional(),
  neverMention: z.array(z.string().trim().max(80)).max(20).default([]),
  avoidTopics: z.array(z.string().trim().max(40)).max(10).default([]),
  previousSuggestions: z.array(z.string().trim().max(300)).max(10).default([]),
});

function pickSectionFromBundle(
  bundle: GeneratedExperienceBundle,
  section: GeneratableSection
): SectionPayload {
  switch (section) {
    case "opening":
      return {
        openingHeadline: bundle.openingHeadline,
        openingQuestion: bundle.openingQuestion,
      };
    case "yesNo":
      return {
        yesButtonLabel: bundle.yesButtonLabel,
        noButtonLabel: bundle.noButtonLabel,
        yesReactionMessage: bundle.yesReactionMessage,
        noClickMessages: bundle.noClickMessages,
      };
    case "catDialogues":
      return {
        catDialogues: bundle.catDialogues,
        transitionMessage: bundle.transitionMessage,
      };
    case "moodMessages":
      return {
        moodMessages: bundle.moodMessages,
      };
    case "memories":
      return {
        memoriesHeading: bundle.memoriesHeading,
        memoriesSubtitle: bundle.memoriesSubtitle,
        memoryCaptions: bundle.memoryCaptions,
      };
    case "cakeReveal":
      return {
        cakeRevealTitle: bundle.cakeRevealTitle,
        cakeRevealMessage: bundle.cakeRevealMessage,
      };
    case "age":
      return {
        ageMessage: bundle.ageMessage,
      };
    case "wishes":
      return {
        birthdayWishes: bundle.birthdayWishes,
      };
  }
}

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Server-side burst limit to protect Gemini Free Tier RPM/RPD quotas
  const ipHash = getClientIpHash(request);
  const rl = await checkRateLimit("admin-ai-generate", ipHash, 15, 60);
  if (rl.misconfigured) {
    return NextResponse.json(
      { error: "Rate limiting is unavailable." },
      { status: 503 }
    );
  }
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many generation requests. Please wait a minute and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  let bodyRaw: unknown;
  try {
    bodyRaw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = GenerateRequestSchema.safeParse(bodyRaw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid generation parameters." },
      { status: 400 }
    );
  }

  const reqData = parsed.data;
  if (reqData.mode === "section" && !reqData.section) {
    return NextResponse.json(
      { error: "Section name is required when mode is 'section'." },
      { status: 400 }
    );
  }

  if (reqData.mode === "section" && reqData.section) {
    const aiResult = await generateSectionWithGemini(reqData, reqData.section);
    if (aiResult.ok) {
      return NextResponse.json({
        mode: "section",
        section: reqData.section,
        source: "ai" as const,
        modelUsed: aiResult.modelUsed,
        content: aiResult.content,
      });
    }

    const fallbackFull = generateFallbackExperienceContent({
      name: reqData.name,
      recipientType: reqData.recipientType,
      customRecipientType: reqData.customRecipientType,
      relationshipPreset: reqData.relationshipPreset,
      relationship: reqData.relationship,
      mood: reqData.mood,
      mixedMoodWeights: reqData.mixedMoodWeights,
      language: reqData.language,
      photoCount: reqData.photoCount,
      showAge: reqData.showAge,
      age: reqData.age,
      ageStyle: reqData.ageStyle,
      previousHeadlines: reqData.previousSuggestions,
      variationIndex: reqData.variationIndex,
    });

    return NextResponse.json({
      mode: "section",
      section: reqData.section,
      source: "fallback" as const,
      fallbackReason: aiResult.reason,
      content: pickSectionFromBundle(fallbackFull, reqData.section),
    });
  }

  const aiFull = await generateFullWithGemini(reqData);
  if (aiFull.ok) {
    return NextResponse.json({
      mode: "full",
      source: "ai" as const,
      modelUsed: aiFull.modelUsed,
      content: aiFull.content,
    });
  }

  const fallbackContent = generateFallbackExperienceContent({
    name: reqData.name,
    recipientType: reqData.recipientType,
    customRecipientType: reqData.customRecipientType,
    relationshipPreset: reqData.relationshipPreset,
    relationship: reqData.relationship,
    mood: reqData.mood,
    mixedMoodWeights: reqData.mixedMoodWeights,
    language: reqData.language,
    photoCount: reqData.photoCount,
    showAge: reqData.showAge,
    age: reqData.age,
    ageStyle: reqData.ageStyle,
    previousHeadlines: reqData.previousSuggestions,
    variationIndex: reqData.variationIndex,
  });

  return NextResponse.json({
    mode: "full",
    source: "fallback" as const,
    fallbackReason: aiFull.reason,
    content: fallbackContent,
  });
}

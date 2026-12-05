import { z } from "zod";
import {
  GeneratedExperienceBundleSchema,
  type GeneratableSection,
  type GeneratedExperienceBundle,
} from "@/lib/content/experienceContent";
import type {
  AgeStyle,
  EmotionalIntensity,
  ExperienceLanguage,
  ExperienceMood,
  HumorLevel,
  MixedMoodWeights,
  RecipientType,
  RelationshipPreset,
  RomanticIntensity,
} from "@/lib/schema/profile";

const FREE_TIER_FLASH_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
] as const;

const GEMINI_TIMEOUT_MS = 15000;

export interface AiGenerationInput {
  name: string;
  nickname?: string;
  pronouns?: "he" | "she" | "they" | "none";
  recipientType: RecipientType;
  customRecipientType?: string;
  relationshipPreset: RelationshipPreset;
  relationship?: string;
  mood: ExperienceMood;
  mixedMoodWeights?: MixedMoodWeights;
  language: ExperienceLanguage;
  languageInstructions?: string;
  humorLevel: HumorLevel;
  emotionalIntensity: EmotionalIntensity;
  romanticIntensity: RomanticIntensity;
  showAge?: boolean;
  age?: number;
  ageStyle?: AgeStyle;
  personalDetails?: string;
  personalMemories?: string[];
  insideJokes?: string[];
  photoCount: number;
  photoCaptions?: string[];
  aiInstructions?: string;
  neverMention?: string[];
  avoidTopics?: string[];
  previousSuggestions?: string[];
}

export type SectionPayload = Partial<GeneratedExperienceBundle>;

const LANGUAGE_GUIDANCE: Record<ExperienceLanguage, string> = {
  en: "Natural, warm, witty contemporary English. Avoid robotic greetings.",
  hi: "Natural conversational Hindi written cleanly in Devanagari script (e.g., 'अरे', 'सुनो', 'दिल से'). Do NOT use stiff bookish Sanskritized Hindi or literal English word-for-word translation.",
  mr: "Natural everyday conversational Marathi written cleanly in Devanagari script (e.g., 'अरे', 'ऐक ना', 'मनापासून', 'मस्त'). Do NOT sound awkwardly translated from English or Hindi.",
  hinglish:
    "Authentic everyday Hinglish in Latin script as friends/partners naturally text in India (e.g., 'Arre yaar', 'kuch cute sa banaya hai', 'candles bujhao'). Never sound stiff or awkwardly formal.",
};

function buildContextPrompt(input: AiGenerationInput): string {
  const recipientLabel =
    input.recipientType === "custom" && input.customRecipientType
      ? input.customRecipientType
      : input.recipientType;
  const relationshipLabel = input.relationship?.trim() || input.relationshipPreset;

  const mixedBreakdown =
    input.mood === "mixed" && input.mixedMoodWeights
      ? `Mixed weights -> Funny: ${input.mixedMoodWeights.funny}%, Cute: ${input.mixedMoodWeights.cute}%, Emotional: ${input.mixedMoodWeights.emotional}%, Romantic: ${input.mixedMoodWeights.romantic}%`
      : `Mood: ${input.mood.toUpperCase()}`;

  const lines: string[] = [
    `Recipient Name: ${input.name}`,
    input.nickname ? `Nickname: ${input.nickname}` : "",
    input.pronouns && input.pronouns !== "none"
      ? `Pronouns: ${input.pronouns}`
      : "",
    `Recipient Category: ${recipientLabel}`,
    `Relationship: ${relationshipLabel}`,
    mixedBreakdown,
    `Target Language: ${input.language} (${LANGUAGE_GUIDANCE[input.language]})`,
    input.languageInstructions
      ? `Extra Language Instructions: ${input.languageInstructions}`
      : "",
    `Humor Level: ${input.humorLevel}`,
    `Emotional Intensity: ${input.emotionalIntensity}`,
    `Romantic Intensity: ${input.romanticIntensity}`,
    input.showAge && input.age
      ? `Age Display: ENABLED — Exact Age is ${input.age}, Presentation Style: ${input.ageStyle ?? "minimal"}. Include a fitting natural ageMessage in the target language matching this style.`
      : `Age Display: OFF — STRICTLY DO NOT mention, calculate, guess, or invent the recipient's age anywhere! Leave ageMessage empty string "".`,
    input.personalDetails
      ? `Personal Details Provided: ${input.personalDetails}`
      : "Personal Details Provided: None",
    input.personalMemories?.length
      ? `Personal Memories Provided: ${input.personalMemories.join(" | ")}`
      : "Personal Memories Provided: None (DO NOT invent fake memories or events!)",
    input.insideJokes?.length
      ? `Inside Jokes Provided: ${input.insideJokes.join(" | ")}`
      : "Inside Jokes Provided: None (DO NOT fabricate inside jokes!)",
    `Photo Count: ${input.photoCount}${
      input.photoCaptions?.length
        ? ` (existing captions: ${input.photoCaptions.join(" | ")})`
        : ""
    }`,
    input.aiInstructions
      ? `Creator Additional Instructions: ${input.aiInstructions}`
      : "",
    input.neverMention?.length
      ? `Strictly Never Mention: ${input.neverMention.join(", ")}`
      : "",
    input.avoidTopics?.length
      ? `Avoid Topics: ${input.avoidTopics.join(", ")}`
      : "",
    input.previousSuggestions?.length
      ? `Do NOT repeat these previous variations; write something fresh:\n- ${input.previousSuggestions.slice(0, 6).join("\n- ")}`
      : "",
  ];

  return lines.filter(Boolean).join("\n");
}

const SYSTEM_RULES = `You create personal, charming, human-sounding birthday surprise copy for one reusable interactive web card with a cute cartoon meme cat, blooming flowers, and a cake reveal.
CRITICAL RULES:
1. Write like a real human who cares about the recipient. Never sound like a generic Hallmark AI template.
2. NEVER invent fake memories, trips, names, inside jokes, or biographical facts that were not supplied in the prompt. If personal details/memories are empty, focus warmly and playfully on the relationship, recipient type, mood, and birthday excitement.
3. Respect the relationship strictly (e.g., if Friend/Sibling/Parent/Boy/Girl, keep tone affectionate or funny as requested without forcing inappropriate romance unless relationship is partner/special-someone or mood is romantic).
4. Keep UI button labels short & punchy (e.g., "YES 💗" / "NO 🙃" or natural language equivalent).
5. Always return 5 escalating playful NO-click lines, starting from a cute "Really? Why not?" style reaction and getting funnier/pleading without anger.
6. Return 3 short meme-cat speech bubble lines (each <= 110 chars) for when YES is clicked.
7. Output STRICT valid JSON matching the requested schema only.`;

const FULL_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    openingHeadline: { type: "STRING" },
    openingQuestion: { type: "STRING" },
    yesButtonLabel: { type: "STRING" },
    noButtonLabel: { type: "STRING" },
    yesReactionMessage: { type: "STRING" },
    noClickMessages: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    catDialogues: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    moodMessages: {
      type: "OBJECT",
      properties: {
        funny: { type: "STRING" },
        cute: { type: "STRING" },
        emotional: { type: "STRING" },
        romantic: { type: "STRING" },
      },
    },
    transitionMessage: { type: "STRING" },
    memoriesHeading: { type: "STRING" },
    memoriesSubtitle: { type: "STRING" },
    memoryCaptions: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    cakeRevealTitle: { type: "STRING" },
    cakeRevealMessage: { type: "STRING" },
    ageMessage: { type: "STRING" },
    birthdayWishes: { type: "STRING" },
  },
  required: [
    "openingHeadline",
    "openingQuestion",
    "yesButtonLabel",
    "noButtonLabel",
    "yesReactionMessage",
    "noClickMessages",
    "catDialogues",
    "moodMessages",
    "transitionMessage",
    "memoriesHeading",
    "memoriesSubtitle",
    "cakeRevealTitle",
    "cakeRevealMessage",
    "birthdayWishes",
  ],
};

function getSectionPromptAndSchema(
  section: GeneratableSection,
  photoCount: number
): { task: string; schema: Record<string, unknown>; validator: z.ZodType<SectionPayload> } {
  switch (section) {
    case "opening":
      return {
        task: "Regenerate ONLY the opening invitation headline and question.",
        schema: {
          type: "OBJECT",
          properties: {
            openingHeadline: { type: "STRING" },
            openingQuestion: { type: "STRING" },
          },
          required: ["openingHeadline", "openingQuestion"],
        },
        validator: GeneratedExperienceBundleSchema.pick({
          openingHeadline: true,
          openingQuestion: true,
        }),
      };

    case "yesNo":
      return {
        task: "Regenerate ONLY the YES/NO button labels, YES reaction message, and 5 progressive funny/sweet NO-click messages.",
        schema: {
          type: "OBJECT",
          properties: {
            yesButtonLabel: { type: "STRING" },
            noButtonLabel: { type: "STRING" },
            yesReactionMessage: { type: "STRING" },
            noClickMessages: { type: "ARRAY", items: { type: "STRING" } },
          },
          required: [
            "yesButtonLabel",
            "noButtonLabel",
            "yesReactionMessage",
            "noClickMessages",
          ],
        },
        validator: GeneratedExperienceBundleSchema.pick({
          yesButtonLabel: true,
          noButtonLabel: true,
          yesReactionMessage: true,
          noClickMessages: true,
        }),
      };

    case "catDialogues":
      return {
        task: "Regenerate ONLY 3 cute expressive meme-cat speech bubble dialogues and a brief transitionMessage.",
        schema: {
          type: "OBJECT",
          properties: {
            catDialogues: { type: "ARRAY", items: { type: "STRING" } },
            transitionMessage: { type: "STRING" },
          },
          required: ["catDialogues", "transitionMessage"],
        },
        validator: GeneratedExperienceBundleSchema.pick({
          catDialogues: true,
          transitionMessage: true,
        }),
      };

    case "moodMessages":
      return {
        task: "Regenerate ONLY moodMessages (1 short highlight line per active mood: funny, cute, emotional, romantic as appropriate).",
        schema: {
          type: "OBJECT",
          properties: {
            moodMessages: {
              type: "OBJECT",
              properties: {
                funny: { type: "STRING" },
                cute: { type: "STRING" },
                emotional: { type: "STRING" },
                romantic: { type: "STRING" },
              },
            },
          },
          required: ["moodMessages"],
        },
        validator: GeneratedExperienceBundleSchema.pick({
          moodMessages: true,
        }),
      };

    case "memories":
      return {
        task: `Regenerate ONLY memoriesHeading, memoriesSubtitle${
          photoCount > 0
            ? `, and ${photoCount} short warm photo memoryCaptions (without inventing fake places/events)`
            : ""
        }.`,
        schema: {
          type: "OBJECT",
          properties: {
            memoriesHeading: { type: "STRING" },
            memoriesSubtitle: { type: "STRING" },
            memoryCaptions: { type: "ARRAY", items: { type: "STRING" } },
          },
          required: ["memoriesHeading", "memoriesSubtitle"],
        },
        validator: GeneratedExperienceBundleSchema.pick({
          memoriesHeading: true,
          memoriesSubtitle: true,
          memoryCaptions: true,
        }),
      };

    case "cakeReveal":
      return {
        task: "Regenerate ONLY cakeRevealTitle and cakeRevealMessage.",
        schema: {
          type: "OBJECT",
          properties: {
            cakeRevealTitle: { type: "STRING" },
            cakeRevealMessage: { type: "STRING" },
          },
          required: ["cakeRevealTitle", "cakeRevealMessage"],
        },
        validator: GeneratedExperienceBundleSchema.pick({
          cakeRevealTitle: true,
          cakeRevealMessage: true,
        }),
      };

    case "age":
      return {
        task: "Regenerate ONLY a short natural ageMessage for the exact configured age and ageStyle (never invent an age if disabled).",
        schema: {
          type: "OBJECT",
          properties: {
            ageMessage: { type: "STRING" },
          },
          required: ["ageMessage"],
        },
        validator: GeneratedExperienceBundleSchema.pick({
          ageMessage: true,
        }),
      };

    case "wishes":
      return {
        task: "Regenerate ONLY the sincere, natural birthdayWishes message (2-3 paragraphs matching mood, relationship, and language).",
        schema: {
          type: "OBJECT",
          properties: {
            birthdayWishes: { type: "STRING" },
          },
          required: ["birthdayWishes"],
        },
        validator: GeneratedExperienceBundleSchema.pick({
          birthdayWishes: true,
        }),
      };
  }
}

async function callGeminiGenerateContent(params: {
  apiKey: string;
  prompt: string;
  responseSchema: Record<string, unknown>;
}): Promise<{ ok: true; rawText: string; modelUsed: string } | { ok: false; reason: string }> {
  let lastReason = "Gemini API request failed.";

  for (const model of FREE_TIER_FLASH_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": params.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_RULES }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: params.prompt }],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: params.responseSchema,
            temperature: 0.9,
          },
        }),
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      });

      if (res.status === 404) {
        lastReason = `Model ${model} unavailable on endpoint.`;
        continue;
      }

      if (res.status === 429) {
        return {
          ok: false,
          reason: "Gemini free-tier quota reached (HTTP 429). Using curated fallback content.",
        };
      }

      if (!res.ok) {
        return {
          ok: false,
          reason: `Gemini API returned HTTP ${res.status}. Using curated fallback content.`,
        };
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text || typeof text !== "string") {
        lastReason = "Gemini response was empty.";
        continue;
      }

      return { ok: true, rawText: text, modelUsed: model };
    } catch (err) {
      if (err instanceof Error && err.name === "TimeoutError") {
        return {
          ok: false,
          reason: "Gemini API timed out. Using curated fallback content.",
        };
      }
      lastReason = "Could not reach Gemini API.";
    }
  }

  return { ok: false, reason: lastReason };
}

export async function generateFullWithGemini(input: AiGenerationInput): Promise<
  | { ok: true; content: GeneratedExperienceBundle; modelUsed: string }
  | { ok: false; reason: string }
> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      reason: "GEMINI_API_KEY is not configured on the server.",
    };
  }

  const prompt = `${buildContextPrompt(input)}

Generate a complete personalized birthday experience matching the schema.
Make sure memoryCaptions has ${input.photoCount > 0 ? input.photoCount : 0} items.`;

  const callRes = await callGeminiGenerateContent({
    apiKey,
    prompt,
    responseSchema: FULL_RESPONSE_SCHEMA,
  });

  if (!callRes.ok) return callRes;

  try {
    const json = JSON.parse(callRes.rawText) as unknown;
    const parsed = GeneratedExperienceBundleSchema.safeParse(json);
    if (!parsed.success) {
      return {
        ok: false,
        reason: "Gemini output failed schema validation. Using curated fallback content.",
      };
    }
    const cleanContent: GeneratedExperienceBundle = {
      ...parsed.data,
      ageMessage: input.showAge && input.age ? parsed.data.ageMessage : undefined,
    };
    return {
      ok: true,
      content: cleanContent,
      modelUsed: callRes.modelUsed,
    };
  } catch {
    return {
      ok: false,
      reason: "Gemini returned invalid JSON. Using curated fallback content.",
    };
  }
}

export async function generateSectionWithGemini(
  input: AiGenerationInput,
  section: GeneratableSection
): Promise<
  | { ok: true; content: SectionPayload; modelUsed: string }
  | { ok: false; reason: string }
> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      reason: "GEMINI_API_KEY is not configured on the server.",
    };
  }

  const { task, schema, validator } = getSectionPromptAndSchema(
    section,
    input.photoCount
  );

  const prompt = `${buildContextPrompt(input)}\n\nTask: ${task}`;

  const callRes = await callGeminiGenerateContent({
    apiKey,
    prompt,
    responseSchema: schema,
  });

  if (!callRes.ok) return callRes;

  try {
    const json = JSON.parse(callRes.rawText) as unknown;
    const parsed = validator.safeParse(json);
    if (!parsed.success) {
      return {
        ok: false,
        reason: "Gemini section output failed validation. Using curated fallback content.",
      };
    }
    return {
      ok: true,
      content: parsed.data,
      modelUsed: callRes.modelUsed,
    };
  } catch {
    return {
      ok: false,
      reason: "Gemini returned invalid JSON. Using curated fallback content.",
    };
  }
}

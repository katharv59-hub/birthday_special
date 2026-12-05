"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  isAllowedPhotoUrl,
  resolveCatConfig,
  resolveMusicConfig,
  sanitizeProfileForPublic,
  type AgePlacement,
  type AgeStyle,
  type BirthdayProfile,
  type CatConfig,
  type ContentSource,
  type EmotionalIntensity,
  type ExperienceLanguage,
  type ExperienceMood,
  type HumorLevel,
  type InsideJoke,
  type MixedMoodWeights,
  type MoodInteractionMessages,
  type MusicConfig,
  type PhotoItem,
  type RecipientType,
  type RelationshipPreset,
  type RomanticIntensity,
} from "@/lib/schema/profile";
import type {
  GeneratableSection,
  GeneratedExperienceBundle,
} from "@/lib/content/experienceContent";
import { ExperiencePreviewModal } from "@/components/admin/ExperiencePreviewModal";
import { MusicPickerSection } from "@/components/admin/MusicPickerSection";
import { CatStickerControls } from "@/components/admin/CatStickerControls";

interface ProfileFormProps {
  mode: "create" | "edit";
  initialProfile?: BirthdayProfile;
}

const MAX_PHOTOS = 8;
const MAX_DIMENSION_PX = 1000;

const RECIPIENT_TYPE_OPTIONS: Array<{ value: RecipientType; label: string }> = [
  { value: "girl", label: "Girl" },
  { value: "boy", label: "Boy" },
  { value: "close-friend", label: "Close Friend" },
  { value: "best-friend", label: "Best Friend" },
  { value: "special-someone", label: "Special Someone" },
  { value: "family", label: "Family" },
  { value: "custom", label: "Custom" },
];

const RELATIONSHIP_OPTIONS: Array<{ value: RelationshipPreset; label: string }> = [
  { value: "friend", label: "Friend" },
  { value: "best-friend", label: "Best Friend" },
  { value: "classmate", label: "Classmate" },
  { value: "partner", label: "Partner" },
  { value: "sibling", label: "Sibling" },
  { value: "cousin", label: "Cousin" },
  { value: "parent", label: "Parent" },
  { value: "other", label: "Other / Custom" },
];

const MOOD_OPTIONS: Array<{
  value: ExperienceMood;
  title: string;
  desc: string;
}> = [
  { value: "funny", title: "Funny", desc: "Meme-style humour & playful teasing" },
  { value: "cute", title: "Cute", desc: "Sweet kitty vibes, flowers & hearts" },
  { value: "emotional", title: "Emotional", desc: "Warm appreciation & heartfelt wishes" },
  { value: "romantic", title: "Romantic", desc: "Affectionate, tender & intimate" },
  { value: "mixed", title: "Mixed", desc: "Custom balance across moods" },
];

const LANGUAGE_OPTIONS: Array<{ value: ExperienceLanguage; label: string }> = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi (हिन्दी)" },
  { value: "mr", label: "Marathi (मराठी)" },
  { value: "hinglish", label: "Hinglish" },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

async function compressImageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    throw new Error(`Unsupported image format for "${file.name}". Use PNG, JPEG, WebP, or GIF.`);
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error(`"${file.name}" is over 15 MB. Please choose a smaller photo.`);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not read "${file.name}".`));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      MAX_DIMENSION_PX / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser image processor is unavailable.");
    }
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    if (dataUrl.length > 2_000_000) {
      return canvas.toDataURL("image/jpeg", 0.65);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function StringListEditor({
  label,
  hint,
  items,
  maxItems = 10,
  placeholder,
  onChange,
}: {
  label: string;
  hint?: string;
  items: string[];
  maxItems?: number;
  placeholder: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const addItem = () => {
    const clean = draft.trim();
    if (!clean || items.length >= maxItems) return;
    if (!items.includes(clean)) {
      onChange([...items, clean]);
    }
    setDraft("");
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label className="text-sm font-medium text-zinc-200">{label}</label>
        {hint && <span className="text-xs text-zinc-400">{hint}</span>}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={addItem}
          disabled={items.length >= maxItems}
          className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15 disabled:opacity-40 cursor-pointer"
        >
          Add
        </button>
      </div>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {items.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs text-amber-200"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                aria-label={`Remove ${item}`}
                className="text-amber-300/70 hover:text-white cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function SectionHeader({
  title,
  section,
  busySection,
  onShuffle,
}: {
  title: string;
  section: GeneratableSection;
  busySection: GeneratableSection | "full" | null;
  onShuffle: (s: GeneratableSection) => void;
}) {
  const isBusy = busySection === section || busySection === "full";
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
      <h3 className="font-display text-sm sm:text-base font-bold text-white">
        {title}
      </h3>
      <button
        type="button"
        disabled={busySection !== null}
        onClick={() => onShuffle(section)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1 font-mono text-xs text-amber-200 hover:bg-amber-400/20 disabled:opacity-50 cursor-pointer"
      >
        <span>🔀</span>
        <span>{isBusy ? "Shuffling..." : "Shuffle Section"}</span>
      </button>
    </div>
  );
}

export function ProfileForm({ mode, initialProfile }: ProfileFormProps) {
  const router = useRouter();
  const initialExp = initialProfile?.experienceContent;

  // 1. Basics & Relationship
  const [name, setName] = useState(initialProfile?.name ?? "");
  const [slug, setSlug] = useState(initialProfile?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialProfile?.slug));
  const [nickname, setNickname] = useState(initialProfile?.nickname ?? "");
  const [pronouns, setPronouns] = useState<BirthdayProfile["pronouns"]>(
    initialProfile?.pronouns ?? "none"
  );
  const [recipientType, setRecipientType] = useState<RecipientType>(
    initialProfile?.recipientType ?? "close-friend"
  );
  const [customRecipientType, setCustomRecipientType] = useState(
    initialProfile?.customRecipientType ?? ""
  );
  const [relationshipPreset, setRelationshipPreset] = useState<RelationshipPreset>(
    initialProfile?.relationshipPreset ?? "friend"
  );
  const [relationship, setRelationship] = useState(
    initialProfile?.relationship ?? ""
  );
  const [requireToken, setRequireToken] = useState(
    initialProfile?.requireToken ?? true
  );
  const [status, setStatus] = useState<BirthdayProfile["status"]>(
    initialProfile?.status ?? "ready"
  );

  // 2. Mood, Language & Tone Controls
  const [mood, setMood] = useState<ExperienceMood>(
    initialProfile?.mood ?? "cute"
  );
  const [mixedWeights, setMixedWeights] = useState<MixedMoodWeights>(
    initialProfile?.mixedMoodWeights ?? {
      funny: 40,
      cute: 30,
      emotional: 30,
      romantic: 0,
    }
  );
  const [language, setLanguage] = useState<ExperienceLanguage>(
    initialProfile?.language ?? "en"
  );
  const [languageInstructions, setLanguageInstructions] = useState(
    initialProfile?.languageInstructions ?? ""
  );
  const [humorLevel, setHumorLevel] = useState<HumorLevel>(
    initialProfile?.humorLevel ?? "moderate"
  );
  const [emotionalIntensity, setEmotionalIntensity] =
    useState<EmotionalIntensity>(initialProfile?.emotionalIntensity ?? "balanced");
  const [romanticIntensity, setRomanticIntensity] =
    useState<RomanticIntensity>(initialProfile?.romanticIntensity ?? "subtle");

  // Optional personal context
  const [personalDetails, setPersonalDetails] = useState(
    initialProfile?.personalDetails ?? ""
  );
  const [personalMemories, setPersonalMemories] = useState<string[]>(
    initialProfile?.personalMemories ?? []
  );
  const [insideJokes, setInsideJokes] = useState<InsideJoke[]>(
    initialProfile?.insideJokes ?? []
  );
  const [jokeDraft, setJokeDraft] = useState("");
  const [neverMention, setNeverMention] = useState<string[]>(
    initialProfile?.boundaries?.neverMention ?? []
  );
  const [aiInstructions, setAiInstructions] = useState(
    initialProfile?.aiInstructions ?? ""
  );

  // 3. Structured Editable Experience Content
  const [openingHeadline, setOpeningHeadline] = useState(
    initialExp?.openingHeadline ?? ""
  );
  const [openingQuestion, setOpeningQuestion] = useState(
    initialExp?.openingQuestion ?? ""
  );
  const [yesButtonLabel, setYesButtonLabel] = useState(
    initialExp?.yesButtonLabel ?? ""
  );
  const [noButtonLabel, setNoButtonLabel] = useState(
    initialExp?.noButtonLabel ?? ""
  );
  const [yesReactionMessage, setYesReactionMessage] = useState(
    initialExp?.yesReactionMessage ?? ""
  );
  const [noClickMessages, setNoClickMessages] = useState<string[]>(
    initialExp?.noClickMessages ?? []
  );
  const [catDialogues, setCatDialogues] = useState<string[]>(
    initialExp?.catDialogues ?? initialProfile?.catMessages ?? []
  );
  const [catConfig, setCatConfig] = useState<CatConfig>(() =>
    resolveCatConfig({ catConfig: initialProfile?.catConfig })
  );
  const [transitionMessage, setTransitionMessage] = useState(
    initialExp?.transitionMessage ?? ""
  );
  const [moodMessages, setMoodMessages] = useState<MoodInteractionMessages>(
    initialExp?.moodMessages ?? {}
  );
  const [memoriesHeading, setMemoriesHeading] = useState(
    initialExp?.memoriesHeading ?? ""
  );
  const [memoriesSubtitle, setMemoriesSubtitle] = useState(
    initialExp?.memoriesSubtitle ?? ""
  );
  const [cakeRevealTitle, setCakeRevealTitle] = useState(
    initialExp?.cakeRevealTitle ?? ""
  );
  const [cakeRevealMessage, setCakeRevealMessage] = useState(
    initialExp?.cakeRevealMessage ?? ""
  );
  const [ageMessage, setAgeMessage] = useState(
    initialExp?.ageMessage ?? ""
  );

  const [birthdayMessage, setBirthdayMessage] = useState(
    initialProfile?.birthdayMessage ?? ""
  );
  const [senderName, setSenderName] = useState(
    initialProfile?.senderName ?? ""
  );
  const [musicConfig, setMusicConfig] = useState<MusicConfig>(() =>
    resolveMusicConfig({
      musicTrack: initialProfile?.musicTrack ?? "warm",
      musicConfig: initialProfile?.musicConfig,
    })
  );
  const [showAge, setShowAge] = useState(initialProfile?.showAge ?? false);
  const [age, setAge] = useState<string>(
    initialProfile?.age ? String(initialProfile.age) : ""
  );
  const [ageStyle, setAgeStyle] = useState<AgeStyle>(
    initialProfile?.ageStyle ?? "minimal"
  );
  const [agePlacement, setAgePlacement] = useState<AgePlacement>(
    initialProfile?.agePlacement ?? {
      openingInvitation: false,
      cakeCelebration: true,
      finalWishes: false,
    }
  );

  // 4. Optional Photos
  const [photos, setPhotos] = useState<PhotoItem[]>(
    initialProfile?.photos ?? []
  );
  const [photoUrlDraft, setPhotoUrlDraft] = useState("");
  const [photoCaptionDraft, setPhotoCaptionDraft] = useState("");
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // 5. Optional Access Controls & Notes
  const [passcodeQuestion, setPasscodeQuestion] = useState(
    initialProfile?.passcodeQuestion ?? ""
  );
  const [passcodeAnswer, setPasscodeAnswer] = useState(
    initialProfile?.passcodeAnswer ?? ""
  );
  const [unlockAt, setUnlockAt] = useState(
    initialProfile?.unlockAt ? initialProfile.unlockAt.slice(0, 16) : ""
  );
  const [allowSkip, setAllowSkip] = useState(
    initialProfile?.allowSkip ?? false
  );
  const [privateNotes, setPrivateNotes] = useState(
    initialProfile?.privateNotes ?? ""
  );

  // AI Generation / Shuffle / Preview State
  const [contentSource, setContentSource] = useState<ContentSource>(
    initialExp?.contentSource ?? "default"
  );
  const [lastGeneratedAt, setLastGeneratedAt] = useState<string | undefined>(
    initialExp?.lastGeneratedAt
  );
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [hasEditedManually, setHasEditedManually] = useState(false);
  const [busySection, setBusySection] = useState<
    GeneratableSection | "full" | null
  >(null);
  const [previousSuggestions, setPreviousSuggestions] = useState<string[]>([]);
  const [variationIndex, setVariationIndex] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const markManualEdit = () => {
    setHasEditedManually(true);
    setContentSource((prev) => (prev === "ai" || prev === "fallback" ? "mixed" : "manual"));
  };

  const hasExistingCustomCopy = Boolean(
    openingHeadline.trim() ||
      openingQuestion.trim() ||
      noClickMessages.length > 0 ||
      catDialogues.length > 0 ||
      birthdayMessage.trim()
  );

  const draftProfile: BirthdayProfile = useMemo(() => {
    const cleanNo = noClickMessages.map((s) => s.trim()).filter(Boolean);
    const cleanCats = catDialogues.map((s) => s.trim()).filter(Boolean);

    return {
      id: initialProfile?.id ?? "preview-id",
      slug: slug || slugify(name) || "recipient",
      accessToken: initialProfile?.accessToken ?? "previewToken12",
      requireToken,
      name: name || "Friend",
      nickname: nickname || undefined,
      pronouns,
      recipientType,
      customRecipientType: customRecipientType || undefined,
      relationshipPreset,
      relationship: relationship || undefined,
      mood,
      mixedMoodWeights: mixedWeights,
      language,
      languageInstructions: languageInstructions || undefined,
      humorLevel,
      emotionalIntensity,
      romanticIntensity,
      personalDetails: personalDetails || undefined,
      personalMemories,
      aiInstructions: aiInstructions || undefined,
      experienceContent: {
        openingHeadline: openingHeadline.trim() || undefined,
        openingQuestion: openingQuestion.trim() || undefined,
        yesButtonLabel: yesButtonLabel.trim() || undefined,
        noButtonLabel: noButtonLabel.trim() || undefined,
        yesReactionMessage: yesReactionMessage.trim() || undefined,
        noClickMessages: cleanNo.length > 0 ? cleanNo : undefined,
        catDialogues: cleanCats.length > 0 ? cleanCats : undefined,
        moodMessages: {
          funny: moodMessages.funny?.trim() || undefined,
          cute: moodMessages.cute?.trim() || undefined,
          emotional: moodMessages.emotional?.trim() || undefined,
          romantic: moodMessages.romantic?.trim() || undefined,
        },
        transitionMessage: transitionMessage.trim() || undefined,
        memoriesHeading: memoriesHeading.trim() || undefined,
        memoriesSubtitle: memoriesSubtitle.trim() || undefined,
        cakeRevealTitle: cakeRevealTitle.trim() || undefined,
        cakeRevealMessage: cakeRevealMessage.trim() || undefined,
        ageMessage: showAge && ageMessage.trim() ? ageMessage.trim() : undefined,
        contentSource,
        lastGeneratedAt,
      },
      traits: initialProfile?.traits ?? [],
      habits: initialProfile?.habits ?? [],
      favorites: initialProfile?.favorites ?? { food: [], hobbies: [], shows: [] },
      catchphrases: initialProfile?.catchphrases ?? [],
      insideJokes,
      incidents: initialProfile?.incidents ?? [],
      roastLevel: initialProfile?.roastLevel ?? 1,
      boundaries: {
        neverMention,
        avoidTopics: initialProfile?.boundaries?.avoidTopics ?? [
          "appearance",
          "weight",
          "health",
        ],
      },
      questionCount: initialProfile?.questionCount ?? 5,
      enabledGames: initialProfile?.enabledGames ?? ["brain-cells"],
      allowSkip,
      theme: initialProfile?.theme ?? "noir",
      birthdayMessage: birthdayMessage.trim(),
      senderName: senderName || undefined,
      catMessages: cleanCats.length > 0 ? cleanCats : undefined,
      catConfig,
      photos,
      musicTrack:
        musicConfig.source === "builtin" && musicConfig.builtinTrackId === "none"
          ? "none"
          : musicConfig.source === "builtin" && musicConfig.builtinTrackId === "playful"
          ? "playful"
          : "warm",
      musicConfig,
      showAge,
      age: age ? Number(age) : undefined,
      ageStyle,
      agePlacement,
      unlockAt: unlockAt ? new Date(unlockAt).toISOString() : undefined,
      passcodeQuestion: passcodeQuestion || undefined,
      passcodeAnswer: passcodeAnswer || undefined,
      status,
      privateNotes: privateNotes || undefined,
    };
  }, [
    initialProfile,
    slug,
    name,
    requireToken,
    nickname,
    pronouns,
    recipientType,
    customRecipientType,
    relationshipPreset,
    relationship,
    mood,
    mixedWeights,
    language,
    languageInstructions,
    humorLevel,
    emotionalIntensity,
    romanticIntensity,
    personalDetails,
    personalMemories,
    aiInstructions,
    openingHeadline,
    openingQuestion,
    yesButtonLabel,
    noButtonLabel,
    yesReactionMessage,
    noClickMessages,
    catDialogues,
    moodMessages,
    transitionMessage,
    catConfig,
    memoriesHeading,
    memoriesSubtitle,
    cakeRevealTitle,
    cakeRevealMessage,
    ageMessage,
    contentSource,
    lastGeneratedAt,
    insideJokes,
    neverMention,
    allowSkip,
    birthdayMessage,
    senderName,
    photos,
    musicConfig,
    showAge,
    age,
    ageStyle,
    agePlacement,
    unlockAt,
    passcodeQuestion,
    passcodeAnswer,
    status,
    privateNotes,
  ]);

  const callGenerateApi = async (
    genMode: "full" | "section",
    section?: GeneratableSection
  ) => {
    setError(null);
    if (!name.trim()) {
      setError("Enter the recipient's name first so generation can personalize their experience.");
      return;
    }

    if (genMode === "full" && (hasEditedManually || hasExistingCustomCopy)) {
      const ok = window.confirm(
        "Replace existing or manually edited experience messages with a fresh generation?"
      );
      if (!ok) return;
    }

    setBusySection(genMode === "full" ? "full" : (section ?? "full"));
    const nextVarIdx = variationIndex + 1;
    setVariationIndex(nextVarIdx);

    try {
      const res = await fetch("/api/admin/generate-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: genMode,
          section,
          variationIndex: nextVarIdx,
          name: name.trim(),
          nickname: nickname.trim() || undefined,
          pronouns,
          recipientType,
          customRecipientType: customRecipientType.trim() || undefined,
          relationshipPreset,
          relationship: relationship.trim() || undefined,
          mood,
          mixedMoodWeights: mood === "mixed" ? mixedWeights : undefined,
          language,
          languageInstructions: languageInstructions.trim() || undefined,
          humorLevel,
          emotionalIntensity,
          romanticIntensity,
          showAge,
          age: age ? Number(age) : undefined,
          ageStyle,
          personalDetails: personalDetails.trim() || undefined,
          personalMemories,
          insideJokes: insideJokes.filter((j) => j.safeToTease).map((j) => j.text),
          photoCount: photos.length,
          photoCaptions: photos.map((p) => p.caption ?? "").filter(Boolean),
          aiInstructions: aiInstructions.trim() || undefined,
          neverMention,
          avoidTopics: draftProfile.boundaries.avoidTopics,
          previousSuggestions,
        }),
      });

      const payload = (await res.json()) as {
        error?: string;
        source?: "ai" | "fallback";
        modelUsed?: string;
        fallbackReason?: string;
        content?: Partial<GeneratedExperienceBundle>;
      };

      if (!res.ok || !payload.content) {
        setError(payload.error || "Content generation failed. Please try again.");
        return;
      }

      const generated = payload.content;
      const nowIso = new Date().toISOString();
      setLastGeneratedAt(nowIso);

      if (payload.source === "ai") {
        setContentSource(genMode === "full" ? "ai" : "mixed");
        setModelUsed(payload.modelUsed ?? "gemini-3.8-flash");
        setFallbackNotice(null);
      } else {
        setContentSource(genMode === "full" ? "fallback" : "mixed");
        setModelUsed(null);
        setFallbackNotice(
          payload.fallbackReason ||
            "Gemini API unavailable; curated fallback content was generated."
        );
      }

      if (generated.openingHeadline !== undefined) {
        setOpeningHeadline(generated.openingHeadline);
        setPreviousSuggestions((prev) =>
          [generated.openingHeadline!, ...prev].slice(0, 8)
        );
      }
      if (generated.openingQuestion !== undefined) {
        setOpeningQuestion(generated.openingQuestion);
      }
      if (generated.yesButtonLabel !== undefined) {
        setYesButtonLabel(generated.yesButtonLabel);
      }
      if (generated.noButtonLabel !== undefined) {
        setNoButtonLabel(generated.noButtonLabel);
      }
      if (generated.yesReactionMessage !== undefined) {
        setYesReactionMessage(generated.yesReactionMessage);
      }
      if (generated.noClickMessages !== undefined) {
        setNoClickMessages(generated.noClickMessages);
      }
      if (generated.catDialogues !== undefined) {
        setCatDialogues(generated.catDialogues);
      }
      if (generated.transitionMessage !== undefined) {
        setTransitionMessage(generated.transitionMessage);
      }
      if (generated.moodMessages !== undefined) {
        setMoodMessages(generated.moodMessages);
      }
      if (generated.memoriesHeading !== undefined) {
        setMemoriesHeading(generated.memoriesHeading);
      }
      if (generated.memoriesSubtitle !== undefined) {
        setMemoriesSubtitle(generated.memoriesSubtitle);
      }
      if (
        generated.memoryCaptions &&
        generated.memoryCaptions.length > 0 &&
        photos.length > 0
      ) {
        setPhotos((prev) =>
          prev.map((photo, idx) => ({
            ...photo,
            caption: generated.memoryCaptions?.[idx] || photo.caption,
          }))
        );
      }
      if (generated.cakeRevealTitle !== undefined) {
        setCakeRevealTitle(generated.cakeRevealTitle);
      }
      if (generated.cakeRevealMessage !== undefined) {
        setCakeRevealMessage(generated.cakeRevealMessage);
      }
      if (generated.ageMessage !== undefined) {
        setAgeMessage(generated.ageMessage);
      }
      if (generated.birthdayWishes !== undefined) {
        setBirthdayMessage(generated.birthdayWishes);
      }

      if (genMode === "full") {
        setHasEditedManually(false);
      }
    } catch {
      setError("Network error while generating content. Check your connection and try again.");
    } finally {
      setBusySection(null);
    }
  };

  const handlePhotoFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPhotoError(null);

    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setPhotoError(`You can attach up to ${MAX_PHOTOS} photos per profile.`);
      return;
    }

    const picked = Array.from(files).slice(0, remainingSlots);
    setUploadingPhotos(true);
    try {
      const processed: PhotoItem[] = [];
      for (const file of picked) {
        const dataUrl = await compressImageFileToDataUrl(file);
        processed.push({ url: dataUrl });
      }
      setPhotos((prev) => [...prev, ...processed].slice(0, MAX_PHOTOS));
      if (files.length > remainingSlots) {
        setPhotoError(`Added ${remainingSlots} photo(s). Maximum is ${MAX_PHOTOS}.`);
      }
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : "Failed to process selected photo."
      );
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleReplacePhotoFile = async (index: number, files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setPhotoError(null);
    setUploadingPhotos(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setPhotos((prev) =>
        prev.map((item, idx) =>
          idx === index ? { ...item, url: dataUrl } : item
        )
      );
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : "Failed to replace photo."
      );
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleAddPhotoUrl = () => {
    setPhotoError(null);
    const trimmed = photoUrlDraft.trim();
    if (!trimmed) return;
    if (photos.length >= MAX_PHOTOS) {
      setPhotoError(`Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }
    if (!isAllowedPhotoUrl(trimmed)) {
      setPhotoError("Enter a valid https:// image URL or upload an image file.");
      return;
    }
    setPhotos((prev) => [
      ...prev,
      {
        url: trimmed,
        caption: photoCaptionDraft.trim() || undefined,
      },
    ]);
    setPhotoUrlDraft("");
    setPhotoCaptionDraft("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    if (!name.trim()) {
      setError("Please enter the recipient's name.");
      return;
    }

    const finalSlug = slugify(slug || name);
    if (finalSlug.length < 2) {
      setError("URL slug must be at least 2 alphanumeric characters.");
      return;
    }

    setSaving(true);
    try {
      const endpoint =
        mode === "create"
          ? "/api/admin/profiles"
          : `/api/admin/profiles/${initialProfile!.id}`;
      const method = mode === "create" ? "POST" : "PUT";

      const payload = {
        ...draftProfile,
        id: mode === "create" ? undefined : initialProfile!.id,
        accessToken: mode === "create" ? undefined : initialProfile!.accessToken,
        slug: finalSlug,
      };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string; profile?: BirthdayProfile };
      if (!res.ok) {
        setError(data.error || "Failed to save profile.");
        setSaving(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while saving profile.");
      setSaving(false);
    }
  };

  const mixedTotal =
    mixedWeights.funny +
    mixedWeights.cute +
    mixedWeights.emotional +
    mixedWeights.romantic;

  return (
    <>
      <ExperiencePreviewModal
        open={previewOpen}
        profile={sanitizeProfileForPublic(draftProfile)}
        onClose={() => setPreviewOpen(false)}
      />

      <form onSubmit={handleSave} className="space-y-8">
        {/* 1. Recipient, Type & Relationship */}
        <section className="rounded-2xl border border-white/10 bg-[#111520] p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
            1. Recipient, Relationship &amp; Link Settings
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Recipient Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) {
                    setSlug(slugify(e.target.value));
                  }
                }}
                placeholder="e.g. Ananya"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                URL Slug *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder="ananya"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 font-mono text-sm text-amber-200 focus:border-amber-400 focus:outline-none"
              />
              <p className="mt-1 font-mono text-[11px] text-zinc-500">
                Link: /birthday/{slug || "slug"}
                {requireToken ? `?t=${initialProfile?.accessToken ?? "..."}` : ""}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Recipient Type
              </label>
              <select
                value={recipientType}
                onChange={(e) =>
                  setRecipientType(e.target.value as RecipientType)
                }
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {RECIPIENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {recipientType === "custom" ? (
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                  Custom Recipient Type
                </label>
                <input
                  type="text"
                  value={customRecipientType}
                  onChange={(e) => setCustomRecipientType(e.target.value)}
                  placeholder="e.g. Childhood neighbor, Mentor"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                  Nickname (Optional)
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g. Sunshine, Bro"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Relationship Preset
              </label>
              <select
                value={relationshipPreset}
                onChange={(e) =>
                  setRelationshipPreset(e.target.value as RelationshipPreset)
                }
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {RELATIONSHIP_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Custom Relationship Description (Optional)
              </label>
              <input
                type="text"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="e.g. College lab partner since 2022"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Pronouns
              </label>
              <select
                value={pronouns}
                onChange={(e) =>
                  setPronouns(e.target.value as BirthdayProfile["pronouns"])
                }
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="none">Neutral / Name only</option>
                <option value="she">she / her</option>
                <option value="he">he / him</option>
                <option value="they">they / them</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Link Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as BirthdayProfile["status"])
                }
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="ready">Ready (Live link works)</option>
                <option value="draft">Draft (Admin preview only)</option>
                <option value="archived">Archived (Disabled)</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-zinc-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={requireToken}
              onChange={(e) => setRequireToken(e.target.checked)}
              className="accent-amber-400 h-4 w-4"
            />
            Require secret token in URL (<code>?t=...</code>) so strangers cannot
            guess the link
          </label>
        </section>

        {/* 2. Mood, Language & Personality Controls */}
        <section className="rounded-2xl border border-white/10 bg-[#111520] p-6 space-y-6">
          <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
            2. Experience Mood, Language &amp; Personality
          </h2>

          {/* Mood */}
          <div>
            <label className="block text-sm font-medium text-zinc-200 mb-2">
              Experience Mood
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MOOD_OPTIONS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setMood(item.value)}
                  className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    mood === item.value
                      ? "border-amber-400 bg-amber-400/15 text-white"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25"
                  }`}
                >
                  <p className="font-display text-sm font-bold">{item.title}</p>
                  <p className="text-xs mt-0.5 opacity-80">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Mixed Mood Sliders */}
          {mood === "mixed" && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
                  Mixed Mood Balance (Total: {mixedTotal}%)
                </p>
                <span className="text-xs text-zinc-400">
                  Controls relative tone blend during generation
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    { key: "funny", label: "Funny" },
                    { key: "cute", label: "Cute" },
                    { key: "emotional", label: "Emotional" },
                    { key: "romantic", label: "Romantic" },
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <div className="flex justify-between text-xs text-zinc-300 mb-1">
                      <span>{item.label}</span>
                      <span className="font-mono text-amber-200">
                        {mixedWeights[item.key]}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={mixedWeights[item.key]}
                      onChange={(e) =>
                        setMixedWeights((prev) => ({
                          ...prev,
                          [item.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Language & Instructions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Language
              </label>
              <select
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value as ExperienceLanguage)
                }
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Custom Language Instructions (Optional)
              </label>
              <input
                type="text"
                value={languageInstructions}
                onChange={(e) => setLanguageInstructions(e.target.value)}
                placeholder="e.g. Casual Puneri Marathi, or 70% Hinglish + sweet English ending"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Intensity Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Humour Level
              </label>
              <select
                value={humorLevel}
                onChange={(e) => setHumorLevel(e.target.value as HumorLevel)}
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white"
              >
                <option value="mild">Mild</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
                <option value="chaotic">Absolutely Chaotic</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Emotional Intensity
              </label>
              <select
                value={emotionalIntensity}
                onChange={(e) =>
                  setEmotionalIntensity(e.target.value as EmotionalIntensity)
                }
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white"
              >
                <option value="light">Light</option>
                <option value="balanced">Balanced</option>
                <option value="deep">Deeply Emotional</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Romantic Intensity
              </label>
              <select
                value={romanticIntensity}
                onChange={(e) =>
                  setRomanticIntensity(e.target.value as RomanticIntensity)
                }
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white"
              >
                <option value="subtle">Subtle</option>
                <option value="moderate">Moderate</option>
                <option value="strong">Strong</option>
              </select>
            </div>
          </div>

          {/* Personal Details & Memories for AI */}
          <div className="space-y-4 pt-2 border-t border-white/10">
            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Personal Details (Optional — guides AI without inventing facts)
              </label>
              <textarea
                rows={2}
                value={personalDetails}
                onChange={(e) => setPersonalDetails(e.target.value)}
                placeholder="e.g. Loves iced coffee, always rescues stray cats, obsessed with late-night drives..."
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <StringListEditor
              label="Personal Memories (Optional)"
              hint="Specific moments you want mentioned"
              items={personalMemories}
              maxItems={10}
              placeholder="e.g. That rainy chai stop after finals"
              onChange={setPersonalMemories}
            />

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-200">
                Inside Jokes (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={jokeDraft}
                  onChange={(e) => setJokeDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const clean = jokeDraft.trim();
                      if (!clean) return;
                      setInsideJokes((prev) => [
                        ...prev,
                        { id: `j-${Date.now()}`, text: clean, safeToTease: true },
                      ]);
                      setJokeDraft("");
                    }
                  }}
                  placeholder="e.g. Banned from GPS navigation duty"
                  className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = jokeDraft.trim();
                    if (!clean) return;
                    setInsideJokes((prev) => [
                      ...prev,
                      { id: `j-${Date.now()}`, text: clean, safeToTease: true },
                    ]);
                    setJokeDraft("");
                  }}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15 cursor-pointer"
                >
                  Add
                </button>
              </div>
              {insideJokes.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {insideJokes.map((j, idx) => (
                    <span
                      key={j.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs text-amber-200"
                    >
                      <span>{j.text}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setInsideJokes((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-amber-300/70 hover:text-white cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StringListEditor
                label="Never Mention (Hard Blocklist)"
                items={neverMention}
                maxItems={20}
                placeholder="Topics/words to avoid completely"
                onChange={setNeverMention}
              />

              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                  Extra AI Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  placeholder="e.g. Keep the jokes lighthearted and end with a genuinely touching final wish"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 3. AI Magic + Shuffle + Editable Experience Copy */}
        <section className="rounded-2xl border border-white/10 bg-[#111520] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                3. Customize Experience &amp; AI Magic
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Write your own copy, generate with Gemini AI, shuffle variations,
                and preview before saving. Leave any field blank to use smart defaults.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                disabled={busySection !== null}
                onClick={() => void callGenerateApi("full")}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 px-4 py-2.5 font-display text-xs sm:text-sm font-bold text-zinc-950 shadow-md hover:brightness-105 disabled:opacity-50 cursor-pointer"
              >
                <span>✨</span>
                <span>
                  {busySection === "full"
                    ? "Generating..."
                    : "AI Magic – Generate for Me"}
                </span>
              </button>

              <button
                type="button"
                disabled={busySection !== null}
                onClick={() => void callGenerateApi("full")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 font-display text-xs sm:text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-50 cursor-pointer"
              >
                <span>🔀</span>
                <span>Shuffle Entire Experience</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-4 py-2.5 font-display text-xs sm:text-sm font-semibold text-emerald-200 hover:bg-emerald-400/25 cursor-pointer"
              >
                <span>👁️</span>
                <span>Preview Full Experience</span>
              </button>
            </div>
          </div>

          {/* Provenance Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono uppercase tracking-wider text-zinc-400">
                Content Source:
              </span>
              {contentSource === "ai" && (
                <span className="rounded-full border border-emerald-400/40 bg-emerald-400/15 px-2.5 py-0.5 font-mono text-emerald-200">
                  ✨ Gemini AI ({modelUsed || "gemini-3.8-flash"})
                </span>
              )}
              {contentSource === "fallback" && (
                <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 font-mono text-amber-200">
                  🎨 Curated Fallback (Offline / Quota Safe)
                </span>
              )}
              {contentSource === "mixed" && (
                <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-2.5 py-0.5 font-mono text-sky-200">
                  ✏️ Approved / Edited Mix
                </span>
              )}
              {contentSource === "manual" && (
                <span className="rounded-full border border-purple-400/40 bg-purple-400/15 px-2.5 py-0.5 font-mono text-purple-200">
                  ✍️ Manual Customization
                </span>
              )}
              {contentSource === "default" && (
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-zinc-300">
                  Default Mood &amp; Language Presets
                </span>
              )}
            </div>
            {fallbackNotice && (
              <span className="text-amber-300/90 font-mono text-[11px]">
                {fallbackNotice}
              </span>
            )}
          </div>

          {/* A. Opening Invitation */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-4">
            <SectionHeader
              title="A. Opening Invitation"
              section="opening"
              busySection={busySection}
              onShuffle={(s) => void callGenerateApi("section", s)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Opening Headline (leave blank for automatic mood default)
                </label>
                <input
                  type="text"
                  value={openingHeadline}
                  onChange={(e) => {
                    setOpeningHeadline(e.target.value);
                    markManualEdit();
                  }}
                  placeholder="Heyyy! Someone made something special for you..."
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Opening Question
                </label>
                <input
                  type="text"
                  value={openingQuestion}
                  onChange={(e) => {
                    setOpeningQuestion(e.target.value);
                    markManualEdit();
                  }}
                  placeholder="Do you wanna see what's inside? 👀"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                />
              </div>
            </div>
          </div>

          {/* B. YES / NO Interactions */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-4">
            <SectionHeader
              title="B. YES & NO Interaction Messages"
              section="yesNo"
              busySection={busySection}
              onShuffle={(s) => void callGenerateApi("section", s)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  YES Button Label
                </label>
                <input
                  type="text"
                  value={yesButtonLabel}
                  onChange={(e) => {
                    setYesButtonLabel(e.target.value);
                    markManualEdit();
                  }}
                  placeholder="YES 💗"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  NO Button Label
                </label>
                <input
                  type="text"
                  value={noButtonLabel}
                  onChange={(e) => {
                    setNoButtonLabel(e.target.value);
                    markManualEdit();
                  }}
                  placeholder="NO 🙃"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  YES Reaction Line
                </label>
                <input
                  type="text"
                  value={yesReactionMessage}
                  onChange={(e) => {
                    setYesReactionMessage(e.target.value);
                    markManualEdit();
                  }}
                  placeholder="Flowers are blooming for you! 🌸"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                />
              </div>
            </div>

            <StringListEditor
              label="NO Click Message Progression (Optional)"
              hint={`${noClickMessages.length}/6 steps`}
              items={noClickMessages}
              maxItems={6}
              placeholder="Click 1: Really? Why not? 🥺"
              onChange={(next) => {
                setNoClickMessages(next);
                markManualEdit();
              }}
            />
          </div>

          {/* C. Cat Speech Bubble & Transition */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-4">
            <SectionHeader
              title="C. Cat Dialogues & Transition Message"
              section="catDialogues"
              busySection={busySection}
              onShuffle={(s) => void callGenerateApi("section", s)}
            />
            <StringListEditor
              label="Cat Speech Bubble Messages"
              hint={`${catDialogues.length}/6 lines`}
              items={catDialogues}
              maxItems={6}
              placeholder="Hehe! I knew you'd say yes! 🐱"
              onChange={(next) => {
                setCatDialogues(next);
                markManualEdit();
              }}
            />
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Transition Message (before cake loads)
              </label>
              <input
                type="text"
                value={transitionMessage}
                onChange={(e) => {
                  setTransitionMessage(e.target.value);
                  markManualEdit();
                }}
                placeholder="Bringing out your birthday cake... 🎂"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
              />
            </div>

            <CatStickerControls
              value={catConfig}
              mood={mood}
              mixedMoodWeights={mixedWeights}
              catDialogues={catDialogues}
              recipientName={name}
              onChange={setCatConfig}
            />
          </div>

          {/* D. Mood Highlights */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-4">
            <SectionHeader
              title="D. Mood Notes (Funny / Cute / Emotional / Romantic)"
              section="moodMessages"
              busySection={busySection}
              onShuffle={(s) => void callGenerateApi("section", s)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  { key: "funny", label: "Funny Message" },
                  { key: "cute", label: "Cute Message" },
                  { key: "emotional", label: "Emotional Message" },
                  { key: "romantic", label: "Romantic Message" },
                ] as const
              ).map((item) => (
                <div key={item.key}>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    {item.label} (Optional)
                  </label>
                  <input
                    type="text"
                    value={moodMessages[item.key] ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMoodMessages((prev) => ({
                        ...prev,
                        [item.key]: val || undefined,
                      }));
                      markManualEdit();
                    }}
                    placeholder={`Optional ${item.key} line...`}
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* E. Cake Reveal & Final Birthday Wishes */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-4">
            <SectionHeader
              title="E. Cake Reveal & Final Birthday Wishes"
              section="wishes"
              busySection={busySection}
              onShuffle={(s) => void callGenerateApi("section", s)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-zinc-300">
                    Cake Page Heading (Optional)
                  </label>
                  <button
                    type="button"
                    disabled={busySection !== null}
                    onClick={() => void callGenerateApi("section", "cakeReveal")}
                    className="font-mono text-[11px] text-amber-300 hover:underline cursor-pointer"
                  >
                    🔀 Shuffle Cake Text
                  </button>
                </div>
                <input
                  type="text"
                  value={cakeRevealTitle}
                  onChange={(e) => {
                    setCakeRevealTitle(e.target.value);
                    markManualEdit();
                  }}
                  placeholder={`Happy Birthday, ${name || "Friend"}!`}
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Cake-Reveal Subtitle (Optional)
                </label>
                <input
                  type="text"
                  value={cakeRevealMessage}
                  onChange={(e) => {
                    setCakeRevealMessage(e.target.value);
                    markManualEdit();
                  }}
                  placeholder="Make a wish and blow out the candles ✨"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Final Birthday Wishes (leave blank to auto-use mood &amp; language default)
              </label>
              <textarea
                rows={5}
                value={birthdayMessage}
                onChange={(e) => {
                  setBirthdayMessage(e.target.value);
                  markManualEdit();
                }}
                placeholder="Write heartfelt wishes in your chosen language, or click ✨ AI Magic above..."
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Signed By (Sender Name)
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="e.g. Always yours, Sam"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <MusicPickerSection
              profileScope={initialProfile?.id || slug || "draft"}
              mood={mood}
              language={language}
              value={musicConfig}
              onChange={setMusicConfig}
            />

            <div className="rounded-xl border border-white/10 bg-black/20 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 text-sm font-medium text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAge}
                    onChange={(e) => setShowAge(e.target.checked)}
                    className="accent-amber-400 h-4 w-4"
                  />
                  Show recipient&apos;s age (optional)
                </label>

                {showAge && age && (
                  <button
                    type="button"
                    disabled={busySection !== null}
                    onClick={() => void callGenerateApi("section", "age")}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-400/10 px-2.5 py-1 font-mono text-[11px] text-amber-200 hover:bg-amber-400/20 disabled:opacity-50 cursor-pointer"
                  >
                    <span>🔀</span>
                    <span>Shuffle Age Line</span>
                  </button>
                )}
              </div>

              {showAge && (
                <div className="space-y-4 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1">
                        Recipient&apos;s Age
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="e.g. 21"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1">
                        Age Presentation Style
                      </label>
                      <select
                        value={ageStyle}
                        onChange={(e) => setAgeStyle(e.target.value as AgeStyle)}
                        className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2 text-sm text-white"
                      >
                        <option value="minimal">Minimal (&quot;Happy 21st Birthday!&quot;)</option>
                        <option value="funny">Funny (&quot;21 years of causing trouble! 😂&quot;)</option>
                        <option value="cute">Cute (&quot;Level 21 unlocked! 🎀&quot;)</option>
                        <option value="emotional">Emotional (&quot;Another beautiful year...&quot;)</option>
                        <option value="romantic">Romantic (&quot;Another year making the world prettier...&quot;)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Where Age Appears
                    </label>
                    <div className="flex flex-wrap gap-4 text-xs text-zinc-300">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={agePlacement.openingInvitation}
                          onChange={(e) =>
                            setAgePlacement((prev) => ({
                              ...prev,
                              openingInvitation: e.target.checked,
                            }))
                          }
                          className="accent-amber-400"
                        />
                        Opening invitation
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={agePlacement.cakeCelebration}
                          onChange={(e) =>
                            setAgePlacement((prev) => ({
                              ...prev,
                              cakeCelebration: e.target.checked,
                            }))
                          }
                          className="accent-amber-400"
                        />
                        Cake celebration
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={agePlacement.finalWishes}
                          onChange={(e) =>
                            setAgePlacement((prev) => ({
                              ...prev,
                              finalWishes: e.target.checked,
                            }))
                          }
                          className="accent-amber-400"
                        />
                        Final birthday wishes
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Custom / AI Age Message (leave blank for automatic style text)
                    </label>
                    <input
                      type="text"
                      value={ageMessage}
                      onChange={(e) => {
                        setAgeMessage(e.target.value);
                        markManualEdit();
                      }}
                      placeholder="Auto-formatted according to style & language..."
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 4. Optional Personal Photographs */}
        <section className="rounded-2xl border border-white/10 bg-[#111520] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                4. Personal Photographs &amp; Memories (Completely Optional)
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Upload photos to display in a scrapbook memories gallery. Leave empty
                to hide the memories section automatically.
              </p>
            </div>
            <button
              type="button"
              disabled={busySection !== null}
              onClick={() => void callGenerateApi("section", "memories")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1 font-mono text-xs text-amber-200 hover:bg-amber-400/20 disabled:opacity-50 cursor-pointer"
            >
              <span>🔀</span>
              <span>Shuffle Memories Text</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Memories Section Heading
              </label>
              <input
                type="text"
                value={memoriesHeading}
                onChange={(e) => {
                  setMemoriesHeading(e.target.value);
                  markManualEdit();
                }}
                placeholder="Moments Worth Keeping"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Memories Subtitle
              </label>
              <input
                type="text"
                value={memoriesSubtitle}
                onChange={(e) => {
                  setMemoriesSubtitle(e.target.value);
                  markManualEdit();
                }}
                placeholder="Little snapshots I never want to forget"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 font-display text-sm font-bold text-zinc-950 hover:bg-amber-300 cursor-pointer">
              <span>
                {uploadingPhotos
                  ? "Processing Photos..."
                  : `Upload Photos (${photos.length}/${MAX_PHOTOS})`}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                disabled={uploadingPhotos || photos.length >= MAX_PHOTOS}
                onChange={(e) => {
                  void handlePhotoFilesUpload(e.target.files);
                  e.target.value = "";
                }}
                className="sr-only"
              />
            </label>
            <span className="text-xs text-zinc-400">
              Select one or multiple images (PNG, JPG, WebP, GIF)
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={photoUrlDraft}
              onChange={(e) => setPhotoUrlDraft(e.target.value)}
              placeholder="Or paste an https:// image URL..."
              className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
            <input
              type="text"
              value={photoCaptionDraft}
              onChange={(e) => setPhotoCaptionDraft(e.target.value)}
              placeholder="Caption (optional)"
              className="sm:w-48 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddPhotoUrl}
              disabled={photos.length >= MAX_PHOTOS}
              className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15 disabled:opacity-40 cursor-pointer"
            >
              Add URL
            </button>
          </div>

          {photoError && (
            <p className="font-mono text-xs text-rose-400">{photoError}</p>
          )}

          {photos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {photos.map((p, i) => (
                <div
                  key={`${p.url.slice(0, 40)}-${i}`}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-2.5"
                >
                  <div className="overflow-hidden rounded-lg bg-black/30">
                    <Image
                      src={p.url}
                      alt={p.caption || `Uploaded memory ${i + 1}`}
                      width={400}
                      height={260}
                      unoptimized
                      className="h-40 w-full object-cover"
                    />
                  </div>
                  <input
                    type="text"
                    maxLength={120}
                    value={p.caption ?? ""}
                    onChange={(e) =>
                      setPhotos((prev) =>
                        prev.map((item, idx) =>
                          idx === i
                            ? { ...item, caption: e.target.value || undefined }
                            : item
                        )
                      )
                    }
                    placeholder="Write a caption (optional)..."
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <label className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs text-zinc-200 hover:bg-white/10 cursor-pointer">
                      Replace
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        disabled={uploadingPhotos}
                        onChange={(e) => {
                          void handleReplacePhotoFile(i, e.target.files);
                          e.target.value = "";
                        }}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 5. Optional Unlock & Private Notes */}
        <section className="rounded-2xl border border-white/10 bg-[#111520] p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
            5. Optional Unlock Gate &amp; Private Notes
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Optional Passcode Question
              </label>
              <input
                type="text"
                value={passcodeQuestion}
                onChange={(e) => setPasscodeQuestion(e.target.value)}
                placeholder="e.g. What's our favorite coffee spot?"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Passcode Answer
              </label>
              <input
                type="text"
                value={passcodeAnswer}
                onChange={(e) => setPasscodeAnswer(e.target.value)}
                placeholder="Case-insensitive answer"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                Scheduled Unlock Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={unlockAt}
                onChange={(e) => setUnlockAt(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowSkip}
                  onChange={(e) => setAllowSkip(e.target.checked)}
                  className="accent-amber-400"
                />
                Allow &quot;Skip to Cake&quot; button on welcome screen
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-200 mb-1.5">
              Private Admin Notes (never sent to recipient)
            </label>
            <input
              type="text"
              value={privateNotes}
              onChange={(e) => setPrivateNotes(e.target.value)}
              placeholder="Reminder notes for yourself..."
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white"
            />
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 font-mono text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <Link
            href="/admin"
            className="w-full sm:w-auto text-center rounded-xl border border-white/15 px-5 py-3 text-sm font-medium text-zinc-300 hover:bg-white/5"
          >
            Cancel
          </Link>

          <div className="flex flex-col sm:flex-row w-full sm:w-auto gap-3">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="w-full sm:w-auto rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-6 py-3 font-display text-sm font-bold text-emerald-200 hover:bg-emerald-400/25 cursor-pointer"
            >
              Preview Before Saving
            </button>
            <button
              type="submit"
              disabled={saving || uploadingPhotos || busySection !== null}
              className="w-full sm:w-auto rounded-xl bg-amber-400 px-8 py-3 font-display text-sm font-bold text-zinc-950 hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? "Saving..."
                : mode === "create"
                  ? "Approve & Create Profile"
                  : "Approve & Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

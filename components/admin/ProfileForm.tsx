"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  getPersonalizationScore,
  sanitizeProfileForPublic,
  type AvoidTopic,
  type BirthdayProfile,
  type InsideJoke,
  type MiniGameId,
  type PhotoItem,
  type RoastLevel,
} from "@/lib/schema/profile";
import {
  buildPersonalizedIntroLines,
  selectQuestionsForProfile,
} from "@/engine/questions/selector";

interface ProfileFormProps {
  mode: "create" | "edit";
  initialProfile?: BirthdayProfile;
}

const AVOID_TOPICS: AvoidTopic[] = [
  "appearance",
  "age",
  "weight",
  "relationships",
  "money",
  "career",
  "family",
  "health",
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function StringListEditor({
  label,
  hint,
  items,
  placeholder,
  onChange,
}: {
  label: string;
  hint?: string;
  items: string[];
  placeholder: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const addItem = () => {
    const clean = draft.trim();
    if (!clean) return;
    if (!items.includes(clean)) {
      onChange([...items, clean]);
    }
    setDraft("");
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-sm font-medium text-zinc-200">{label}</label>
        {hint && <span className="text-xs text-zinc-500">{hint}</span>}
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
          className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15 cursor-pointer"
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

export function ProfileForm({ mode, initialProfile }: ProfileFormProps) {
  const router = useRouter();

  const [name, setName] = useState(initialProfile?.name ?? "");
  const [slug, setSlug] = useState(initialProfile?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialProfile?.slug));
  const [nickname, setNickname] = useState(initialProfile?.nickname ?? "");
  const [pronouns, setPronouns] = useState<BirthdayProfile["pronouns"]>(
    initialProfile?.pronouns ?? "none"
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

  const [traits, setTraits] = useState<string[]>(initialProfile?.traits ?? []);
  const [habits, setHabits] = useState<string[]>(initialProfile?.habits ?? []);
  const [foods, setFoods] = useState<string[]>(
    initialProfile?.favorites.food ?? []
  );
  const [hobbies, setHobbies] = useState<string[]>(
    initialProfile?.favorites.hobbies ?? []
  );
  const [shows, setShows] = useState<string[]>(
    initialProfile?.favorites.shows ?? []
  );
  const [catchphrases, setCatchphrases] = useState<string[]>(
    initialProfile?.catchphrases ?? []
  );
  const [incidents, setIncidents] = useState<string[]>(
    initialProfile?.incidents ?? []
  );
  const [insideJokes, setInsideJokes] = useState<InsideJoke[]>(
    initialProfile?.insideJokes ?? []
  );
  const [jokeDraft, setJokeDraft] = useState("");

  const [roastLevel, setRoastLevel] = useState<RoastLevel>(
    initialProfile?.roastLevel ?? 2
  );
  const [neverMention, setNeverMention] = useState<string[]>(
    initialProfile?.boundaries.neverMention ?? []
  );
  const [avoidTopics, setAvoidTopics] = useState<AvoidTopic[]>(
    initialProfile?.boundaries.avoidTopics ?? ["appearance", "weight", "health"]
  );

  const [questionCount, setQuestionCount] = useState(
    initialProfile?.questionCount ?? 5
  );
  const [enabledGames, setEnabledGames] = useState<MiniGameId[]>(
    initialProfile?.enabledGames ?? ["brain-cells"]
  );
  const [theme, setTheme] = useState<BirthdayProfile["theme"]>(
    initialProfile?.theme ?? "noir"
  );
  const [allowSkip, setAllowSkip] = useState(
    initialProfile?.allowSkip ?? false
  );

  const [birthdayMessage, setBirthdayMessage] = useState(
    initialProfile?.birthdayMessage ?? ""
  );
  const [senderName, setSenderName] = useState(
    initialProfile?.senderName ?? ""
  );
  const [musicTrack, setMusicTrack] = useState<BirthdayProfile["musicTrack"]>(
    initialProfile?.musicTrack ?? "warm"
  );
  const [showAge, setShowAge] = useState(initialProfile?.showAge ?? false);
  const [age, setAge] = useState<string>(
    initialProfile?.age ? String(initialProfile.age) : ""
  );
  const [photos, setPhotos] = useState<PhotoItem[]>(
    initialProfile?.photos ?? []
  );
  const [photoUrlDraft, setPhotoUrlDraft] = useState("");
  const [photoCaptionDraft, setPhotoCaptionDraft] = useState("");

  const [passcodeQuestion, setPasscodeQuestion] = useState(
    initialProfile?.passcodeQuestion ?? ""
  );
  const [passcodeAnswer, setPasscodeAnswer] = useState(
    initialProfile?.passcodeAnswer ?? ""
  );
  const [unlockAt, setUnlockAt] = useState(
    initialProfile?.unlockAt ? initialProfile.unlockAt.slice(0, 16) : ""
  );
  const [privateNotes, setPrivateNotes] = useState(
    initialProfile?.privateNotes ?? ""
  );

  const [simSeed, setSimSeed] = useState(0);
  const [showSimulator, setShowSimulator] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const draftProfile: BirthdayProfile = useMemo(
    () => ({
      id: initialProfile?.id ?? "preview-id",
      slug: slug || slugify(name) || "recipient",
      accessToken: initialProfile?.accessToken ?? "previewToken12",
      requireToken,
      name: name || "Friend",
      nickname: nickname || undefined,
      pronouns,
      relationship: relationship || undefined,
      traits,
      habits,
      favorites: { food: foods, hobbies, shows },
      catchphrases,
      insideJokes,
      incidents,
      roastLevel,
      boundaries: { neverMention, avoidTopics },
      questionCount,
      enabledGames: enabledGames.length ? enabledGames : ["brain-cells"],
      allowSkip,
      theme,
      birthdayMessage:
        birthdayMessage || "Happy Birthday! Wishing you the best year yet.",
      senderName: senderName || undefined,
      photos,
      musicTrack,
      showAge,
      age: age ? Number(age) : undefined,
      unlockAt: unlockAt ? new Date(unlockAt).toISOString() : undefined,
      passcodeQuestion: passcodeQuestion || undefined,
      passcodeAnswer: passcodeAnswer || undefined,
      status,
      privateNotes: privateNotes || undefined,
    }),
    [
      initialProfile,
      slug,
      name,
      requireToken,
      nickname,
      pronouns,
      relationship,
      traits,
      habits,
      foods,
      hobbies,
      shows,
      catchphrases,
      insideJokes,
      incidents,
      roastLevel,
      neverMention,
      avoidTopics,
      questionCount,
      enabledGames,
      allowSkip,
      theme,
      birthdayMessage,
      senderName,
      photos,
      musicTrack,
      showAge,
      age,
      unlockAt,
      passcodeQuestion,
      passcodeAnswer,
      status,
      privateNotes,
    ]
  );

  const personalization = useMemo(
    () => getPersonalizationScore(draftProfile),
    [draftProfile]
  );

  const simulatedFlow = useMemo(() => {
    const pub = sanitizeProfileForPublic(draftProfile);
    return {
      intro: buildPersonalizedIntroLines(pub),
      questions: selectQuestionsForProfile(pub, simSeed),
    };
  }, [draftProfile, simSeed]);

  const toggleGame = (gameId: MiniGameId) => {
    setEnabledGames((prev) => {
      if (prev.includes(gameId)) {
        return prev.length > 1 ? prev.filter((g) => g !== gameId) : prev;
      }
      return [...prev, gameId];
    });
  };

  const toggleAvoidTopic = (topic: AvoidTopic) => {
    setAvoidTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    if (!name.trim()) {
      setError("Please enter the recipient's name.");
      return;
    }
    if (!birthdayMessage.trim()) {
      setError("Please write a birthday message for Stage 5.");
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

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {/* Personalization Meter */}
      <div className="rounded-2xl border border-white/10 bg-[#111520] p-5">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-amber-400">
              PERSONALIZATION METER · TIER {personalization.tier}
            </p>
            <p className="text-sm text-zinc-300 mt-0.5">
              {personalization.label} ({personalization.score}%)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSimulator((s) => !s)}
            className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-2 font-mono text-xs text-amber-200 hover:bg-amber-400/20 cursor-pointer"
          >
            {showSimulator ? "Hide Dry-Run" : "Dry-Run Simulator"}
          </button>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${personalization.score}%` }}
          />
        </div>
      </div>

      {/* Dry-run simulator */}
      {showSimulator && (
        <div className="rounded-2xl border border-amber-400/30 bg-[#141824] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-xs uppercase tracking-widest text-amber-300">
              DRY-RUN PREVIEW (SEED #{simSeed})
            </h3>
            <button
              type="button"
              onClick={() => setSimSeed((s) => s + 1)}
              className="rounded-lg border border-white/15 px-3 py-1 font-mono text-xs text-zinc-200 hover:bg-white/10 cursor-pointer"
            >
              Shuffle Seed
            </button>
          </div>
          <div className="rounded-xl bg-black/30 p-4 font-mono text-xs text-zinc-300 space-y-1">
            {simulatedFlow.intro.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="space-y-2.5">
            {simulatedFlow.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-sm"
              >
                <p className="font-mono text-[11px] text-amber-400 mb-1">
                  Q{idx + 1} · {q.kind.toUpperCase()} · {q.phase.toUpperCase()}
                </p>
                <p className="text-white font-medium">{q.prompt}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1. Basics */}
      <section className="rounded-2xl border border-white/10 bg-[#111520] p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
          1. Recipient & Link Settings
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
              placeholder="e.g. Alex"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-200 mb-1.5">
              Nickname / Alias
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g. Chaos CEO"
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
              placeholder="alex"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 font-mono text-sm text-amber-200 focus:border-amber-400 focus:outline-none"
            />
            <p className="mt-1 font-mono text-[11px] text-zinc-500">
              Link: /birthday/{slug || "slug"}
              {requireToken ? `?t=${initialProfile?.accessToken ?? "..."}` : ""}
            </p>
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
              <option value="they">they / them</option>
              <option value="she">she / her</option>
              <option value="he">he / him</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-200 mb-1.5">
              Relationship
            </label>
            <input
              type="text"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              placeholder="e.g. best friend, sibling, teammate"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-200 mb-1.5">
              Status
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

      {/* 2. Personal Details & Inside Jokes */}
      <section className="rounded-2xl border border-white/10 bg-[#111520] p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
          2. Personality, Habits & Inside Jokes
        </h2>

        <StringListEditor
          label="Personality Traits"
          hint="Optional"
          items={traits}
          placeholder="e.g. dramatic, always late, secretly soft"
          onChange={setTraits}
        />

        <StringListEditor
          label="Funny Habits"
          hint="Used in interrogation & game"
          items={habits}
          placeholder="e.g. snoozes alarms five times"
          onChange={setHabits}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <StringListEditor
            label="Favorite Foods"
            items={foods}
            placeholder="e.g. spicy ramen"
            onChange={setFoods}
          />
          <StringListEditor
            label="Hobbies"
            items={hobbies}
            placeholder="e.g. late-night gaming"
            onChange={setHobbies}
          />
        </div>

        <StringListEditor
          label="Favorite Shows / Movies"
          items={shows}
          placeholder="e.g. The Office"
          onChange={setShows}
        />

        <StringListEditor
          label="Catchphrases"
          items={catchphrases}
          placeholder={`e.g. "It's fine, I'm fine"`}
          onChange={setCatchphrases}
        />

        {/* Inside Jokes with safeToTease toggle */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-200">
            Inside Jokes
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
                  setInsideJokes([
                    ...insideJokes,
                    { id: `j-${Date.now()}`, text: clean, safeToTease: true },
                  ]);
                  setJokeDraft("");
                }
              }}
              placeholder="e.g. The Great IKEA Parking Lot Incident"
              className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const clean = jokeDraft.trim();
                if (!clean) return;
                setInsideJokes([
                  ...insideJokes,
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
            <div className="space-y-2 pt-1">
              {insideJokes.map((j, idx) => (
                <div
                  key={j.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-sm"
                >
                  <span className="text-zinc-200">{j.text}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={j.safeToTease}
                        onChange={(e) =>
                          setInsideJokes(
                            insideJokes.map((item, i) =>
                              i === idx
                                ? { ...item, safeToTease: e.target.checked }
                                : item
                            )
                          )
                        }
                        className="accent-amber-400"
                      />
                      Safe to tease
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setInsideJokes(insideJokes.filter((_, i) => i !== idx))
                      }
                      className="text-rose-400 hover:text-rose-300 text-xs cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <StringListEditor
          label="Funny Incidents"
          hint="Short phrases starting with a verb work best"
          items={incidents}
          placeholder="e.g. walked into the wrong restaurant table"
          onChange={setIncidents}
        />
      </section>

      {/* 3. Roast Intensity, Boundaries & Game */}
      <section className="rounded-2xl border border-white/10 bg-[#111520] p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
          3. Tone, Safety & Pacing
        </h2>

        <div>
          <label className="block text-sm font-medium text-zinc-200 mb-2">
            Roast Intensity
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { level: 1 as RoastLevel, title: "1 · Gentle", desc: "Warm, light teasing" },
              { level: 2 as RoastLevel, title: "2 · Playful", desc: "Cheeky banter & exaggeration" },
              { level: 3 as RoastLevel, title: "3 · Savage-friendly", desc: "Bold roasts, never cruel" },
            ].map((item) => (
              <button
                key={item.level}
                type="button"
                onClick={() => setRoastLevel(item.level)}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  roastLevel === item.level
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-200 mb-1.5">
              Question Count ({questionCount})
            </label>
            <input
              type="range"
              min={3}
              max={8}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
            <p className="text-xs text-zinc-500">
              4–5 keeps total playtime around 2–3 minutes.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-200 mb-1.5">
              Investigation Visual Theme
            </label>
            <select
              value={theme}
              onChange={(e) =>
                setTheme(e.target.value as BirthdayProfile["theme"])
              }
              className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white"
            >
              <option value="noir">Classified Noir (Amber)</option>
              <option value="arcade">Arcade Terminal (Emerald)</option>
              <option value="neon">Neon Case File (Magenta)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-200 mb-2">
            Mini-Game(s)
          </label>
          <div className="flex flex-wrap gap-3">
            {(
              [
                { id: "brain-cells", label: "Collect Missing Brain Cells" },
                { id: "dodge-responsibilities", label: "Dodge Responsibilities" },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGame(g.id)}
                className={`rounded-xl border px-4 py-2 text-sm transition-colors cursor-pointer ${
                  enabledGames.includes(g.id)
                    ? "border-emerald-400/60 bg-emerald-400/15 text-emerald-200"
                    : "border-white/15 bg-white/5 text-zinc-400"
                }`}
              >
                {enabledGames.includes(g.id) ? "✓ " : ""}
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <StringListEditor
          label="Hard Blocklist (Never Mention)"
          hint="Words/phrases skipped everywhere"
          items={neverMention}
          placeholder="e.g. exam results, ex-boyfriend"
          onChange={setNeverMention}
        />

        <div>
          <label className="block text-sm font-medium text-zinc-200 mb-2">
            Avoid Topics
          </label>
          <div className="flex flex-wrap gap-2">
            {AVOID_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => toggleAvoidTopic(topic)}
                className={`rounded-full border px-3 py-1 text-xs capitalize cursor-pointer ${
                  avoidTopics.includes(topic)
                    ? "border-rose-400/60 bg-rose-400/15 text-rose-200"
                    : "border-white/15 bg-white/5 text-zinc-400"
                }`}
              >
                {avoidTopics.includes(topic) ? "Blocked: " : ""}
                {topic}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Birthday Surprise & Delivery */}
      <section className="rounded-2xl border border-white/10 bg-[#111520] p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
          4. Birthday Surprise & Delivery
        </h2>

        <div>
          <label className="block text-sm font-medium text-zinc-200 mb-1.5">
            Warm Birthday Message (Stage 5) *
          </label>
          <textarea
            required
            rows={5}
            value={birthdayMessage}
            onChange={(e) => setBirthdayMessage(e.target.value)}
            placeholder="Write your sincere birthday wishes here (no roasting in this section)..."
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-200 mb-1.5">
              Signed By (Sender Name)
            </label>
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="e.g. Your Best Friend"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-200 mb-1.5">
              Background Music
            </label>
            <select
              value={musicTrack}
              onChange={(e) =>
                setMusicTrack(e.target.value as BirthdayProfile["musicTrack"])
              }
              className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3.5 py-2.5 text-sm text-white"
            >
              <option value="warm">Warm Birthday Chime</option>
              <option value="playful">Playful Melody</option>
              <option value="none">No Music (SFX only)</option>
            </select>
          </div>
        </div>

        {/* Optional Photos */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-200">
            Optional Photos (Image URLs)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={photoUrlDraft}
              onChange={(e) => setPhotoUrlDraft(e.target.value)}
              placeholder="https://..."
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
              onClick={() => {
                if (!photoUrlDraft.trim()) return;
                setPhotos([
                  ...photos,
                  {
                    url: photoUrlDraft.trim(),
                    caption: photoCaptionDraft.trim() || undefined,
                  },
                ]);
                setPhotoUrlDraft("");
                setPhotoCaptionDraft("");
              }}
              className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15 cursor-pointer"
            >
              Add Photo
            </button>
          </div>
          {photos.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {photos.map((p, i) => (
                <div
                  key={`${p.url}-${i}`}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300"
                >
                  <span className="truncate max-w-[75%]">
                    {p.url} {p.caption ? `— "${p.caption}"` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))}
                    className="text-rose-400 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Optional Extras */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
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
          <div className="flex flex-col justify-end gap-2">
            <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showAge}
                onChange={(e) => setShowAge(e.target.checked)}
                className="accent-amber-400"
              />
              Show age on cake
            </label>
            {showAge && (
              <input
                type="number"
                min={1}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Age"
                className="w-28 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-white"
              />
            )}
            <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={allowSkip}
                onChange={(e) => setAllowSkip(e.target.checked)}
                className="accent-amber-400"
              />
              Allow &quot;Skip to Cake&quot; button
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
        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto rounded-xl bg-amber-400 px-8 py-3 font-display text-sm font-bold text-zinc-950 hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
        >
          {saving
            ? "Saving..."
            : mode === "create"
              ? "Create Birthday Profile"
              : "Save Changes"}
        </button>
      </div>
    </form>
  );
}

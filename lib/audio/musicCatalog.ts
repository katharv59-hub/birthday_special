export type MusicCategory =
  | "Bollywood"
  | "Hollywood"
  | "Hindi"
  | "Marathi"
  | "Punjabi"
  | "English"
  | "Romantic"
  | "Sad"
  | "Funny/Meme"
  | "Phonk"
  | "Pop"
  | "Hip-hop"
  | "Instrumental"
  | "Birthday"
  | "Trending";

export const MUSIC_CATEGORIES: MusicCategory[] = [
  "Birthday",
  "Trending",
  "Bollywood",
  "Hollywood",
  "Hindi",
  "Marathi",
  "Punjabi",
  "English",
  "Romantic",
  "Sad",
  "Funny/Meme",
  "Phonk",
  "Pop",
  "Hip-hop",
  "Instrumental",
];

export type SynthStyle =
  | "none"
  | "warm-birthday"
  | "playful-birthday"
  | "musicbox"
  | "bollywood-romantic"
  | "bollywood-pop"
  | "marathi-folk"
  | "punjabi-bhangra"
  | "hollywood-cinema"
  | "neon-pop"
  | "lofi-sad"
  | "funny-meme"
  | "phonk-drift"
  | "hiphop-groove"
  | "romantic-rhodes";

export interface BuiltinMusicTrack {
  id: string;
  title: string;
  artist: string;
  durationSeconds: number;
  bpm: number;
  categories: MusicCategory[];
  moodTags: Array<"funny" | "cute" | "emotional" | "romantic">;
  languages: Array<"en" | "hi" | "mr" | "hinglish">;
  coverGradient: [string, string];
  coverEmoji: string;
  synthStyle: SynthStyle;
  isSilent?: boolean;
  recommended?: boolean;
}

export const BUILTIN_MUSIC_TRACKS: BuiltinMusicTrack[] = [
  {
    id: "warm",
    title: "Warm Birthday Chime",
    artist: "Studio Rhodes",
    durationSeconds: 24,
    bpm: 96,
    categories: ["Birthday", "Instrumental", "English"],
    moodTags: ["cute", "emotional", "romantic"],
    languages: ["en", "hi", "mr", "hinglish"],
    coverGradient: ["#fb7185", "#f59e0b"],
    coverEmoji: "🎂",
    synthStyle: "warm-birthday",
    recommended: true,
  },
  {
    id: "playful",
    title: "Playful Melody",
    artist: "Sparkle Synth",
    durationSeconds: 22,
    bpm: 120,
    categories: ["Birthday", "Pop", "Trending"],
    moodTags: ["cute", "funny"],
    languages: ["en", "hinglish"],
    coverGradient: ["#ec4899", "#8b5cf6"],
    coverEmoji: "🎈",
    synthStyle: "playful-birthday",
    recommended: true,
  },
  {
    id: "none",
    title: "No Music (SFX only)",
    artist: "Quiet Mode",
    durationSeconds: 0,
    bpm: 0,
    categories: ["Birthday"],
    moodTags: ["emotional", "funny", "cute", "romantic"],
    languages: ["en", "hi", "mr", "hinglish"],
    coverGradient: ["#334155", "#1e293b"],
    coverEmoji: "🔇",
    synthStyle: "none",
    isSilent: true,
  },
  {
    id: "dil-se-celebration",
    title: "Dil Se Celebration",
    artist: "Aarav Bansuri Collective",
    durationSeconds: 28,
    bpm: 94,
    categories: ["Bollywood", "Hindi", "Romantic", "Trending"],
    moodTags: ["romantic", "emotional", "cute"],
    languages: ["hi", "hinglish"],
    coverGradient: ["#f43f5e", "#db2777"],
    coverEmoji: "🪷",
    synthStyle: "bollywood-romantic",
    recommended: true,
  },
  {
    id: "shaam-mastani-pop",
    title: "Shaam Mastani Groove",
    artist: "Mumbai Disco Lab",
    durationSeconds: 26,
    bpm: 116,
    categories: ["Bollywood", "Hindi", "Pop", "Trending"],
    moodTags: ["funny", "cute"],
    languages: ["hi", "hinglish"],
    coverGradient: ["#f59e0b", "#ea580c"],
    coverEmoji: "🪩",
    synthStyle: "bollywood-pop",
  },
  {
    id: "sukhachi-gani",
    title: "Sukhachi Gani",
    artist: "Sahyadri Acoustic",
    durationSeconds: 26,
    bpm: 104,
    categories: ["Marathi", "Instrumental", "Romantic"],
    moodTags: ["cute", "emotional", "romantic"],
    languages: ["mr", "hi"],
    coverGradient: ["#fb923c", "#f43f5e"],
    coverEmoji: "🌺",
    synthStyle: "marathi-folk",
    recommended: true,
  },
  {
    id: "bhangra-bounce",
    title: "Patiala Party Bounce",
    artist: "Dhol Bass Syndicate",
    durationSeconds: 24,
    bpm: 128,
    categories: ["Punjabi", "Trending", "Pop", "Hip-hop"],
    moodTags: ["funny", "cute"],
    languages: ["hi", "hinglish"],
    coverGradient: ["#eab308", "#ef4444"],
    coverEmoji: "🥁",
    synthStyle: "punjabi-bhangra",
    recommended: true,
  },
  {
    id: "golden-hour-skyline",
    title: "Golden Hour Skyline",
    artist: "Silver Screen Strings",
    durationSeconds: 30,
    bpm: 88,
    categories: ["Hollywood", "English", "Romantic", "Instrumental"],
    moodTags: ["romantic", "emotional"],
    languages: ["en"],
    coverGradient: ["#f59e0b", "#be123c"],
    coverEmoji: "🎬",
    synthStyle: "hollywood-cinema",
    recommended: true,
  },
  {
    id: "neon-confetti-pop",
    title: "Neon Confetti Pop",
    artist: "Daydream Club",
    durationSeconds: 24,
    bpm: 122,
    categories: ["Pop", "English", "Hollywood", "Trending"],
    moodTags: ["cute", "funny"],
    languages: ["en", "hinglish"],
    coverGradient: ["#06b6d4", "#ec4899"],
    coverEmoji: "✨",
    synthStyle: "neon-pop",
  },
  {
    id: "moonlit-serenade",
    title: "Moonlit Serenade",
    artist: "Velvet Keys",
    durationSeconds: 28,
    bpm: 82,
    categories: ["Romantic", "English", "Instrumental"],
    moodTags: ["romantic", "emotional"],
    languages: ["en", "hinglish"],
    coverGradient: ["#8b5cf6", "#ec4899"],
    coverEmoji: "🌙",
    synthStyle: "romantic-rhodes",
  },
  {
    id: "raindrop-memories",
    title: "Raindrop Memories",
    artist: "Midnight Felt Piano",
    durationSeconds: 30,
    bpm: 76,
    categories: ["Sad", "Instrumental", "Hindi", "English"],
    moodTags: ["emotional"],
    languages: ["en", "hi", "mr", "hinglish"],
    coverGradient: ["#3b82f6", "#4f46e5"],
    coverEmoji: "🌧️",
    synthStyle: "lofi-sad",
  },
  {
    id: "cat-chaos-express",
    title: "Cat Chaos Express",
    artist: "Meme Cat Orchestra",
    durationSeconds: 22,
    bpm: 134,
    categories: ["Funny/Meme", "Trending", "English"],
    moodTags: ["funny", "cute"],
    languages: ["en", "hinglish", "hi", "mr"],
    coverGradient: ["#f43f5e", "#facc15"],
    coverEmoji: "😹",
    synthStyle: "funny-meme",
    recommended: true,
  },
  {
    id: "midnight-drift-phonk",
    title: "Midnight Drift Phonk",
    artist: "808 Cowbell Lab",
    durationSeconds: 24,
    bpm: 138,
    categories: ["Phonk", "Trending", "Hip-hop"],
    moodTags: ["funny"],
    languages: ["en", "hinglish", "hi", "mr"],
    coverGradient: ["#9333ea", "#111827"],
    coverEmoji: "🏎️",
    synthStyle: "phonk-drift",
  },
  {
    id: "velvet-lofi-boom",
    title: "Velvet Lo-Fi Boom",
    artist: "Concrete Beats",
    durationSeconds: 26,
    bpm: 92,
    categories: ["Hip-hop", "English", "Trending"],
    moodTags: ["cute", "emotional", "funny"],
    languages: ["en", "hinglish"],
    coverGradient: ["#10b981", "#0f766e"],
    coverEmoji: "🎧",
    synthStyle: "hiphop-groove",
  },
  {
    id: "starlight-musicbox",
    title: "Starlight Music Box",
    artist: "Pastel Celesta",
    durationSeconds: 26,
    bpm: 90,
    categories: ["Instrumental", "Birthday", "Romantic", "English"],
    moodTags: ["cute", "emotional", "romantic"],
    languages: ["en", "hi", "mr", "hinglish"],
    coverGradient: ["#f9a8d4", "#a78bfa"],
    coverEmoji: "🌸",
    synthStyle: "musicbox",
  },
];

export function findBuiltinTrack(id?: string): BuiltinMusicTrack {
  return (
    BUILTIN_MUSIC_TRACKS.find((t) => t.id === id) ?? BUILTIN_MUSIC_TRACKS[0]
  );
}

export function getRecommendedTracks(params: {
  mood?: "funny" | "cute" | "emotional" | "romantic" | "mixed";
  language?: "en" | "hi" | "mr" | "hinglish";
}): BuiltinMusicTrack[] {
  const activeMood =
    params.mood && params.mood !== "mixed" ? params.mood : "cute";
  const activeLang = params.language ?? "en";

  return [...BUILTIN_MUSIC_TRACKS]
    .filter((t) => !t.isSilent)
    .sort((a, b) => {
      const score = (track: BuiltinMusicTrack) =>
        (track.moodTags.includes(activeMood) ? 3 : 0) +
        (track.languages.includes(activeLang) ? 2 : 0) +
        (track.recommended ? 1 : 0);
      return score(b) - score(a);
    })
    .slice(0, 6);
}

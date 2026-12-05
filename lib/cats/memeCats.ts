import type {
  CatConfig,
  CatReactionStyle,
  CatStickerExpression,
  ExperienceMood,
  MixedMoodWeights,
} from "@/lib/schema/profile";

export interface CatStickerMeta {
  expression: CatStickerExpression;
  label: string;
  shortTag: string;
  src: string;
  alt: string;
  vibe: string;
}

export const CAT_STICKER_LIST: CatStickerMeta[] = [
  {
    expression: "happy",
    label: "Extremely Happy",
    shortTag: "Cheering",
    src: "/stickers/cats/happy.webp",
    alt: "Expressive cheering meme cat sticker with sparkly eyes and both paws up",
    vibe: "Party wins, YES clicked, candles blown",
  },
  {
    expression: "laughing",
    label: "Laughing",
    shortTag: "Wheezing",
    src: "/stickers/cats/laughing.webp",
    alt: "Hysterically laughing meme cat sticker pointing playfully with joyful tears",
    vibe: "Funny roasts, punchlines, chaotic humor",
  },
  {
    expression: "judging",
    label: "Side-Eye Judging",
    shortTag: "Suspicious",
    src: "/stickers/cats/judging.webp",
    alt: "Side-eye judging meme cat sticker squinting skeptically",
    vibe: "Skeptical teasing, calling out excuses",
  },
  {
    expression: "crying",
    label: "Dramatic Crying",
    shortTag: "Drama",
    src: "/stickers/cats/crying.webp",
    alt: "Dramatic crying meme cat sticker with giant watery eyes and streaming tears",
    vibe: "Emotional moments or melodramatic rejection",
  },
  {
    expression: "pleading",
    label: "Cute Pleading",
    shortTag: "Puppy Eyes",
    src: "/stickers/cats/pleading.webp",
    alt: "Cute pleading meme cat sticker with shimmering puppy-dog eyes",
    vibe: "Sweet begging, convincing NO clicks",
  },
  {
    expression: "shocked",
    label: "Shocked & Confused",
    shortTag: "Shook",
    src: "/stickers/cats/shocked.webp",
    alt: "Shocked meme cat sticker gasping with wide eyes and paws on cheeks",
    vibe: "Unexpected plot twists, YES balloon pop",
  },
  {
    expression: "smug",
    label: "Smug Shades",
    shortTag: "Deal With It",
    src: "/stickers/cats/smug.webp",
    alt: "Smug meme cat sticker wearing dark sunglasses with confident smirk",
    vibe: "Knew it all along, iconic confidence",
  },
  {
    expression: "angry",
    label: "Angry Grumpy",
    shortTag: "Triggered",
    src: "/stickers/cats/angry.webp",
    alt: "Angry grumpy meme cat sticker glaring with furrowed brows and clenched paws",
    vibe: "Repeated NO clicks, playful fake outrage",
  },
  {
    expression: "blushing",
    label: "Shy & Blushing",
    shortTag: "Heartstruck",
    src: "/stickers/cats/blushing.webp",
    alt: "Shy blushing meme cat sticker with rosy cheeks and floating pink hearts",
    vibe: "Romantic lines, affectionate compliments",
  },
];

export const CAT_STYLE_OPTIONS: Array<{
  value: CatReactionStyle;
  label: string;
  desc: string;
  previewExpression: CatStickerExpression;
}> = [
  {
    value: "auto",
    label: "Auto Context-Aware",
    desc: "Adapts automatically to mood, dialogue & button clicks",
    previewExpression: "happy",
  },
  {
    value: "funny",
    label: "Meme / Funny",
    desc: "Laughing, judging side-eye, shocked & smug reactions",
    previewExpression: "laughing",
  },
  {
    value: "cute",
    label: "Cute & Sweet",
    desc: "Puppy-eye pleading, cheering happy & blushing stickers",
    previewExpression: "pleading",
  },
  {
    value: "emotional",
    label: "Deep & Emotional",
    desc: "Dramatic teary-eyed, pleading & warm heartfelt smiles",
    previewExpression: "crying",
  },
  {
    value: "romantic",
    label: "Romantic / Flirty",
    desc: "Heart-blushing, pleading gazes & smooth smug vibes",
    previewExpression: "blushing",
  },
  {
    value: "judging",
    label: "Sassy / Judging",
    desc: "Heavy bombastic side-eye, smug shades & grumpy glares",
    previewExpression: "judging",
  },
  {
    value: "chaotic",
    label: "Chaotic Sticker Mode",
    desc: "Rapid shifts: shocked, angry, wheezing & smug energy",
    previewExpression: "shocked",
  },
  {
    value: "custom",
    label: "Custom Per-Stage",
    desc: "Pick the exact sticker used for each birthday moment",
    previewExpression: "smug",
  },
];

export function getCatStickerMeta(
  expression: CatStickerExpression
): CatStickerMeta {
  return (
    CAT_STICKER_LIST.find((s) => s.expression === expression) ??
    CAT_STICKER_LIST[0]
  );
}

const EXPRESSION_KEYWORDS: Array<{
  expression: CatStickerExpression;
  pattern: RegExp;
}> = [
  {
    expression: "laughing",
    pattern: /(haha|hehe|lmao|rofl|wheez|hilarious|😂|🤣|😹|💀)/i,
  },
  {
    expression: "crying",
    pattern: /(cry|tears|sob|emotional|heartbroken|proud of you|always cherish|😭|😢|😿|💔|🥹)/i,
  },
  {
    expression: "pleading",
    pattern: /(please|pretty please|beg|why not|reconsider|one click|pwease|🥺|🙏)/i,
  },
  {
    expression: "blushing",
    pattern: /(love you|crush|blush|romantic|jaanu|pyaar|favorite person|adorable|sweetheart|😘|🥰|❤️|💗|💕|💖|💘)/i,
  },
  {
    expression: "angry",
    pattern: /(audacity|excuse me|stop clicking|angry|mad|furious|don't dare|mat karo|😡|😠|😤|💢)/i,
  },
  {
    expression: "judging",
    pattern: /(really\?|seriously|sure about|side[- ]?eye|suspicious|doubt|fake|knew you'd lie|😒|🤨|🙄|👀)/i,
  },
  {
    expression: "shocked",
    pattern: /(what\?!|wait what|plot twist|omg|shook|shocked|unbelievable|no way|😱|😲|🤯)/i,
  },
  {
    expression: "smug",
    pattern: /(knew it|told you|obviously|iconic|legend|deal with it|smart choice|😎|😏)/i,
  },
];

export function inferExpressionFromDialogue(
  text?: string
): CatStickerExpression | null {
  if (!text || !text.trim()) return null;
  for (const rule of EXPRESSION_KEYWORDS) {
    if (rule.pattern.test(text)) {
      return rule.expression;
    }
  }
  return null;
}

function getDominantMood(
  mood: ExperienceMood,
  mixedMoodWeights?: MixedMoodWeights
): Exclude<ExperienceMood, "mixed"> {
  if (mood !== "mixed") return mood;
  const w = mixedMoodWeights ?? {
    funny: 40,
    cute: 30,
    emotional: 30,
    romantic: 0,
  };
  const ranked: Array<[Exclude<ExperienceMood, "mixed">, number]> = [
    ["funny", w.funny],
    ["cute", w.cute],
    ["emotional", w.emotional],
    ["romantic", w.romantic],
  ];
  ranked.sort((a, b) => b[1] - a[1]);
  return ranked[0][0];
}

export interface CatStickerContextInput {
  catConfig: CatConfig;
  mood: ExperienceMood;
  mixedMoodWeights?: MixedMoodWeights;
  stage: "opening" | "yesPop" | "catShow" | "celebration";
  noClicks?: number;
  bubbleIndex?: number;
  dialogueText?: string;
  candlesExtinguished?: boolean;
}

export function resolveContextualCatSticker(
  input: CatStickerContextInput
): CatStickerExpression {
  const {
    catConfig,
    mood,
    mixedMoodWeights,
    stage,
    noClicks = 0,
    bubbleIndex = 0,
    dialogueText,
    candlesExtinguished = false,
  } = input;

  const style: CatReactionStyle = catConfig.reactionStyle ?? "auto";
  const overrides = catConfig.stageOverrides;

  // Custom per-stage overrides
  if (style === "custom" && overrides) {
    if (stage === "opening") {
      if (noClicks > 0 && overrides.noEscalation) return overrides.noEscalation;
      if (overrides.opening) return overrides.opening;
    }
    if ((stage === "yesPop" || stage === "catShow") && overrides.surprise) {
      return overrides.surprise;
    }
    if (stage === "celebration" && overrides.celebration) {
      return overrides.celebration;
    }
  }

  // Opening escalation when pressing NO
  if (stage === "opening" && noClicks > 0) {
    if (style === "judging") {
      return noClicks >= 3 ? "angry" : noClicks === 2 ? "smug" : "judging";
    }
    if (style === "chaotic") {
      const cycle: CatStickerExpression[] = ["shocked", "angry", "crying", "judging", "laughing"];
      return cycle[(noClicks - 1) % cycle.length];
    }
    if (style === "romantic") {
      return noClicks >= 3 ? "crying" : "pleading";
    }
    const inferred = inferExpressionFromDialogue(dialogueText);
    if (inferred) return inferred;
    if (noClicks === 1) return "judging";
    if (noClicks === 2) return "pleading";
    if (noClicks === 3) return "crying";
    return "angry";
  }

  // YES pop surprise beat
  if (stage === "yesPop") {
    if (style === "romantic" || mood === "romantic") return "blushing";
    if (style === "funny" || style === "chaotic") return "shocked";
    if (style === "judging") return "smug";
    return "shocked";
  }

  // Cake Celebration stage
  if (stage === "celebration") {
    if (candlesExtinguished) {
      if (style === "emotional") return "crying";
      if (style === "romantic") return "blushing";
      if (style === "funny" || style === "chaotic") return "laughing";
      if (style === "judging") return "smug";
      return "happy";
    }
    if (style === "emotional") return "pleading";
    if (style === "romantic") return "blushing";
    if (style === "judging") return "smug";
    return "happy";
  }

  // Context-aware dialogue detection (Cat Reveal bubbles or custom opening text)
  const effectiveStyle =
    style === "auto" ? getDominantMood(mood, mixedMoodWeights) : style;

  const dialogueMatch = inferExpressionFromDialogue(dialogueText);
  if (style === "auto" && dialogueMatch) {
    return dialogueMatch;
  }

  if (stage === "catShow") {
    const pools: Record<
      "funny" | "cute" | "emotional" | "romantic" | "judging" | "chaotic" | "custom",
      CatStickerExpression[]
    > = {
      funny: ["laughing", "smug", "shocked", "judging"],
      cute: ["happy", "pleading", "blushing", "happy"],
      emotional: ["crying", "pleading", "happy", "blushing"],
      romantic: ["blushing", "pleading", "happy", "smug"],
      judging: ["judging", "smug", "laughing", "angry"],
      chaotic: ["shocked", "laughing", "angry", "smug"],
      custom: ["happy", "laughing", "blushing", "smug"],
    };
    const pool = pools[effectiveStyle];
    if (dialogueMatch && bubbleIndex % 2 === 1) {
      return dialogueMatch;
    }
    return pool[bubbleIndex % pool.length];
  }

  // Initial opening state (noClicks === 0)
  if (effectiveStyle === "funny") return "smug";
  if (effectiveStyle === "romantic") return "blushing";
  if (effectiveStyle === "emotional") return "pleading";
  if (effectiveStyle === "judging") return "judging";
  if (effectiveStyle === "chaotic") return "shocked";
  return "pleading";
}

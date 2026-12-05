import { z } from "zod";
import type {
  AgePlacement,
  AgeStyle,
  ExperienceContent,
  ExperienceLanguage,
  ExperienceMood,
  MixedMoodWeights,
  PublicProfile,
  RecipientType,
  RelationshipPreset,
} from "@/lib/schema/profile";

export type GeneratableSection =
  | "opening"
  | "yesNo"
  | "catDialogues"
  | "moodMessages"
  | "memories"
  | "cakeReveal"
  | "age"
  | "wishes";

export const GeneratedExperienceBundleSchema = z.object({
  openingHeadline: z.string().trim().min(2).max(180),
  openingQuestion: z.string().trim().min(2).max(180),
  yesButtonLabel: z.string().trim().min(1).max(48),
  noButtonLabel: z.string().trim().min(1).max(48),
  yesReactionMessage: z.string().trim().min(2).max(200),
  noClickMessages: z.array(z.string().trim().min(1).max(160)).min(3).max(6),
  catDialogues: z.array(z.string().trim().min(1).max(180)).min(1).max(5),
  moodMessages: z
    .object({
      funny: z.string().trim().max(220).optional(),
      cute: z.string().trim().max(220).optional(),
      emotional: z.string().trim().max(220).optional(),
      romantic: z.string().trim().max(220).optional(),
    })
    .default({}),
  transitionMessage: z.string().trim().min(2).max(160),
  memoriesHeading: z.string().trim().min(1).max(120),
  memoriesSubtitle: z.string().trim().max(180).default(""),
  memoryCaptions: z.array(z.string().trim().max(120)).max(8).optional(),
  cakeRevealTitle: z.string().trim().min(2).max(140),
  cakeRevealMessage: z.string().trim().min(2).max(240),
  ageMessage: z.string().trim().max(180).optional(),
  birthdayWishes: z.string().trim().min(4).max(4000),
});

export type GeneratedExperienceBundle = z.infer<
  typeof GeneratedExperienceBundleSchema
>;

export interface LocaleUiStrings {
  badgeFor: string;
  skipToCake: string;
  soundOn: string;
  soundOff: string;
  openCakeNow: string;
  lockedEyebrow: string;
  lockedHeadingSuffix: string;
  lockedSubtext: string;
  passcodeEyebrow: string;
  passcodePlaceholder: string;
  passcodeButton: string;
  passcodeChecking: string;
  passcodeError: string;
  celebrationTopLabel: string;
  musicOn: string;
  makeAWish: string;
  wishGranted: string;
  happyBirthdayPrefix: string;
  tapCandlesHint: (remaining: number) => string;
  candlesOutMessage: string;
  blowAllButton: string;
  useMicButton: string;
  micUnavailable: string;
  micListening: string;
  micDeclined: string;
  noteEyebrow: string;
  memoriesEyebrow: string;
  reactionPrompt: string;
  reactionPlaceholder: string;
  reactionSend: string;
  reactionSending: string;
  reactionSavedTitle: string;
  reactionSavedSubPrefix: string;
  replayButton: string;
}

const LOCALE_UI: Record<ExperienceLanguage, LocaleUiStrings> = {
  en: {
    badgeFor: "FOR",
    skipToCake: "Skip to Cake",
    soundOn: "Sound On",
    soundOff: "Sound Off",
    openCakeNow: "Open my cake 🎂 →",
    lockedEyebrow: "WAIT FOR IT 🌸",
    lockedHeadingSuffix: "'s surprise opens soon!",
    lockedSubtext: "Come back when the countdown hits zero.",
    passcodeEyebrow: "QUICK CHECK 🐾",
    passcodePlaceholder: "Type your answer...",
    passcodeButton: "Open My Surprise 💗",
    passcodeChecking: "Checking...",
    passcodeError: "Hmm, that wasn't quite it. Try again!",
    celebrationTopLabel: "BIRTHDAY PROTOCOL // ACTIVE",
    musicOn: "Music On",
    makeAWish: "MAKE A WISH",
    wishGranted: "WISH GRANTED",
    happyBirthdayPrefix: "Happy Birthday,",
    tapCandlesHint: (n) => `Tap each flame to blow out your candles (${n} left)`,
    candlesOutMessage: "All candles blown out — here's to your best year yet.",
    blowAllButton: "Blow Out Candles",
    useMicButton: "Use Mic to Blow",
    micUnavailable: "Microphone unavailable here — tap the candles!",
    micListening: "Listening... blow gently toward your mic!",
    micDeclined: "Mic permission declined — tap any candle flame instead!",
    noteEyebrow: "A NOTE FOR YOU",
    memoriesEyebrow: "LITTLE MEMORIES",
    reactionPrompt: "Send a quick reaction back",
    reactionPlaceholder: "Write a quick reply (optional)...",
    reactionSend: "Send",
    reactionSending: "Sending...",
    reactionSavedTitle: "Reaction saved!",
    reactionSavedSubPrefix: "Sent back to",
    replayButton: "Replay Surprise",
  },
  hi: {
    badgeFor: "खास आपके लिए ·",
    skipToCake: "सीधे केक पर जाएं",
    soundOn: "आवाज़ चालू",
    soundOff: "आवाज़ बंद",
    openCakeNow: "केक खोलें 🎂 →",
    lockedEyebrow: "थोड़ा इंतज़ार 🌸",
    lockedHeadingSuffix: " का सरप्राइज़ जल्द खुलेगा!",
    lockedSubtext: "काउंटडाउन पूरा होने पर वापस आएं।",
    passcodeEyebrow: "छोटा सा सवाल 🐾",
    passcodePlaceholder: "यहाँ जवाब लिखें...",
    passcodeButton: "सरप्राइज़ खोलें 💗",
    passcodeChecking: "जाँच हो रही है...",
    passcodeError: "अरे, यह सही नहीं था। फिर से कोशिश करें!",
    celebrationTopLabel: "BIRTHDAY SPECIAL // शुभकामनाएँ",
    musicOn: "संगीत चालू",
    makeAWish: "एक विश मांगें ✨",
    wishGranted: "विश पूरी हो ✨",
    happyBirthdayPrefix: "जन्मदिन मुबारक हो,",
    tapCandlesHint: (n) => `मोमबत्ती बुझाने के लिए लौ पर टैप करें (${n} बाकी)`,
    candlesOutMessage: "सारी मोमबत्तियाँ बुझ गईं — आपका आने वाला साल बेहद खुशहाल हो!",
    blowAllButton: "सभी मोमबत्तियाँ बुझाएँ",
    useMicButton: "फूँक मारकर बुझाएँ (माइक)",
    micUnavailable: "माइक उपलब्ध नहीं है — मोमबत्तियों पर टैप करें!",
    micListening: "माइक सुन रहा है... हल्के से फूँक मारें!",
    micDeclined: "माइक की अनुमति नहीं मिली — लौ पर टैप करें!",
    noteEyebrow: "दिल से आपके लिए",
    memoriesEyebrow: "प्यारी यादें",
    reactionPrompt: "अपना प्यारा सा रिएक्शन भेजें",
    reactionPlaceholder: "कुछ प्यारा लिखें (वैकल्पिक)...",
    reactionSend: "भेजें",
    reactionSending: "भेज रहे हैं...",
    reactionSavedTitle: "आपका रिएक्शन पहुँच गया!",
    reactionSavedSubPrefix: "संदेश भेजा गया:",
    replayButton: "फिर से देखें",
  },
  mr: {
    badgeFor: "फक्त तुझ्यासाठी ·",
    skipToCake: "थेट केककडे जा",
    soundOn: "आवाज सुरू",
    soundOff: "आवाज बंद",
    openCakeNow: "केक उघड 🎂 →",
    lockedEyebrow: "थोडं थांब ना 🌸",
    lockedHeadingSuffix: " चं सरप्राईज लवकरच उघडेल!",
    lockedSubtext: "काउंटडाऊन शून्य झाल्यावर पुन्हा उघडून बघ.",
    passcodeEyebrow: "एक छोटा प्रश्न 🐾",
    passcodePlaceholder: "इथे उत्तर लिही...",
    passcodeButton: "सरप्राईज उघड 💗",
    passcodeChecking: "तपासत आहे...",
    passcodeError: "अरे, उत्तर बरोबर नाहीये. पुन्हा प्रयत्न कर!",
    celebrationTopLabel: "BIRTHDAY SPECIAL // वाढदिवस",
    musicOn: "संगीत सुरू",
    makeAWish: "छानशी विश माग ✨",
    wishGranted: "विश पूर्ण होवो ✨",
    happyBirthdayPrefix: "वाढदिवसाच्या हार्दिक शुभेच्छा,",
    tapCandlesHint: (n) => `मेणबत्ती विझवण्यासाठी ज्योतीवर टॅप कर (${n} बाकी)`,
    candlesOutMessage: "सगळ्या मेणबत्त्या विझल्या — हे वर्ष खूप आनंदात जावो!",
    blowAllButton: "सगळ्या मेणबत्त्या विझव",
    useMicButton: "फुंकर मारून विझव (माइक)",
    micUnavailable: "माइक उपलब्ध नाही — मेणबत्त्यांवर टॅप कर!",
    micListening: "ऐकत आहे... माइककडे हलकी फुंकर मार!",
    micDeclined: "माइक परवानगी नाही — थेट ज्योतीवर टॅप कर!",
    noteEyebrow: "तुझ्यासाठी खास निरोप",
    memoriesEyebrow: "गोड आठवणी",
    reactionPrompt: "तुझी प्रतिक्रिया पाठव",
    reactionPlaceholder: "काहीतरी छान लिही (ऐच्छिक)...",
    reactionSend: "पाठव",
    reactionSending: "पाठवत आहे...",
    reactionSavedTitle: "प्रतिक्रिया पोहोचली!",
    reactionSavedSubPrefix: "यांच्यापर्यंत पोहोचली:",
    replayButton: "पुन्हा बघ",
  },
  hinglish: {
    badgeFor: "FOR",
    skipToCake: "Seedha Cake Pe Jao",
    soundOn: "Sound On",
    soundOff: "Sound Off",
    openCakeNow: "Cake kholo jaldi 🎂 →",
    lockedEyebrow: "THODA SABAR KARO 🌸",
    lockedHeadingSuffix: " ka surprise bas khulne hi wala hai!",
    lockedSubtext: "Countdown zero hone ka wait karo.",
    passcodeEyebrow: "EK CHHOTA CHECK 🐾",
    passcodePlaceholder: "Yahan answer likho...",
    passcodeButton: "Surprise Kholo 💗",
    passcodeChecking: "Check ho raha hai...",
    passcodeError: "Arre yeh galat tha, ek baar aur try karo!",
    celebrationTopLabel: "BIRTHDAY SPECIAL // CELEBRATION",
    musicOn: "Music On",
    makeAWish: "EK WISH MAANGO ✨",
    wishGranted: "WISH POORI HO ✨",
    happyBirthdayPrefix: "Happy Birthday,",
    tapCandlesHint: (n) => `Candles bujhane ke liye flame pe tap karo (${n} bachi hain)`,
    candlesOutMessage: "Saari candles bujh gayi — yeh saal tumhare liye best ho!",
    blowAllButton: "Saari Candles Bujhao",
    useMicButton: "Mic Pe Phoonk Maaro",
    micUnavailable: "Mic yahan nahi chal raha — candles pe tap karo!",
    micListening: "Sun raha hoon... halki phoonk maaro mic pe!",
    micDeclined: "Mic allow nahi hua — candle flame pe tap kar do!",
    noteEyebrow: "DIL SE EK NOTE",
    memoriesEyebrow: "PYAARI YAADEIN",
    reactionPrompt: "Apna reaction zaroor bhejo",
    reactionPlaceholder: "Kuch cute ya funny likho (optional)...",
    reactionSend: "Bhejo",
    reactionSending: "Bhej rahe hain...",
    reactionSavedTitle: "Reaction send ho gaya!",
    reactionSavedSubPrefix: "Bheja gaya:",
    replayButton: "Phir Se Dekho",
  },
};

export function getLocaleUiStrings(language?: ExperienceLanguage): LocaleUiStrings {
  return LOCALE_UI[language ?? "en"] ?? LOCALE_UI.en;
}

const LANGUAGE_DEFAULTS: Record<
  ExperienceLanguage,
  Record<ExperienceMood, GeneratedExperienceBundle[]>
> = {
  en: {
    cute: [
      {
        openingHeadline: "Heyyy {name}! Someone made something special for you...",
        openingQuestion: "Do you wanna see what's inside? 👀",
        yesButtonLabel: "YES 💗",
        noButtonLabel: "NO 🙃",
        yesReactionMessage: "Yaaay! Flowers are blooming just for you! 🌸✨",
        noClickMessages: [
          "Really? Why not? 🥺",
          "Are you sureeee? 😭",
          "Pleaseee? I made this for you! 🥹",
          "You're breaking my little heart! 💔",
          "Okay, now you're just being mean! 😾",
        ],
        catDialogues: [
          "Hehe! I knew you'd say yes! 🐱",
          "Okayyy, now you're in for the cutest surprise!",
          "Made with extra love just for you, {name}! 💗",
        ],
        moodMessages: {
          cute: "Sending you the softest birthday magic and giant hugs today 🌷",
        },
        transitionMessage: "Bringing out your birthday cake... 🎂",
        memoriesHeading: "Moments Worth Keeping",
        memoriesSubtitle: "Little snapshots I never want to forget",
        cakeRevealTitle: "Happy Birthday, {name}!",
        cakeRevealMessage: "Make a wish and blow out the candles ✨",
        birthdayWishes:
          "Happy Birthday, {name}!\n\nYou bring so much warmth, laughter, and sunshine into every room you walk into. May this year wrap you in everything joyful, kind, and unforgettable.",
      },
      {
        openingHeadline: "Psst, {name}... a tiny surprise just arrived for you! 🌷",
        openingQuestion: "Ready to peek inside your birthday gift? 👀",
        yesButtonLabel: "YES 💗",
        noButtonLabel: "NO 🙃",
        yesReactionMessage: "Best decision ever! Watch it bloom! 🌸💫",
        noClickMessages: [
          "Wait—seriously?! Why not? 🥺",
          "Even this tiny kitten is begging now 😭",
          "I promise it's super sweet inside! 🥹",
          "Ouch, right in the feelings! 💔",
          "Okay nope, you HAVE to click YES now! 😾",
        ],
        catDialogues: [
          "Meowww! Finally!! I wrapped this all morning 🐱",
          "Petals, sparkles, and zero boring greetings ahead!",
          "Happy birthday to one of my favorite humans 💗",
        ],
        moodMessages: {
          cute: "Every petal here is cheering for your happiest year yet ✨",
        },
        transitionMessage: "Setting up your sweet candle wish... 🎂",
        memoriesHeading: "Sweetest Snapshots",
        memoriesSubtitle: "Moments that always make me smile",
        cakeRevealTitle: "Make a bright wish, {name}!",
        cakeRevealMessage: "Tap your candles whenever you're ready 🌸",
        birthdayWishes:
          "Happy Birthday, {name}!\n\nThank you for being genuinely wonderful, kind, and always brightening my days. Wishing you endless reasons to smile this year!",
      },
    ],
    funny: [
      {
        openingHeadline: "Heyyy {name}! Someone cooked up a surprise for you...",
        openingQuestion: "Do you wanna see what's inside (no refunds)? 👀",
        yesButtonLabel: "YES 😂💗",
        noButtonLabel: "NO 🙃",
        yesReactionMessage: "HAHAHA let's gooo! Deploying tactical cat & confetti! 🎉",
        noClickMessages: [
          "Really? Why not? 🥺",
          "Are you sureeee? 😭",
          "Pleaseee? I wasted actual brain cells making this! 🥹",
          "Bro my cat is crying in HD right now 💔",
          "Okay, now you're officially banned from cake. Click YES! 😾",
        ],
        catDialogues: [
          "Hehe! Knew you couldn't resist clicking YES 🐱",
          "You survived another orbit around the sun, legend!",
          "Okayyy, brace yourself for maximum birthday energy 🎂✨",
        ],
        moodMessages: {
          funny: "Officially one year older, still refusing to act responsible 💅",
        },
        transitionMessage: "Rolling in the cake (no calories today)...",
        memoriesHeading: "Certified Iconic Moments",
        memoriesSubtitle: "Evidence of good times we refuse to crop out",
        cakeRevealTitle: "Happy Birthday, {name}!",
        cakeRevealMessage: "Make a wish before the frosting melts ✨",
        birthdayWishes:
          "Happy Birthday, {name}!\n\nHonestly, life would be way too quiet and boring without your chaos and iconic humor. Thanks for every single laugh—here's to another legendary year!",
      },
      {
        openingHeadline: "ALERT {name}: A suspiciously wholesome birthday gift appeared!",
        openingQuestion: "Will you accept this totally chaotic surprise? 👀",
        yesButtonLabel: "YES, SHOW ME 💗",
        noButtonLabel: "NO 🙃",
        yesReactionMessage: "Approved! Summoning meme cat & dramatic petals! 🌸🐱",
        noClickMessages: [
          "Excuse me?! Try clicking the pink button 🥺",
          "Do not test this cat's patience 😭",
          "Pleaseee? It literally took hours to wrap! 🥹",
          "You are hurting my digital feelings 💔",
          "Tiny button privilege REVOKED. Press YES! 😾",
        ],
        catDialogues: [
          "Good choice, human. Very high IQ behavior 🐱",
          "Congratulations on leveling up without reading the patch notes!",
          "Your cake is waiting—don't drop it! 💗",
        ],
        moodMessages: {
          funny: "May your cake be sweet and your group chats stay unhinged 🍰",
        },
        transitionMessage: "Lighting the candles responsibly...",
        memoriesHeading: "Hall of Fame Memories",
        memoriesSubtitle: "Zero regrets, peak comedy",
        cakeRevealTitle: "Level Up, {name}!",
        cakeRevealMessage: "Blow out the candles & read your note 🎂",
        birthdayWishes:
          "Happy Birthday, {name}!\n\nJokes aside, having you around makes every single week funnier and better. Wishing you giant wins, great food, and zero Mondays.",
      },
    ],
    emotional: [
      {
        openingHeadline: "Hey {name}... someone poured their heart into something for you.",
        openingQuestion: "Would you open this little birthday note? 💗",
        yesButtonLabel: "YES 💗",
        noButtonLabel: "Not yet 🙃",
        yesReactionMessage: "I'm so glad you're here. Take a quiet moment for yourself ✨",
        noClickMessages: [
          "Really? Why not? 🥺",
          "Take your time, I'm right here waiting 🥹",
          "Pleaseee? There are real words inside for you 💛",
          "Every moment with you means a lot—just one click! 💔",
          "Even this cat wants you to see how cherished you are 😿",
        ],
        catDialogues: [
          "Welcome in, {name} 🐱💗",
          "Today is all about celebrating how deeply appreciated you are.",
          "Take a breath—something heartfelt is waiting ahead ✨",
        ],
        moodMessages: {
          emotional: "Grateful beyond words for everything you bring into my life 💛",
        },
        transitionMessage: "Opening your birthday candle wish...",
        memoriesHeading: "Memories Close to Heart",
        memoriesSubtitle: "Moments I hold onto with gratitude",
        cakeRevealTitle: "Happy Birthday, {name}",
        cakeRevealMessage: "Close your eyes, make a heartfelt wish, and tap the flames ✨",
        birthdayWishes:
          "Happy Birthday, {name}.\n\nPeople like you are rare—someone whose presence brings steady warmth, honesty, and comfort. Thank you for being in my corner and for every shared memory. I hope this year holds peace, love, and everything you deserve.",
      },
    ],
    romantic: [
      {
        openingHeadline: "Heyyy {name}... I made something special just for my favorite person.",
        openingQuestion: "Do you wanna open what's inside my heart? 💗",
        yesButtonLabel: "YES MY LOVE 💗",
        noButtonLabel: "NO 🙃",
        yesReactionMessage: "My favorite smile just showed up—watch everything bloom for you 🌹✨",
        noClickMessages: [
          "Really? Why not? 🥺",
          "Not even for me? 😭💗",
          "Pleaseee? I put all my love into this for you! 🥹",
          "You're breaking my little heart right now 💔",
          "Okay, you know you belong on the YES side! 😾💗",
        ],
        catDialogues: [
          "Hehe! I knew you'd say yes, cutie 🐱💗",
          "Every flower here is blooming for you today ✨",
          "You deserve the softest, happiest birthday ever 🌹",
        ],
        moodMessages: {
          romantic: "Still my favorite notification, my favorite smile, and my favorite person 💗",
        },
        transitionMessage: "Bringing your birthday cake & wish...",
        memoriesHeading: "Our Little Moments",
        memoriesSubtitle: "Frames of us that I treasure every day",
        cakeRevealTitle: "Happy Birthday, Beautiful ✨",
        cakeRevealMessage: "Make a wish with me—blow out your candles 💗",
        birthdayWishes:
          "Happy Birthday, {name} 💗\n\nThank you for making ordinary days feel magical just by being you. Every laugh, late talk, and quiet moment with you is my favorite part of life. Here's to another year of loving you and celebrating everything you are.",
      },
    ],
    mixed: [
      {
        openingHeadline: "Heyyy {name}! Someone put together a special little surprise for you...",
        openingQuestion: "Do you wanna see what's inside? 👀",
        yesButtonLabel: "YES 💗",
        noButtonLabel: "NO 🙃",
        yesReactionMessage: "Hehe yay! Let the flowers, chaos, and sweet vibes begin! 🌸✨",
        noClickMessages: [
          "Really? Why not? 🥺",
          "Are you sureeee? 😭",
          "Pleaseee? It's equal parts sweet and funny! 🥹",
          "You're breaking my little heart! 💔",
          "Okay, now you're just teasing! Press YES 😾",
        ],
        catDialogues: [
          "Hehe! I knew you'd say yes! 🐱",
          "A little bit of laughs, a lot of love, and pure birthday joy ahead!",
          "Go make your birthday wish, {name}! 💗",
        ],
        moodMessages: {
          funny: "First a quick laugh—thanks for surviving another year with me 😂",
          cute: "Sending pocketfuls of flowers and happy kitty vibes 🌸",
          emotional: "Truly so thankful to have you in my life 💛",
        },
        transitionMessage: "Your birthday cake is ready... 🎂",
        memoriesHeading: "Moments Worth Keeping",
        memoriesSubtitle: "Laughs, love, and favorite snapshots",
        cakeRevealTitle: "Happy Birthday, {name}!",
        cakeRevealMessage: "Make a wish and blow out the candles ✨",
        birthdayWishes:
          "Happy Birthday, {name}!\n\nBetween all the jokes, crazy memories, and quiet talks, you honestly mean the world to me. Wishing you a year overflowing with laughter, warmth, and wins.",
      },
    ],
  },
  hi: {
    cute: [
      {
        openingHeadline: "अरे {name}! किसी ने आपके लिए कुछ बहुत प्यारा बनाया है...",
        openingQuestion: "देखना चाहोगे अंदर क्या है? 👀",
        yesButtonLabel: "हाँ बिल्कुल 💗",
        noButtonLabel: "नहीं 🙃",
        yesReactionMessage: "ये बात! आपके लिए फूल खिल रहे हैं 🌸✨",
        noClickMessages: [
          "अरे सच में? क्यों नहीं? 🥺",
          "पक्का ना? फिर सोच लो 😭",
          "प्लीज़ ना? इतनी मेहनत से बनाया है! 🥹",
          "मेरा छोटा सा दिल तोड़ रहे हो आप 💔",
          "बस अब बहुत हुआ, हाँ दबाओ जल्दी! 😾",
        ],
        catDialogues: [
          "हीही! मुझे पता था आप हाँ ही कहोगे 🐱",
          "चलो अब एक प्यारा सा सरप्राइज़ आपका इंतज़ार कर रहा है!",
          "ढेर सारे प्यार के साथ खास आपके लिए 💗",
        ],
        moodMessages: {
          cute: "आज का दिन आपके चेहरे की मुस्कान की तरह प्यारा हो 🌸",
        },
        transitionMessage: "आपका केक आ रहा है... 🎂",
        memoriesHeading: "प्यारी यादें",
        memoriesSubtitle: "कुछ अनमोल पल जो हमेशा दिल के करीब हैं",
        cakeRevealTitle: "जन्मदिन मुबारक हो, {name}!",
        cakeRevealMessage: "दिल से विश मांगो और मोमबत्तियाँ बुझाओ ✨",
        birthdayWishes:
          "जन्मदिन की ढेर सारी शुभकामनाएँ, {name}!\n\nआपकी मुस्कान और अच्छाई हर दिन को खास बना देती है। भगवान करे आपका आने वाला साल खुशियों, सुकून और नई सफलताओं से भरा हो!",
      },
    ],
    funny: [
      {
        openingHeadline: "सुनो {name}! किसी ने तुम्हारे लिए एक दमदार सरप्राइज़ छुपाया है...",
        openingQuestion: "हिम्मत है अंदर देखने की? 👀",
        yesButtonLabel: "हाँ दिखाओ 😂💗",
        noButtonLabel: "नहीं 🙃",
        yesReactionMessage: "शाबाश! अब देखो इस बिल्ली का कमाल 🎉🐱",
        noClickMessages: [
          "अरे क्यों नहीं भाई? 🥺",
          "इतना भाव क्यों खा रहे हो? 😭",
          "प्लीज़ क्लिक कर दो यार, तीन घंटे लगे हैं! 🥹",
          "इस बिल्ली का रोना निकल जाएगा अब 💔",
          "अब ज़्यादा मस्ती नहीं—चुपचाप हाँ दबाओ! 😾",
        ],
        catDialogues: [
          "हीही! आखिर मान ही गए ना 🐱",
          "एक साल और बड़े हो गए, पर हरकतें वही हैं ना?",
          "चलो अब बिना शर्माए अपना केक काटो! 🎂",
        ],
        moodMessages: {
          funny: "उम्र बढ़ रही है, पर ड्रामा अभी भी 100% फ्री है 😂",
        },
        transitionMessage: "केक की एंट्री हो रही है... 🎂",
        memoriesHeading: "यादगार मस्ती के पल",
        memoriesSubtitle: "सबूत कि हम साथ में कितने कमाल हैं",
        cakeRevealTitle: "हैप्पी बर्थडे, {name}!",
        cakeRevealMessage: "जल्दी विश मांगो, वरना केक बिल्ली खा जाएगी ✨",
        birthdayWishes:
          "जन्मदिन मुबारक हो, {name}!\n\nतुम्हारे बिना हर महफ़िल अधूरी और बोरिंग लगती है। ऐसे ही हँसते रहो, मस्त रहो, और पार्टी देना बिल्कुल मत भूलना!",
      },
    ],
    emotional: [
      {
        openingHeadline: "{name}... किसी ने दिल से आपके लिए एक खास तोहफ़ा सजाया है।",
        openingQuestion: "क्या आप इसे देखना चाहेंगे? 💗",
        yesButtonLabel: "हाँ 💗",
        noButtonLabel: "अभी नहीं 🙃",
        yesReactionMessage: "बहुत खुशी हुई... यह पल सिर्फ़ आपके लिए है ✨",
        noClickMessages: [
          "सच में? एक बार देख तो लो 🥺",
          "मैं यहीं इंतज़ार कर रहा हूँ 🥹",
          "प्लीज़? इसमें आपके लिए सच्चे जज़्बात हैं 💛",
          "आपकी मौजूदगी बहुत मायने रखती है 💔",
          "अब मान भी जाओ और हाँ पर क्लिक करो 😿",
        ],
        catDialogues: [
          "स्वागत है, {name} 🐱💛",
          "आज का दिन बताता है कि आप कितने खास हो।",
          "आगे एक दिल छू लेने वाला संदेश आपका इंतज़ार कर रहा है ✨",
        ],
        moodMessages: {
          emotional: "ज़िंदगी में आपके होने का शुक्रिया शब्दो में बयाँ नहीं हो सकता 💛",
        },
        transitionMessage: "आपके लिए केक और शुभकामनाएँ खुल रही हैं...",
        memoriesHeading: "दिल के करीब यादें",
        memoriesSubtitle: "वो पल जो हमेशा मुस्कान दे जाते हैं",
        cakeRevealTitle: "जन्मदिन मुबारक हो, {name}",
        cakeRevealMessage: "आँखें बंद करके विश मांगो और मोमबत्तियाँ बुझाओ ✨",
        birthdayWishes:
          "जन्मदिन मुबारक हो, {name}।\n\nआप जैसे लोग ज़िंदगी को बहुत खूबसूरत बना देते हैं। हर सुख-दुख में साथ रहने और हर पल को खास बनाने के लिए दिल से शुक्रिया। यह साल आपके लिए सुकून और खुशियाँ लेकर आए।",
      },
    ],
    romantic: [
      {
        openingHeadline: "सुनो {name}... मैंने अपने सबसे खास इंसान के लिए कुछ बनाया है।",
        openingQuestion: "देखोगे मेरे दिल की बात? 💗",
        yesButtonLabel: "हाँ बिल्कुल 💗",
        noButtonLabel: "नहीं 🙃",
        yesReactionMessage: "तुम्हारी मुस्कान ही मेरी सबसे बड़ी खुशी है 🌹✨",
        noClickMessages: [
          "अरे क्यों नहीं जान? 🥺",
          "मेरे लिए भी नहीं? 😭💗",
          "प्लीज़ ना? बहुत प्यार से बनाया है 🥹",
          "मेरा दिल टूट रहा है ऐसे 💔",
          "तुम भी जानते हो तुम्हें हाँ ही दबाना है! 😾💗",
        ],
        catDialogues: [
          "हीही! मुझे पता था तुम मना नहीं कर पाओगे 🐱💗",
          "आज हर फूल बस तुम्हारे लिए खिला है 🌹",
          "दुनिया की सारी खुशियाँ तुम्हारे नाम ✨",
        ],
        moodMessages: {
          romantic: "मेरी हर दुआ और हर मुस्कान की वजह तुम हो 💗",
        },
        transitionMessage: "तुम्हारे लिए खास केक ला रहे हैं...",
        memoriesHeading: "हमारी प्यारी यादें",
        memoriesSubtitle: "हर तस्वीर में एक खूबसूरत एहसास",
        cakeRevealTitle: "हैप्पी बर्थडे मेरी जान ✨",
        cakeRevealMessage: "प्यारी सी विश मांगो और मोमबत्तियाँ बुझाओ 💗",
        birthdayWishes:
          "जन्मदिन मुबारक हो, {name} 💗\n\nतुम्हारे साथ बिताया हर पल मेरी ज़िंदगी का सबसे खूबसूरत हिस्सा है। मेरी दुआ है कि तुम्हारी मुस्कान हमेशा यूं ही चमकती रहे और हम ऐसे ही हर जन्मदिन साथ मनाते रहें।",
      },
    ],
    mixed: [
      {
        openingHeadline: "अरे {name}! किसी ने तुम्हारे लिए प्यार और मस्ती भरा सरप्राइज़ बनाया है...",
        openingQuestion: "चलो देखें अंदर क्या है? 👀",
        yesButtonLabel: "हाँ चलो 💗",
        noButtonLabel: "नहीं 🙃",
        yesReactionMessage: "ये हुई ना बात! फूल, मस्ती और ढेर सारा प्यार शुरू 🌸🎉",
        noClickMessages: [
          "अरे क्यों नहीं? 🥺",
          "पक्का ना? दोबारा सोच लो 😭",
          "प्लीज़? इसमें हँसी भी है और प्यार भी 🥹",
          "दिल मत तोड़ो यार 💔",
          "अब ज़िद छोड़ो और हाँ दबाओ! 😾",
        ],
        catDialogues: [
          "हीही! सही बटन दबाया 🐱",
          "थोड़ी मस्ती, थोड़ी यादें और ढेर सारी बर्थडे विशेज़!",
          "चलो अब अपना केक काटो, {name}! 💗",
        ],
        moodMessages: {
          funny: "थोड़ी हँसी से शुरुआत—आज पार्टी तो बनती है 😂",
          cute: "प्यारे फूल और खुशियों का तोहफ़ा सिर्फ़ तुम्हारे लिए 🌸",
          emotional: "तुम ज़िंदगी में हो, यही सबसे बड़ी बात है 💛",
        },
        transitionMessage: "केक तैयार है...",
        memoriesHeading: "अनमोल यादें",
        memoriesSubtitle: "हँसी और प्यार से भरे पल",
        cakeRevealTitle: "जन्मदिन मुबारक हो, {name}!",
        cakeRevealMessage: "विश मांगो और मोमबत्तियाँ बुझाओ ✨",
        birthdayWishes:
          "जन्मदिन मुबारक हो, {name}!\n\nहँसी-मज़ाक से लेकर दिल की बातों तक, तुम हर रूप में बहुत खास हो। आने वाला साल तुम्हारे लिए खुशियों और कामयाबी से भरा रहे!",
      },
    ],
  },
  mr: {
    cute: [
      {
        openingHeadline: "अरे {name}! कोणीतरी तुझ्यासाठी काहीतरी खूप खास बनवलंय...",
        openingQuestion: "बघायचं का आत काय आहे ते? 👀",
        yesButtonLabel: "हो नक्कीच 💗",
        noButtonLabel: "नाही 🙃",
        yesReactionMessage: "मस्तच! तुझ्यासाठी फुले उमलत आहेत 🌸✨",
        noClickMessages: [
          "खरंच? असं का बरं? 🥺",
          "नक्की का? परत विचार कर ना 😭",
          "प्लीज ना? खूप प्रेमाने बनवलंय तुझ्यासाठी! 🥹",
          "माझं छोटंसं मन दुखावलं ना 💔",
          "आता मात्र हट्ट पुरे—हो वर क्लिक कर! 😾",
        ],
        catDialogues: [
          "हीही! मला माहीतच होतं तू हो म्हणशील 🐱",
          "आता तुझ्यासाठी एक गोड सरप्राईज तयार आहे!",
          "खूप साऱ्या शुभेच्छा आणि प्रेम फक्त तुझ्यासाठी 💗",
        ],
        moodMessages: {
          cute: "आजचा दिवस तुझ्या हसण्याइतकाच सुंदर जावो 🌸",
        },
        transitionMessage: "तुझा वाढदिवसाचा केक येत आहे... 🎂",
        memoriesHeading: "गोड आठवणी",
        memoriesSubtitle: "कधीही न विसरता येणारे खास क्षण",
        cakeRevealTitle: "वाढदिवसाच्या शुभेच्छा, {name}!",
        cakeRevealMessage: "छानशी विश माग आणि मेणबत्त्या विझव ✨",
        birthdayWishes:
          "वाढदिवसाच्या मनापासून हार्दिक शुभेच्छा, {name}!\n\nतुझ्या असण्याने प्रत्येक दिवस आनंददायी होतो. येणारे वर्ष तुझ्या आयुष्यात सुख, समृद्धी आणि भरभरून आनंद घेऊन येवो!",
      },
    ],
    funny: [
      {
        openingHeadline: "ऐक ना {name}! कोणीतरी तुझ्यासाठी एक भारी सरप्राईज ठेवलंय...",
        openingQuestion: "हिंमत आहे का आत बघायची? 👀",
        yesButtonLabel: "हो दाखव 😂💗",
        noButtonLabel: "नाही 🙃",
        yesReactionMessage: "जिंकलंस! आता बघ या मांजराची कमाल 🎉🐱",
        noClickMessages: [
          "अरे असं काय करतोयस/करतेयस? 🥺",
          "एवढा भाव का खातोयस? 😭",
          "प्लीज क्लिक कर ना, तीन तास लावलेत बनवायला! 🥹",
          "आता ही मांजर रडायला लागेल बरं 💔",
          "जास्त शहाणपणा नको—सरळ हो दाब! 😾",
        ],
        catDialogues: [
          "हीही! शेवटी ऐकलंस तर 🐱",
          "आणखी एक वर्ष मोठं झालंस, पण खोड्या अजून तशाच आहेत ना?",
          "चला आता पटापट केक कापूया! 🎂",
        ],
        moodMessages: {
          funny: "वय वाढलं तरी आपली मस्ती अजिबात कमी होणार नाही 😂",
        },
        transitionMessage: "केकची ग्रँड एन्ट्री होत आहे... 🎂",
        memoriesHeading: "धमाल आठवणी",
        memoriesSubtitle: "आपल्या कल्ला आणि मजेचे खास पुरावे",
        cakeRevealTitle: "हॅपी बर्थडे, {name}!",
        cakeRevealMessage: "पटकन विश माग, नाहीतर मांजर केक खाईल ✨",
        birthdayWishes:
          "वाढदिवसाच्या खूप खूप शुभेच्छा, {name}!\n\nतुझ्याशिवाय कुठलीच मैफल रंगत नाही. असाच हसत राहा, मस्त राहा आणि पार्टी नक्की दे!",
      },
    ],
    emotional: [
      {
        openingHeadline: "{name}... कोणीतरी तुझ्यासाठी मनापासून एक खास भेट तयार केली आहे.",
        openingQuestion: "तू हे उघडून बघशील का? 💗",
        yesButtonLabel: "हो 💗",
        noButtonLabel: "आत्ता नको 🙃",
        yesReactionMessage: "खूप छान वाटलं... हा खास क्षण फक्त तुझ्यासाठी आहे ✨",
        noClickMessages: [
          "खरंच? एकदा बघून तर घे 🥺",
          "मी इथेच वाट बघत आहे 🥹",
          "प्लीज? यात मनापासूनच्या भावना आहेत 💛",
          "तू आयुष्यात असणं खूप मोलाचं आहे 💔",
          "आता मान वळवू नकोस, हो वर क्लिक कर 😿",
        ],
        catDialogues: [
          "स्वागत आहे, {name} 🐱💛",
          "तू किती खास आहेस हे सांगायला आजचा दिवस आहे.",
          "पुढे एक मनाला भिडणारा निरोप तुझी वाट पाहत आहे ✨",
        ],
        moodMessages: {
          emotional: "नेहमी सोबत राहिल्याबद्दल आणि आयुष्य सुंदर केल्याबद्दल मनापासून आभार 💛",
        },
        transitionMessage: "केक आणि शुभेच्छा उघडत आहेत...",
        memoriesHeading: "हृदयाजवळच्या आठवणी",
        memoriesSubtitle: "मनात कायम जपून ठेवलेले क्षण",
        cakeRevealTitle: "वाढदिवसाच्या शुभेच्छा, {name}",
        cakeRevealMessage: "डोळे मिटून विश माग आणि मेणबत्त्या विझव ✨",
        birthdayWishes:
          "वाढदिवसाच्या हार्दिक शुभेच्छा, {name}.\n\nतुझ्यासारखी माणसं आयुष्याला खरा अर्थ देतात. प्रत्येक सुख-दुःखात साथ दिल्याबद्दल धन्यवाद. हे वर्ष तुझ्यासाठी शांतता आणि अपार आनंद घेऊन येवो.",
      },
    ],
    romantic: [
      {
        openingHeadline: "ऐक ना {name}... माझ्या सर्वात आवडत्या व्यक्तीसाठी काहीतरी खास बनवलंय.",
        openingQuestion: "माझ्या मनातलं सरप्राईज बघशील का? 💗",
        yesButtonLabel: "हो नक्की 💗",
        noButtonLabel: "नाही 🙃",
        yesReactionMessage: "तुझ्या चेहऱ्यावरचं हसू बघून सगळं जग सुंदर वाटतं 🌹✨",
        noClickMessages: [
          "अरे असं का? 🥺",
          "माझ्यासाठी पण नाही का? 😭💗",
          "प्लीज ना? खूप प्रेमाने बनवलंय 🥹",
          "असं नको करूस, जीव तुटतो माझा 💔",
          "तुलाही माहीत आहे तुला हो च दाबायचंय! 😾💗",
        ],
        catDialogues: [
          "हीही! मला खात्री होती तू हो म्हणशील 🐱💗",
          "आजचं प्रत्येक फूल फक्त तुझ्यासाठीच उमललंय 🌹",
          "तुझा वाढदिवस खूप खास जावो ✨",
        ],
        moodMessages: {
          romantic: "माझ्या आयुष्यातील सर्वात सुंदर गोष्ट म्हणजे तू 💗",
        },
        transitionMessage: "तुझा खास केक येत आहे...",
        memoriesHeading: "आपले गोड क्षण",
        memoriesSubtitle: "प्रत्येक फोटोत एक गोड आठवण",
        cakeRevealTitle: "हॅपी बर्थडे, {name} ✨",
        cakeRevealMessage: "माझ्यासाठी एक गोड विश माग आणि मेणबत्त्या विझव 💗",
        birthdayWishes:
          "वाढदिवसाच्या खूप खूप शुभेच्छा, {name} 💗\n\nतुझ्यासोबतचा प्रत्येक क्षण माझ्यासाठी खास आहे. तुझ्या चेहऱ्यावरचं हसू असंच कायम राहावं हीच ईश्वरचरणी प्रार्थना!",
      },
    ],
    mixed: [
      {
        openingHeadline: "अरे {name}! कोणीतरी तुझ्यासाठी हसू आणि प्रेमाने भरलेलं सरप्राईज बनवलंय...",
        openingQuestion: "उघडून बघायचं का? 👀",
        yesButtonLabel: "हो चल 💗",
        noButtonLabel: "नाही 🙃",
        yesReactionMessage: "मस्तच! फुले, मस्ती आणि भरभरून शुभेच्छा सुरू 🌸🎉",
        noClickMessages: [
          "का बरं नाही? 🥺",
          "नक्कीच ना? परत एकदा विचार कर 😭",
          "प्लीज? यात धमाल पण आहे आणि प्रेम पण! 🥹",
          "मन मोडू नकोस रे 💔",
          "आता हट्ट सोड आणि हो दाब! 😾",
        ],
        catDialogues: [
          "हीही! एकदम बरोबर बटण दाबलंस 🐱",
          "थोडी मस्ती, थोड्या आठवणी आणि खूप सारं प्रेम पुढे आहे!",
          "चल आता केक काप, {name}! 💗",
        ],
        moodMessages: {
          funny: "थोडं हसून सुरुवात—आज पार्टी तर झालीच पाहिजे 😂",
          cute: "गोड फुले आणि हसरा दिवस फक्त तुझ्यासाठी 🌸",
          emotional: "तू आयुष्यात आहेस हीच सर्वात मोठी भेट आहे 💛",
        },
        transitionMessage: "वाढदिवसाचा केक तयार आहे...",
        memoriesHeading: "जपलेल्या आठवणी",
        memoriesSubtitle: "आनंद आणि प्रेमाचे खास क्षण",
        cakeRevealTitle: "वाढदिवसाच्या शुभेच्छा, {name}!",
        cakeRevealMessage: "विश माग आणि मेणबत्त्या विझव ✨",
        birthdayWishes:
          "वाढदिवसाच्या हार्दिक शुभेच्छा, {name}!\n\nमस्ती-मजाक आणि मनातल्या गप्पांपर्यंत, तू नेहमीच खास आहेस. हे वर्ष तुझ्यासाठी आनंद आणि यश घेऊन येवो!",
      },
    ],
  },
  hinglish: {
    cute: [
      {
        openingHeadline: "Heyyy {name}! Kisi ne tumhare liye kuch bada cute sa banaya hai...",
        openingQuestion: "Dekhna chahoge andar kya chhupa hai? 👀",
        yesButtonLabel: "HAAN 💗",
        noButtonLabel: "NAHI 🙃",
        yesReactionMessage: "Yayyy! Dekho phool bhi khush ho ke khil gaye 🌸✨",
        noClickMessages: [
          "Sach mein? Kyun nahi yaar? 🥺",
          "Soch lo ek baar aurrr 😭",
          "Pleaseee na? Maine bade pyaar se banaya hai! 🥹",
          "Mera chhota sa dil tod rahe ho tum 💔",
          "Bas ab bahut natak hua, YES dabao chupchap! 😾",
        ],
        catDialogues: [
          "Hehe! Mujhe pata hi tha tum YES hi bologe 🐱",
          "Chalo ab tumhare liye sabse cute surprise aa raha hai!",
          "Extra pyaar ke saath sirf tumhare liye, {name} 💗",
        ],
        moodMessages: {
          cute: "Aaj ka din bilkul tumhari smile jaisa sweet aur bright ho 🌸",
        },
        transitionMessage: "Tumhara cake ready ho raha hai... 🎂",
        memoriesHeading: "Pyaari Yaadein",
        memoriesSubtitle: "Chhoti chhoti photos jo dil ke close hain",
        cakeRevealTitle: "Happy Birthday, {name}!",
        cakeRevealMessage: "Ek mast wish maango aur candles bujhao ✨",
        birthdayWishes:
          "Happy Birthday, {name}!\n\nTumhare aane se har jagah vibe hi positive ho jaati hai. Bhagwan kare yeh saal tumhare liye dher saari khushiyan, hassi aur mast surprises leke aaye!",
      },
    ],
    funny: [
      {
        openingHeadline: "Oye {name}! Kisi ne tumhare liye ek full-on surprise plan kiya hai...",
        openingQuestion: "Himmat hai andar dekhne ki (no return policy)? 👀",
        yesButtonLabel: "HAAN DIKHAO 😂💗",
        noButtonLabel: "NAHI 🙃",
        yesReactionMessage: "Haha let's gooo! Meme cat + confetti attack on the way! 🎉🐱",
        noClickMessages: [
          "Arre kyun nahi bhai? 🥺",
          "Itna attitude kisko dikha rahe ho 😭",
          "Pleaseee yaar? Poore teen ghante lagaye hain! 🥹",
          "Billi abhi rone lagegi dekho 💔",
          "Zyada hero mat bano, YES button pe click karo! 😾",
        ],
        catDialogues: [
          "Hehe! Pata tha curiosity control nahi hogi 🐱",
          "Ek saal aur bade ho gaye, par dimaag abhi bhi 100% chaotic hai!",
          "Chalo ab cake dekho, party toh banti hai 🎂✨",
        ],
        moodMessages: {
          funny: "Birthday pe zero tension, bas cake aur double party 🎉",
        },
        transitionMessage: "Cake roll ho ke aa raha hai...",
        memoriesHeading: "Full Comedy Moments",
        memoriesSubtitle: "Proof ki saath mein hum kitna hungama karte hain",
        cakeRevealTitle: "Happy Birthday Legend, {name}!",
        cakeRevealMessage: "Wish maango jaldi warna billi cake kha jayegi ✨",
        birthdayWishes:
          "Happy Birthday, {name}!\n\nJokes apart, tumhare bina group bhi boring lagta hai aur din bhi. Aise hi haste raho, mast raho, aur aaj ka treat dena mat bhoolna!",
      },
    ],
    emotional: [
      {
        openingHeadline: "Hey {name}... kisi ne dil se tumhare liye kuch likha aur banaya hai.",
        openingQuestion: "Dekhoge kya hai ismein? 💗",
        yesButtonLabel: "HAAN 💗",
        noButtonLabel: "Abhi nahi 🙃",
        yesReactionMessage: "Dil se khushi hui... aao apna birthday note dekho ✨",
        noClickMessages: [
          "Sach mein? Ek baar dekh toh lo 🥺",
          "Koi jaldi nahi, main yahin hoon 🥹",
          "Pleaseee? Ismein sach mein dil ki baat likhi hai 💛",
          "Tum life mein ho yeh bahut special baat hai 💔",
          "Ab maan jao yaar, click YES 😿",
        ],
        catDialogues: [
          "Welcome, {name} 🐱💛",
          "Aaj ka din bas tumhe yeh yaad dilane ke liye hai ki tum kitne special ho.",
          "Ek dil se note tumhara wait kar raha hai ✨",
        ],
        moodMessages: {
          emotional: "Har mushkil aur har khushi mein saath dene ke liye thank you 💛",
        },
        transitionMessage: "Tumhari birthday wish khul rahi hai...",
        memoriesHeading: "Dil Ke Kareeb Yaadein",
        memoriesSubtitle: "Woh moments jo hamesha yaad rahenge",
        cakeRevealTitle: "Happy Birthday, {name}",
        cakeRevealMessage: "Aankhein band karke wish maango aur candles bujhao ✨",
        birthdayWishes:
          "Happy Birthday, {name}.\n\nTumhare jaise log life mein milna bahut rare hota hai. Har baar bina bole samajh lene aur hamesha saath rehne ke liye dil se thank you. Yeh saal tumhe sukoon aur bahut saara pyaar de.",
      },
    ],
    romantic: [
      {
        openingHeadline: "Heyyy {name}... maine apne sabse favourite insaan ke liye kuch banaya hai.",
        openingQuestion: "Dekhna chahoge mere dil ke andar kya hai? 💗",
        yesButtonLabel: "HAAN BILKUL 💗",
        noButtonLabel: "NAHI 🙃",
        yesReactionMessage: "Bas tumhari ek smile dekhne ke liye sab bloom ho raha hai 🌹✨",
        noClickMessages: [
          "Arre aise kyun nahi? 🥺",
          "Mere liye bhi nahi? 😭💗",
          "Pleaseee? Ismein mera saara pyaar hai 🥹",
          "Dil tod rahe ho tum mera 💔",
          "Tumhe bhi pata hai tumhe YES hi click karna hai! 😾💗",
        ],
        catDialogues: [
          "Hehe! Mujhe pata tha tum haan bologe, cutie 🐱💗",
          "Aaj har phool sirf tumhare liye khil raha hai 🌹",
          "Happy Birthday to my whole world ✨",
        ],
        moodMessages: {
          romantic: "Mere din ka best part hamesha tum hi rehte ho 💗",
        },
        transitionMessage: "Tumhara special cake aa raha hai...",
        memoriesHeading: "Humare Special Moments",
        memoriesSubtitle: "Har photo mein ek favourite yaad",
        cakeRevealTitle: "Happy Birthday, {name} ✨",
        cakeRevealMessage: "Ek pyaari si wish maango aur candles bujhao 💗",
        birthdayWishes:
          "Happy Birthday, {name} 💗\n\nTumhare saath har normal din bhi special ban jaata hai. Bas hamesha aise hi mere saath rehna, haste rehna—happy birthday to my favorite person!",
      },
    ],
    mixed: [
      {
        openingHeadline: "Heyyy {name}! Kisi ne tumhare liye masti + pyaar wala surprise banaya hai...",
        openingQuestion: "Dekhna hai andar kya hai? 👀",
        yesButtonLabel: "HAAN CHALO 💗",
        noButtonLabel: "NAHI 🙃",
        yesReactionMessage: "Doneee! Phool, masti aur dil se wishes sab aa rahe hain 🌸🎉",
        noClickMessages: [
          "Arre kyun nahi? 🥺",
          "Soch lo ek baar aur 😭",
          "Pleaseee? Thoda funny aur bahut saara cute hai andar! 🥹",
          "Heart break ho jayega mera 💔",
          "Bas ab YES dabao jaldi se! 😾",
        ],
        catDialogues: [
          "Hehe! Sahi button dabaya 🐱",
          "Thodi hassi, thodi memories aur dher saari love wali vibe!",
          "Chalo ab apna cake cut karo, {name}! 💗",
        ],
        moodMessages: {
          funny: "Shuruwat ek hassi se—aaj party toh deni padegi 😂",
          cute: "Cute phool aur happy cat sirf tumhare liye 🌸",
          emotional: "Sach bolun toh tumhara life mein hona best gift hai 💛",
        },
        transitionMessage: "Cake ready hai...",
        memoriesHeading: "Moments Worth Keeping",
        memoriesSubtitle: "Hassi, masti aur pyaari yaadein",
        cakeRevealTitle: "Happy Birthday, {name}!",
        cakeRevealMessage: "Wish maango aur candles bujhao ✨",
        birthdayWishes:
          "Happy Birthday, {name}!\n\nMemes se leke deep talks tak, tum har tarah se mere liye bahut special ho. Wishing you the happiest, warmest year ahead!",
      },
    ],
  },
};

function interpolateName(text: string, name: string): string {
  return text.replace(/\{name\}/g, name);
}

function interpolateBundle(
  bundle: GeneratedExperienceBundle,
  name: string,
  photoCount: number
): GeneratedExperienceBundle {
  return {
    ...bundle,
    openingHeadline: interpolateName(bundle.openingHeadline, name),
    openingQuestion: interpolateName(bundle.openingQuestion, name),
    yesReactionMessage: interpolateName(bundle.yesReactionMessage, name),
    noClickMessages: bundle.noClickMessages.map((m) => interpolateName(m, name)),
    catDialogues: bundle.catDialogues.map((m) => interpolateName(m, name)),
    moodMessages: {
      funny: bundle.moodMessages?.funny
        ? interpolateName(bundle.moodMessages.funny, name)
        : undefined,
      cute: bundle.moodMessages?.cute
        ? interpolateName(bundle.moodMessages.cute, name)
        : undefined,
      emotional: bundle.moodMessages?.emotional
        ? interpolateName(bundle.moodMessages.emotional, name)
        : undefined,
      romantic: bundle.moodMessages?.romantic
        ? interpolateName(bundle.moodMessages.romantic, name)
        : undefined,
    },
    transitionMessage: interpolateName(bundle.transitionMessage, name),
    memoriesHeading: interpolateName(bundle.memoriesHeading, name),
    memoriesSubtitle: interpolateName(bundle.memoriesSubtitle ?? "", name),
    memoryCaptions:
      photoCount > 0 && bundle.memoryCaptions?.length
        ? bundle.memoryCaptions
            .slice(0, photoCount)
            .map((c) => interpolateName(c, name))
        : undefined,
    cakeRevealTitle: interpolateName(bundle.cakeRevealTitle, name),
    cakeRevealMessage: interpolateName(bundle.cakeRevealMessage, name),
    birthdayWishes: interpolateName(bundle.birthdayWishes, name),
  };
}

function addRelationshipFlavor(
  bundle: GeneratedExperienceBundle,
  params: {
    name: string;
    recipientType?: RecipientType;
    relationshipLabel?: string;
    language: ExperienceLanguage;
    mood: ExperienceMood;
    mixedWeights?: MixedMoodWeights;
  }
): GeneratedExperienceBundle {
  const rel = params.relationshipLabel?.trim();
  if (!rel || bundle.moodMessages?.emotional || bundle.moodMessages?.romantic) {
    return bundle;
  }

  if (params.mood === "mixed" && params.mixedWeights) {
    const { funny, cute, emotional, romantic } = params.mixedWeights;
    const picked: GeneratedExperienceBundle["moodMessages"] = {};
    if (funny > 0 && bundle.moodMessages?.funny) picked.funny = bundle.moodMessages.funny;
    if (cute > 0 && bundle.moodMessages?.cute) picked.cute = bundle.moodMessages.cute;
    if (emotional > 0 && bundle.moodMessages?.emotional)
      picked.emotional = bundle.moodMessages.emotional;
    if (romantic > 0 && bundle.moodMessages?.romantic)
      picked.romantic = bundle.moodMessages.romantic;
    return { ...bundle, moodMessages: picked };
  }

  return bundle;
}

export function getDefaultBundleForProfile(profile: {
  name: string;
  language?: ExperienceLanguage;
  mood?: ExperienceMood;
  mixedMoodWeights?: MixedMoodWeights;
  recipientType?: RecipientType;
  relationship?: string;
  photos?: Array<{ url: string; caption?: string }>;
}): GeneratedExperienceBundle {
  const lang = profile.language ?? "en";
  const mood = profile.mood ?? "cute";
  const variants = LANGUAGE_DEFAULTS[lang]?.[mood] ?? LANGUAGE_DEFAULTS.en.cute;
  const base = interpolateBundle(
    variants[0],
    profile.name,
    profile.photos?.length ?? 0
  );
  return addRelationshipFlavor(base, {
    name: profile.name,
    recipientType: profile.recipientType,
    relationshipLabel: profile.relationship,
    language: lang,
    mood,
    mixedWeights: profile.mixedMoodWeights,
  });
}

export function formatOrdinalEn(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

const AGE_STYLE_TEMPLATES: Record<
  ExperienceLanguage,
  Record<AgeStyle, string[]>
> = {
  en: {
    minimal: [
      "Happy {ord} Birthday!",
      "Celebrating {age} years today ✨",
    ],
    funny: [
      "{age} years of causing trouble! 😂",
      "Officially {age} — still no idea what's going on 😂🎉",
    ],
    cute: [
      "Level {age} unlocked! 🎀",
      "{age} looks extra adorable on you 🌸",
    ],
    emotional: [
      "Another beautiful year of your journey. ❤️",
      "{age} years of making life brighter for everyone around you. ❤️",
    ],
    romantic: [
      "Another year of making the world more beautiful. 💗",
      "{age} years, and you keep stealing my heart every single day ✨",
    ],
  },
  hi: {
    minimal: [
      "{age}वें जन्मदिन की हार्दिक शुभकामनाएँ!",
      "{age} साल का खूबसूरत सफ़र ✨",
    ],
    funny: [
      "{age} साल की मस्ती और शरारत पूरी! 😂",
      "आखिरकार {age} के हो गए—ड्रामा अभी भी 100% जारी है 😂🎉",
    ],
    cute: [
      "लेवल {age} अनलॉक हो गया! 🎀",
      "{age} की उम्र में भी क्यूटनेस ओवरलोडेड 🌸",
    ],
    emotional: [
      "आपके सफ़र का एक और बेहद खूबसूरत साल। ❤️",
      "{age} साल की अच्छाई और मुस्कान के लिए दिल से दुआ ❤️",
    ],
    romantic: [
      "दुनिया को और खूबसूरत बनाने का एक और साल। 💗",
      "{age}वें जन्मदिन पर भी तुम सबसे प्यारी वजह हो ✨",
    ],
  },
  mr: {
    minimal: [
      "{age} व्या वाढदिवसाच्या हार्दिक शुभेच्छा!",
      "{age} वर्षांचा सुंदर प्रवास ✨",
    ],
    funny: [
      "{age} वर्षं पूर्ण झाली, पण खोड्या अजून तशाच! 😂",
      "लेव्हल {age} गाठली—मस्ती आणि कल्ला आजही टॉपला 😂🎉",
    ],
    cute: [
      "लेव्हल {age} अनलॉक झाली! 🎀",
      "{age} व्या वर्षीही गोडवा एकदम कमाल 🌸",
    ],
    emotional: [
      "तुझ्या प्रवासातील आणखी एक सुंदर आणि मोलाचं वर्ष. ❤️",
      "{age} वर्षं सगळ्यांचं आयुष्य सुंदर केल्याबद्दल आभार ❤️",
    ],
    romantic: [
      "जग अधिक सुंदर बनवण्याचं आणखी एक वर्ष. 💗",
      "{age} व्या वाढदिवशीही तुझं हसू सर्वात खास ✨",
    ],
  },
  hinglish: {
    minimal: [
      "Happy {ord} Birthday!",
      "Celebrating {age} years of you ✨",
    ],
    funny: [
      "{age} years of full-on masti aur trouble! 😂",
      "Level {age} complete, par harkatein abhi bhi legendary hain 😂🎉",
    ],
    cute: [
      "Level {age} unlocked! 🎀",
      "{age} pe bhi bilkul cutest human 🌸",
    ],
    emotional: [
      "Tumhari journey ka ek aur khoobsurat saal ❤️",
      "{age} years of bringing warmth and smiles to everyone ❤️",
    ],
    romantic: [
      "Duniya ko aur pyaara banane ka ek aur saal 💗",
      "{age} years, and somehow you keep getting even more special ✨",
    ],
  },
};

export function generateFallbackAgeLine(params: {
  age: number;
  ageStyle?: AgeStyle;
  language?: ExperienceLanguage;
  variationIndex?: number;
}): string {
  const lang = params.language ?? "en";
  const style = params.ageStyle ?? "minimal";
  const list =
    AGE_STYLE_TEMPLATES[lang]?.[style] ?? AGE_STYLE_TEMPLATES.en.minimal;
  const tpl = list[(params.variationIndex ?? 0) % list.length];
  return tpl
    .replace(/\{age\}/g, String(params.age))
    .replace(/\{ord\}/g, formatOrdinalEn(params.age));
}

export interface ResolvedRecipientExperience {
  language: ExperienceLanguage;
  mood: ExperienceMood;
  mixedMoodWeights: MixedMoodWeights;
  humorLevel: PublicProfile["humorLevel"];
  emotionalIntensity: PublicProfile["emotionalIntensity"];
  romanticIntensity: PublicProfile["romanticIntensity"];
  ui: LocaleUiStrings;
  openingHeadline: string;
  openingQuestion: string;
  yesButtonLabel: string;
  noButtonLabel: string;
  yesReactionMessage: string;
  noClickMessages: string[];
  catDialogues: string[];
  moodHighlight: string | null;
  transitionMessage: string;
  memoriesHeading: string;
  memoriesSubtitle: string;
  cakeRevealTitle: string;
  cakeRevealMessage: string;
  ageLine: string | null;
  agePlacement: AgePlacement;
  birthdayWishes: string;
  photos: Array<{ url: string; caption?: string }>;
}

export function resolveRecipientExperience(
  profile: PublicProfile
): ResolvedRecipientExperience {
  const language = profile.language ?? "en";
  const mood = profile.mood ?? "cute";
  const ui = getLocaleUiStrings(language);
  const defaults = getDefaultBundleForProfile({
    name: profile.name,
    language,
    mood,
    mixedMoodWeights: profile.mixedMoodWeights,
    recipientType: profile.recipientType,
    relationship: profile.relationship,
    photos: profile.photos,
  });

  const custom: ExperienceContent | undefined = profile.experienceContent;

  const noClickMessages =
    custom?.noClickMessages && custom.noClickMessages.length > 0
      ? custom.noClickMessages
      : defaults.noClickMessages;

  // Preserve compatibility with legacy profile.catMessages while favoring experienceContent.catDialogues
  const customCats = custom?.catDialogues?.filter((s) => s.trim().length > 0);
  const legacyCats = profile.catMessages?.filter((s) => s.trim().length > 0);
  const catDialogues =
    customCats && customCats.length > 0
      ? customCats
      : legacyCats && legacyCats.length > 0
        ? legacyCats
        : defaults.catDialogues;

  const moodMap = {
    ...defaults.moodMessages,
    ...(custom?.moodMessages ?? {}),
  };

  let moodHighlight: string | null = null;
  if (mood === "mixed") {
    const parts = [
      moodMap.funny,
      moodMap.cute,
      moodMap.emotional,
      moodMap.romantic,
    ].filter((x): x is string => Boolean(x && x.trim()));
    moodHighlight = parts[0] ?? null;
  } else {
    moodHighlight = moodMap[mood] ?? null;
  }

  const resolvedPhotos = profile.photos.map((photo, idx) => ({
    url: photo.url,
    caption: photo.caption || custom?.memoryCaptions?.[idx] || undefined,
  }));

  const ageEnabled = Boolean(
    profile.showAge && typeof profile.age === "number" && profile.age >= 1
  );
  const ageLine = ageEnabled
    ? custom?.ageMessage?.trim() ||
      generateFallbackAgeLine({
        age: profile.age!,
        ageStyle: profile.ageStyle ?? "minimal",
        language,
      })
    : null;

  const agePlacement: AgePlacement = profile.agePlacement ?? {
    openingInvitation: false,
    cakeCelebration: true,
    finalWishes: false,
  };

  return {
    language,
    mood,
    mixedMoodWeights: profile.mixedMoodWeights ?? {
      funny: 40,
      cute: 30,
      emotional: 30,
      romantic: 0,
    },
    humorLevel: profile.humorLevel ?? "moderate",
    emotionalIntensity: profile.emotionalIntensity ?? "balanced",
    romanticIntensity: profile.romanticIntensity ?? "subtle",
    ui,
    openingHeadline: custom?.openingHeadline?.trim() || defaults.openingHeadline,
    openingQuestion: custom?.openingQuestion?.trim() || defaults.openingQuestion,
    yesButtonLabel: custom?.yesButtonLabel?.trim() || defaults.yesButtonLabel,
    noButtonLabel: custom?.noButtonLabel?.trim() || defaults.noButtonLabel,
    yesReactionMessage:
      custom?.yesReactionMessage?.trim() || defaults.yesReactionMessage,
    noClickMessages,
    catDialogues,
    moodHighlight,
    transitionMessage:
      custom?.transitionMessage?.trim() || defaults.transitionMessage,
    memoriesHeading: custom?.memoriesHeading?.trim() || defaults.memoriesHeading,
    memoriesSubtitle:
      custom?.memoriesSubtitle?.trim() || defaults.memoriesSubtitle,
    cakeRevealTitle:
      custom?.cakeRevealTitle?.trim() ||
      `${ui.happyBirthdayPrefix} ${profile.name}!`,
    cakeRevealMessage:
      custom?.cakeRevealMessage?.trim() || defaults.cakeRevealMessage,
    ageLine,
    agePlacement,
    birthdayWishes: profile.birthdayMessage?.trim() || defaults.birthdayWishes,
    photos: resolvedPhotos,
  };
}

export function generateFallbackExperienceContent(params: {
  name: string;
  recipientType?: RecipientType;
  customRecipientType?: string;
  relationshipPreset?: RelationshipPreset;
  relationship?: string;
  mood: ExperienceMood;
  mixedMoodWeights?: MixedMoodWeights;
  language: ExperienceLanguage;
  photoCount: number;
  showAge?: boolean;
  age?: number;
  ageStyle?: AgeStyle;
  previousHeadlines?: string[];
  variationIndex?: number;
}): GeneratedExperienceBundle {
  const pool =
    LANGUAGE_DEFAULTS[params.language]?.[params.mood] ??
    LANGUAGE_DEFAULTS.en[params.mood] ??
    LANGUAGE_DEFAULTS.en.cute;

  const prevSet = new Set(
    (params.previousHeadlines ?? []).map((s) => s.trim().toLowerCase())
  );

  let chosenIdx = (params.variationIndex ?? 0) % pool.length;
  for (let offset = 0; offset < pool.length; offset++) {
    const idx = ((params.variationIndex ?? 0) + offset) % pool.length;
    const candidateHeadline = interpolateName(
      pool[idx].openingHeadline,
      params.name
    )
      .trim()
      .toLowerCase();
    if (!prevSet.has(candidateHeadline)) {
      chosenIdx = idx;
      break;
    }
  }

  const base = interpolateBundle(
    pool[chosenIdx],
    params.name,
    params.photoCount
  );

  const ageMessage =
    params.showAge && typeof params.age === "number" && params.age >= 1
      ? generateFallbackAgeLine({
          age: params.age,
          ageStyle: params.ageStyle ?? "minimal",
          language: params.language,
          variationIndex: params.variationIndex,
        })
      : undefined;

  if (params.mood === "mixed") {
    const langBank = LANGUAGE_DEFAULTS[params.language] ?? LANGUAGE_DEFAULTS.en;
    const funnySrc = interpolateBundle(langBank.funny[0], params.name, params.photoCount);
    const cuteSrc = interpolateBundle(langBank.cute[0], params.name, params.photoCount);
    const emotionalSrc = interpolateBundle(langBank.emotional[0], params.name, params.photoCount);
    const romanticSrc = interpolateBundle(langBank.romantic[0], params.name, params.photoCount);
    const weights = params.mixedMoodWeights ?? {
      funny: 40,
      cute: 30,
      emotional: 30,
      romantic: 0,
    };

    const blendedMoodMessages: GeneratedExperienceBundle["moodMessages"] = {};
    if (weights.funny > 0) blendedMoodMessages.funny = funnySrc.moodMessages.funny;
    if (weights.cute > 0) blendedMoodMessages.cute = cuteSrc.moodMessages.cute;
    if (weights.emotional > 0)
      blendedMoodMessages.emotional = emotionalSrc.moodMessages.emotional;
    if (weights.romantic > 0)
      blendedMoodMessages.romantic = romanticSrc.moodMessages.romantic;

    return {
      ...base,
      ageMessage,
      moodMessages: blendedMoodMessages,
    };
  }

  return addRelationshipFlavor(
    { ...base, ageMessage },
    {
      name: params.name,
      recipientType: params.recipientType,
      relationshipLabel:
        params.relationship || params.customRecipientType || params.relationshipPreset,
      language: params.language,
      mood: params.mood,
      mixedWeights: params.mixedMoodWeights,
    }
  );
}

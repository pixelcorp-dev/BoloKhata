import type { Lang } from "./i18n";

export type LegalTab = "privacy" | "terms" | "safety";

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalDoc {
  short: string;
  title: string;
  updated: string;
  sections: LegalSection[];
  footer: string;
}

const CONTACT_HI = "Sawaal yaa shikayat: github.com/pixelcorp-dev/BoloKhata/issues";
const CONTACT_EN = "Questions or complaints: github.com/pixelcorp-dev/BoloKhata/issues";
const UPDATED_HI = "Last updated: 29 November 2026";
const UPDATED_EN = "Last updated: 29 November 2026";

/**
 * Short, readable summaries of PRIVACY.md and TERMS.md (English) with a Hinglish
 * version for the default app language. The repository files are canonical.
 */
const HINGLISH: Record<LegalTab, LegalDoc> = {
  privacy: {
    short: "Privacy",
    title: "Privacy policy",
    updated: UPDATED_HI,
    sections: [
      {
        heading: "Aapka data kahan rehta hai",
        paragraphs: [
          "BoloKhata aapke phone mein hi chalta hai. Customer ke naam, optional WhatsApp number, udhaar bills, jama aur restock list — sab isi device ke browser storage (localStorage) mein save hote hain. Koi account nahi, koi BoloKhata server nahi.",
        ],
      },
      {
        heading: "Kya device se bahar jata hai",
        bullets: [
          "Mic use karne par aawaz aapke browser ki speech service (jaise Chrome/Google) ko ja sakti hai. Yeh browser banata hai, BoloKhata nahi.",
          "Agar dukaan ne Fish Audio / AssemblyAI keys configure ki hain, to bola hua jawab Fish Audio ko aur push-to-talk recording AssemblyAI ko jata hai.",
          "WhatsApp reminder kholne par message wa.me (Meta) ke through jata hai. Wahan kya hota hai, WhatsApp ki policy tay karti hai.",
          "Iske alawa kuch upload nahi hota: koi analytics, ads, tracking ya third-party script nahi.",
        ],
      },
      {
        heading: "Aapke control mein",
        paragraphs: [
          "Browser settings se site data clear karne par poora khaata delete ho jata hai. WhatsApp number ko khaali karke Save kijiye to woh hat jata hai. App kisi bhi data ko cloud par copy nahi karta, isliye backup ki zimmedari dukaan ki hai.",
        ],
      },
      {
        heading: "Bachche",
        paragraphs: [
          "BoloKhata dukaandaron ke liye hai aur 18 saal se kam umar ke users ke liye nahi hai. Customer ke bachche ka data jaan-boojh kar na daalein.",
        ],
      },
      {
        heading: "Aapke haq (DPDP Act 2023)",
        paragraphs: [
          "Customer ka data aapke device par aapke control mein hai: app mein dekh aur theek kar sakte hain, aur site data clear karke mita sakte hain. Customer ki taraf se koi request aaye to aapko hi woh data theek ya delete karna hoga.",
        ],
      },
      {
        heading: "Security",
        paragraphs: [
          "Data device par bina encryption ke rehta hai. Phone kisi aur ke saath share ho to lock screen zaroor rakhein. Khoye phone ka data recover nahi ho sakta.",
        ],
        bullets: [
          "BoloKhata kabhi OTP, PIN, bank detail yaa password nahi maangta.",
          "Kisi ko apna phone ya browser storage bina soche na dein.",
        ],
      },
      {
        heading: "Badlav",
        paragraphs: [
          "Policy badalne par yahi page update hoga aur neeche ki date badlegi. Ahem badlav par app kholte hi notice dikhega.",
        ],
      },
    ],
    footer: CONTACT_HI,
  },

  terms: {
    short: "Terms",
    title: "Terms of use",
    updated: UPDATED_HI,
    sections: [
      {
        heading: "Yeh app kya hai",
        paragraphs: [
          "BoloKhata ek record-keeping tool hai — udhaar, jama aur restock likhne ke liye. Yeh payment service, bank, lender yaa financial/legal/tax advisor nahi hai. App kabhi paisa transfer nahi karta aur udhaar vasoolne ki guarantee nahi deta.",
        ],
      },
      {
        heading: "Aapki zimmedari",
        bullets: [
          "Har entry ki sahi jaanch aapki hai. Voice recognition galat sun sakta hai — commit karne se pehle screen par rakam dekhiye.",
          "Customer ko reminder bhejne se pehle uska number lene ki anumati lijiye. Reminder se pareshan karna, dhamkana yaa spam karna aapki zimmedari par hai.",
          "Backup aapki zimmedari hai. Browser data clear karna, phone badalna yaa app uninstall karna data kho sakta hai.",
          "App ka istemaal kanoon ke andar hi karein. Kisi aur ka data bina anumati store na karein.",
        ],
      },
      {
        heading: "Koi guarantee nahi",
        paragraphs: [
          'App "jaisa hai" waisa hi milta hai. Voice, storage, WhatsApp links aur third-party AI services par humara control nahi hai. Accuracy, uptime yaa har device par kaam karne ki koi guarantee nahi.',
        ],
      },
      {
        heading: "Zimmedari ki seema",
        paragraphs: [
          "Kanoon jahan tak allow karta hai, BoloKhata ke banane wale kisi bhi indirect nuksaan ke liye zimmedar nahi hain — jaise kho gaya data, galat entry se hua vivad, ya customer se udhaar na milna. App free/open-source hai aur aap ise apni zimmedari par use karte hain.",
        ],
      },
      {
        heading: "Third-party services",
        bullets: [
          "WhatsApp/Meta — reminder sirf aap ke tap par khulta hai; BoloKhata WhatsApp se juda nahi hai.",
          "Browser vendor — mic aur speech recognition aapke browser ki service hai.",
          "Fish Audio aur AssemblyAI — sirf tab, jab dukaan ne apni keys configure ki hon. Unki apni terms aur pricing lagti hain.",
          "Koi bhi naam yaa logo apne malik ka trademark hai; yahan sirf pehchan ke liye likha gaya hai.",
        ],
      },
      {
        heading: "Kanun",
        paragraphs: [
          "Yeh terms Bharat ke kanun ke tahat hain. Vivad pehle baat-cheet aur GitHub issues se suljhane ki koshish kijiye.",
        ],
      },
      {
        heading: "Badlav",
        paragraphs: [
          "Terms badalne par date update hogi. App ka istemaal jaari rakhne ka matlab naye terms sweekar karna hai.",
        ],
      },
    ],
    footer: CONTACT_HI,
  },

  safety: {
    short: "Safety",
    title: "Data safety",
    updated: UPDATED_HI,
    sections: [
      {
        heading: "Mic aur audio",
        paragraphs: [
          "BoloKhata mic sirf tab sunta hai jab aap Bol dabate hain yaa hands-free on karte hain. Speech recognition browser ki service hai; audio BoloKhata ke apne server par nahi jata. AssemblyAI on hone par push-to-talk clip seedha provider ko jati hai.",
        ],
      },
      {
        heading: "Yeh kabhi na karein",
        bullets: [
          "OTP, ATM PIN, CVV, bank password — app kabhi nahi maangta. Koi maange to woh fraud hai.",
          "Customer ka poora bank detail, Aadhaar number yaa photo app mein store na karein.",
          "Mic permission kisi unknown site ko na dein.",
        ],
      },
      {
        heading: "Backup aur device",
        bullets: [
          "Phone lock rakhein — data encryption ke bina local storage mein hai.",
          "Phone badalne se pehle zaroori hisaab WhatsApp par bhej kar ya screenshot le kar rakhein.",
          'Browser ka "clear browsing data" khaata delete kar deta hai; soch-samajh kar dabaiye.',
        ],
      },
      {
        heading: "Dukaandar ki zimmedari",
        paragraphs: [
          "Customer ka naam/number store karne se pehle unhe batayein aur anumati lein. Reminder bhejna aapki marzi par hai; BoloKhata khud se koi message nahi bhejta. Complaint ya deletion request aaye to data hatayein.",
        ],
      },
    ],
    footer: CONTACT_HI,
  },
};

const ENGLISH: Record<LegalTab, LegalDoc> = {
  privacy: {
    short: "Privacy",
    title: "Privacy policy",
    updated: UPDATED_EN,
    sections: [
      {
        heading: "Where your data lives",
        paragraphs: [
          "BoloKhata runs on your phone. Customer names, an optional WhatsApp number, credit bills, payments and the restock list are stored in this device's browser storage (localStorage). There is no account and no BoloKhata server.",
        ],
      },
      {
        heading: "What leaves the device",
        bullets: [
          "Using the microphone may send audio to your browser's speech service (for example Google in Chrome). That is your browser, not BoloKhata.",
          "If the shop configured Fish Audio or AssemblyAI keys, the short spoken reply goes to Fish Audio and the push-to-talk recording goes to AssemblyAI.",
          "Opening a WhatsApp reminder sends the message through wa.me (Meta). WhatsApp's own policy applies there.",
          "Nothing else is uploaded: no analytics, ads, tracking or third-party scripts.",
        ],
      },
      {
        heading: "Your control",
        paragraphs: [
          "Clearing site data in browser settings deletes the whole ledger. Clearing the field and saving removes a saved WhatsApp number. Nothing is copied to a cloud, so keeping a backup is the shop's responsibility.",
        ],
      },
      {
        heading: "Children",
        paragraphs: [
          "BoloKhata is for shop owners and is not intended for users under 18. Do not record a customer's child's data deliberately.",
        ],
      },
      {
        heading: "Your rights (DPDP Act 2023)",
        paragraphs: [
          "Customer records sit on your device under your control: you can view and correct them in the app, and erase them by clearing site data. If a customer asks you to show, correct or delete their data, you are the one who must act on it.",
        ],
      },
      {
        heading: "Security",
        paragraphs: [
          "Data is stored unencrypted on the device. Keep a lock screen if the phone is shared. Data on a lost phone cannot be recovered remotely.",
        ],
        bullets: [
          "BoloKhata never asks for an OTP, PIN, bank detail or password.",
          "Do not hand your phone or browser storage to someone without thinking.",
        ],
      },
      {
        heading: "Changes",
        paragraphs: [
          "This page and the date above will be updated when the policy changes. Material changes will be shown in the app.",
        ],
      },
    ],
    footer: CONTACT_EN,
  },

  terms: {
    short: "Terms",
    title: "Terms of use",
    updated: UPDATED_EN,
    sections: [
      {
        heading: "What this app is",
        paragraphs: [
          "BoloKhata is a record-keeping tool for writing down credit, payments and restock. It is not a payment service, bank, lender or financial, legal or tax adviser. It never transfers money and does not guarantee that a debt will be recovered.",
        ],
      },
      {
        heading: "Your responsibilities",
        bullets: [
          "Check every entry. Speech recognition can mishear — read the amount on screen before you move on.",
          "Get a customer's permission before saving their number or sending reminders. Harassing or spamming customers is your responsibility, not the app's.",
          "Keep your own backups. Clearing browser data, changing phones or uninstalling can lose the ledger.",
          "Use the app lawfully and do not store other people's data without permission.",
        ],
      },
      {
        heading: "No warranty",
        paragraphs: [
          'The app is provided "as is" and "as available". Voice, storage, WhatsApp links and third-party AI services are outside our control. There is no guarantee of accuracy, uptime or that it works on every device.',
        ],
      },
      {
        heading: "Limitation of liability",
        paragraphs: [
          "To the maximum extent permitted by law, the makers of BoloKhata are not liable for indirect losses — such as lost data, a dispute caused by a wrong entry, or credit that a customer never repays. The app is free and open source and you use it at your own risk.",
        ],
      },
      {
        heading: "Third-party services",
        bullets: [
          "WhatsApp/Meta — a reminder opens only when you tap it; BoloKhata is not affiliated with WhatsApp.",
          "Browser vendor — mic and speech recognition are your browser's service.",
          "Fish Audio and AssemblyAI — only when the shop configured its own keys. Their terms and pricing apply.",
          "All names and logos are trademarks of their owners, used only for identification.",
        ],
      },
      {
        heading: "Governing law",
        paragraphs: [
          "These terms are governed by the laws of India. Please try to resolve any dispute through discussion and GitHub issues first.",
        ],
      },
      {
        heading: "Changes",
        paragraphs: [
          "The date above changes when these terms change. Continuing to use the app means you accept the updated terms.",
        ],
      },
    ],
    footer: CONTACT_EN,
  },

  safety: {
    short: "Safety",
    title: "Data safety",
    updated: UPDATED_EN,
    sections: [
      {
        heading: "Mic and audio",
        paragraphs: [
          "BoloKhata listens only while you hold Speak or turn on hands-free. Speech recognition is your browser's service; audio never goes to a BoloKhata server. With AssemblyAI enabled, a push-to-talk clip goes straight to that provider.",
        ],
      },
      {
        heading: "Never do this",
        bullets: [
          "OTP, ATM PIN, CVV, bank password — the app never asks for these. Anyone who does is trying to defraud you.",
          "Do not store a customer's full bank details, Aadhaar number or photo in the app.",
          "Do not grant mic permission to an unknown site.",
        ],
      },
      {
        heading: "Backup and device",
        bullets: [
          "Keep the phone locked — data sits in local storage without encryption.",
          "Before changing phones, send important accounts over WhatsApp or keep a screenshot.",
          'Browser "clear browsing data" deletes the ledger; use it deliberately.',
        ],
      },
      {
        heading: "The shopkeeper's duty",
        paragraphs: [
          "Tell a customer and get consent before storing their name or number. Sending a reminder is your choice; BoloKhata never sends messages on its own. If a complaint or deletion request arrives, remove that data.",
        ],
      },
    ],
    footer: CONTACT_EN,
  },
};

export function legalDocs(lang: Lang): Record<LegalTab, LegalDoc> {
  return lang === "en" ? ENGLISH : HINGLISH;
}

/** Hinglish docs, kept for compatibility with earlier imports. */
export const LEGAL = HINGLISH;

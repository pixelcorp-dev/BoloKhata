package com.bolokhata.app.ui

import com.bolokhata.app.i18n.Lang

enum class LegalTab { PRIVACY, TERMS, SAFETY }

data class LegalSection(val heading: String, val paragraphs: List<String>, val bullets: List<String> = emptyList())

data class LegalDoc(val title: String, val updated: String, val sections: List<LegalSection>, val footer: String)

private const val UPDATED = "Last updated: 30 November 2026"
private const val UPDATED_HI = "Aakhri badlav: 30 November 2026"
private const val CONTACT = "Questions: github.com/pixelcorp-dev/BoloKhata/issues"

fun legalDoc(tab: LegalTab, lang: Lang): LegalDoc =
    if (lang == Lang.EN) english(tab) else hinglish(tab)

private fun english(tab: LegalTab): LegalDoc = when (tab) {
    LegalTab.PRIVACY -> LegalDoc(
        title = "Privacy policy",
        updated = UPDATED,
        sections = listOf(
            LegalSection(
                "Where your data lives",
                listOf(
                    "BoloKhata is an offline-first Android app. Customer names, an optional WhatsApp number, credit bills, payments, the restock list, your language/theme choice and your encrypted API keys stay on this phone. There is no BoloKhata account and no BoloKhata server that receives your ledger.",
                ),
            ),
            LegalSection(
                "What leaves the phone",
                emptyList(),
                listOf(
                    "Microphone: the Android speech-recognition service chosen by your phone turns speech into text. Depending on your device, that service may use the network; the app itself does not upload audio.",
                    "Optional AI assist: only if you add your own API key and turn AI on, the single sentence the offline parser could not read is sent to the provider you chose (Google Gemini, Groq, OpenRouter or an OpenAI-compatible endpoint). Your ledger is never sent.",
                    "WhatsApp reminders: the message text and, if saved, the number are passed to WhatsApp through a wa.me link when you tap send.",
                    "Backups: a backup is written only when you tap share, and goes only where you send it (Files, Drive, WhatsApp).",
                ),
            ),
            LegalSection(
                "Contacts permission",
                listOf(
                    "READ_CONTACTS is requested only from Settings, only when you choose to import customers. It is used to list names and phone numbers inside the app so you can pick customers. Contacts are never uploaded, never shared, and never used for advertising. You can deny it and still add one contact at a time with Android's own contact picker, which needs no permission.",
                ),
            ),
            LegalSection(
                "Your controls",
                emptyList(),
                listOf(
                    "Settings → Clear all data deletes every customer, bill, payment and restock item.",
                    "Each customer can be deleted from their ledger card, removing their bills, payments and number.",
                    "Clearing an API key removes it from the Android Keystore-backed store.",
                    "Android backup and device-transfer are disabled for this app, so the ledger is not copied to a cloud backup.",
                ),
            ),
            LegalSection(
                "Security",
                listOf(
                    "Ledger data is stored in the app's private storage, protected by Android's app sandbox and your screen lock. API keys are encrypted with a key held in the Android Keystore. There is no cloud copy, so a lost device cannot be recovered remotely — take a backup if the ledger matters.",
                ),
            ),
            LegalSection(
                "Children",
                listOf("BoloKhata is made for shop owners aged 18 and over and is not directed at children."),
            ),
            LegalSection(
                "Your customers' rights (DPDP Act, 2023)",
                listOf(
                    "Customer records are under your control. If a customer asks to see, correct or erase their data, you can open their khaata to show or correct it, update the number, or delete the customer. BoloKhata holds no copy and cannot act on a request on your behalf.",
                ),
            ),
            LegalSection(
                "No ads, no tracking",
                listOf(
                    "There are no analytics SDKs, advertising SDKs, tracking pixels or crash-reporting SDKs in the app. The only network use is the optional AI provider you configure and links you open.",
                ),
            ),
            LegalSection(
                "Changes and contact",
                listOf("This page and its date are updated when data handling changes. Questions or complaints: $CONTACT."),
            ),
        ),
        footer = CONTACT,
    )

    LegalTab.TERMS -> LegalDoc(
        title = "Terms of use",
        updated = UPDATED,
        sections = listOf(
            LegalSection(
                "What BoloKhata is",
                listOf(
                    "BoloKhata is a record-keeping tool for shopkeepers: it writes down udhaar (credit), jama (payments), bills and a restock list from spoken or typed Hinglish. It is not a payment service, bank, lender, accountant, or financial, legal or tax adviser. It does not move money, does not guarantee that a debt will be recovered, and gives no credit advice.",
                ),
            ),
            LegalSection(
                "Your responsibilities",
                emptyList(),
                listOf(
                    "Accuracy: verify every entry on screen. Speech recognition can mishear names and amounts.",
                    "Consent: get a customer's permission before saving their name or number, and before sending reminders.",
                    "No harassment: reminders must not threaten, abuse or spam anyone, and must comply with applicable law.",
                    "Backups: data can be lost if the phone is lost, reset or the app is uninstalled. Keep your own copy.",
                    "Lawful use: use the app only for lawful purposes and only with data you may hold.",
                ),
            ),
            LegalSection(
                "Optional third-party services",
                emptyList(),
                listOf(
                    "Google Gemini, Groq, OpenRouter, OpenAI or a compatible endpoint — only when you add your own key and turn AI assist on. Their terms and pricing apply; you are responsible for your key and its usage.",
                    "WhatsApp / Meta — a reminder opens a wa.me link that you tap. BoloKhata is not affiliated with WhatsApp or Meta and delivery is not guaranteed.",
                    "Your device's speech recognition and text-to-speech engines — provided by your phone, not by BoloKhata.",
                    "All product names and logos belong to their owners and are used only for identification.",
                ),
            ),
            LegalSection(
                "No warranty",
                listOf(
                    "The app is provided \"as is\" and \"as available\", without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose and non-infringement. We do not warrant uninterrupted or error-free operation on every device or network.",
                ),
            ),
            LegalSection(
                "Limitation of liability",
                listOf(
                    "To the maximum extent permitted by law, the authors and contributors are not liable for indirect, incidental, special, consequential or punitive damages, or for lost profits, lost data, business interruption, or disputes with customers arising from use of the app — including a missed, wrong or duplicated entry, a misheard amount, or an undelivered reminder.",
                ),
            ),
            LegalSection(
                "Licence",
                listOf("The source is available under the MIT licence. These terms cover how you use the app; the licence covers the software."),
            ),
            LegalSection(
                "Governing law and contact",
                listOf("These terms are governed by the laws of India. Raise any concern first at $CONTACT."),
            ),
            LegalSection(
                "Changes",
                listOf("Material updates are shown in the app and the date above changes. Continuing to use the app means you accept the updated terms."),
            ),
        ),
        footer = CONTACT,
    )

    LegalTab.SAFETY -> LegalDoc(
        title = "Data safety",
        updated = UPDATED,
        sections = listOf(
            LegalSection(
                "Permissions and why",
                emptyList(),
                listOf(
                    "Microphone (RECORD_AUDIO): only while you hold the mic or enable hands-free. Used to turn your speech into a ledger entry.",
                    "Contacts (READ_CONTACTS): optional, only from Settings → Import from contacts, to let you pick customers. Never uploaded.",
                    "Internet: only for the optional AI provider you configure and for links you tap (WhatsApp, key pages). The ledger never leaves the phone.",
                ),
            ),
            LegalSection(
                "Data collected",
                listOf(
                    "The app collects nothing itself. Everything you enter is stored locally. The developer has no access to your ledger and no analytics about your usage.",
                ),
            ),
            LegalSection(
                "Never do this",
                emptyList(),
                listOf(
                    "Never enter OTPs, ATM PINs, CVV, bank passwords or full bank details. BoloKhata never asks for them; anyone who does is committing fraud.",
                    "Do not store Aadhaar numbers, customer photos or documents in the ledger.",
                    "Do not grant microphone permission to unknown apps or websites.",
                ),
            ),
            LegalSection(
                "Device and backup",
                emptyList(),
                listOf(
                    "Keep a screen lock — the ledger is protected by the app sandbox, not by a password inside the app.",
                    "Android cloud backup is disabled. Use Settings → Share a backup before changing phones.",
                    "Uninstalling the app deletes its private storage, including the ledger and stored API keys.",
                ),
            ),
            LegalSection(
                "Shopkeeper's duty",
                listOf(
                    "Tell a customer and take their permission before saving their name or number. Send reminders only when appropriate. If a customer asks for correction or deletion, act on it in the app.",
                ),
            ),
            LegalSection(
                "Reporting a problem",
                listOf("Security or privacy concerns: $CONTACT."),
            ),
        ),
        footer = CONTACT,
    )
}

private fun hinglish(tab: LegalTab): LegalDoc = when (tab) {
    LegalTab.PRIVACY -> LegalDoc(
        title = "Privacy policy",
        updated = UPDATED_HI,
        sections = listOf(
            LegalSection(
                "Aapka data kahan rehta hai",
                listOf(
                    "BoloKhata ek offline-first Android app hai. Customer ke naam, optional WhatsApp number, udhaar bills, jama, restock list, aapki bhasha/theme aur encrypted API keys — sab isi phone mein rehte hain. Koi account nahi, koi BoloKhata server nahi jo aapka khaata receive kare.",
                ),
            ),
            LegalSection(
                "Phone se bahar kya jata hai",
                emptyList(),
                listOf(
                    "Mic: aapke phone ki speech-recognition service aawaz ko text banati hai. Device ke hisaab se woh service internet use kar sakti hai; app khud audio upload nahi karta.",
                    "Optional AI: sirf tab, jab aap apni key daal kar AI on karein — jo ek sentence offline parser samajh na paaye wahi aapke chune provider (Gemini, Groq, OpenRouter yaa OpenAI-compatible) ko jata hai. Khaata kabhi nahi jata.",
                    "WhatsApp reminder: message aur (agar save hai to) number wa.me link se WhatsApp ko jata hai, jab aap bhejte hain.",
                    "Backup: sirf jab aap share dabate hain, aur wahi jata hai jahan aap bhejte hain (Files, Drive, WhatsApp).",
                ),
            ),
            LegalSection(
                "Contacts permission",
                listOf(
                    "READ_CONTACTS sirf Settings se maangi jati hai, jab aap customers import karna chunte hain. Isse app ke andar naam aur number dikhte hain taaki aap customer chun sakein. Contacts kabhi upload ya share nahi hote aur ads ke liye use nahi hote. Aap permission mana kar bhi Android ke apne contact picker se ek-ek contact jod sakte hain, jisme koi permission nahi lagti.",
                ),
            ),
            LegalSection(
                "Aapke control",
                emptyList(),
                listOf(
                    "Settings → Sab data mitao se har customer, bill, jama aur restock item delete ho jata hai.",
                    "Har customer ko uske khaate se delete kiya ja sakta hai — bills, jama aur number sab hat jate hain.",
                    "API key clear karne se woh Android Keystore-backed store se hat jati hai.",
                    "Android backup aur device-transfer is app ke liye band hain, isliye khaata cloud backup mein copy nahi hota.",
                ),
            ),
            LegalSection(
                "Security",
                listOf(
                    "Khaata app ki private storage mein rehta hai, Android app sandbox aur aapke screen lock se protected. API keys Android Keystore ki key se encrypt hoti hain. Cloud copy nahi hai, isliye khoya phone remotely recover nahi ho sakta — zaroori ho to backup lein.",
                ),
            ),
            LegalSection(
                "Bachche",
                listOf("BoloKhata 18 saal se zyada umar ke dukaandaron ke liye hai; bachchon ke liye nahi."),
            ),
            LegalSection(
                "Customer ke haq (DPDP Act, 2023)",
                listOf(
                    "Customer ka data aapke control mein hai. Customer dekhna, theek karna yaa mitana chahe to aap uski khaata khol kar dikha/theek kar sakte hain, number badal sakte hain, yaa customer delete kar sakte hain. BoloKhata ke paas koi copy nahi hai aur aapki taraf se request par kaam nahi kar sakta.",
                ),
            ),
            LegalSection(
                "Koi ads, koi tracking nahi",
                listOf(
                    "App mein koi analytics, ads, tracking pixel yaa crash-reporting SDK nahi hai. Network sirf optional AI provider aur aapke khole links ke liye use hota hai.",
                ),
            ),
            LegalSection(
                "Badlav aur contact",
                listOf("Data handling badalne par yahi page aur date update hoti hai. Sawaal yaa shikayat: $CONTACT."),
            ),
        ),
        footer = CONTACT,
    )

    LegalTab.TERMS -> LegalDoc(
        title = "Terms of use",
        updated = UPDATED_HI,
        sections = listOf(
            LegalSection(
                "Yeh app kya hai",
                listOf(
                    "BoloKhata ek record-keeping tool hai — udhaar, jama, bills aur restock bol kar yaa type karke likhne ke liye. Yeh payment service, bank, lender, accountant yaa financial/legal/tax advisor nahi hai. App paisa transfer nahi karta, udhaar vasoolne ki guarantee nahi deta, aur credit advice nahi deta.",
                ),
            ),
            LegalSection(
                "Aapki zimmedari",
                emptyList(),
                listOf(
                    "Sahi jaanch: har entry screen par dekhein. Speech recognition naam aur rakam galat sun sakta hai.",
                    "Anumati: customer ka naam/number save karne se pehle aur reminder bhejne se pehle unki permission lein.",
                    "No harassment: reminder se dhamkana, gaali dena yaa spam karna mana hai; kanoon ka paalan karein.",
                    "Backup: phone khone, reset hone yaa app uninstall hone par data ja sakta hai. Apni copy rakhein.",
                    "Lawful use: app sirf kanooni kaam ke liye aur sirf un data ke saath use karein jo aap rakh sakte hain.",
                ),
            ),
            LegalSection(
                "Optional third-party services",
                emptyList(),
                listOf(
                    "Google Gemini, Groq, OpenRouter, OpenAI yaa compatible endpoint — sirf jab aap apni key daal kar AI on karein. Unki terms aur pricing lagti hain; key aur uska use aapki zimmedari hai.",
                    "WhatsApp / Meta — reminder wa.me link kholta hai jise aap tap karte hain. BoloKhata WhatsApp/Meta se juda nahi hai aur delivery ki guarantee nahi.",
                    "Aapke phone ki speech recognition aur text-to-speech engines — phone deta hai, BoloKhata nahi.",
                    "Saare product naam aur logo unke malikon ke hain; yahan sirf pehchan ke liye likhe gaye hain.",
                ),
            ),
            LegalSection(
                "Koi guarantee nahi",
                listOf(
                    "App \"jaisa hai\" aur \"jahan available hai\" waisa hi milta hai, bina kisi warranty ke — merchantability, fitness for a particular purpose aur non-infringement samet. Har device yaa network par uninterrupted/error-free chalne ki guarantee nahi.",
                ),
            ),
            LegalSection(
                "Zimmedari ki seema",
                listOf(
                    "Kanoon jahan tak allow karta hai, banane wale kisi indirect, incidental, special, consequential yaa punitive nuksaan ke liye zimmedar nahi hain — lost profits, lost data, business interruption, yaa customer se vivad samet — jaise chhooti/galat/duplicate entry, galat suni rakam, yaa na pahuncha reminder.",
                ),
            ),
            LegalSection(
                "Licence",
                listOf("Source MIT licence ke tahat hai. Licence software ke liye hai; yeh terms app ke use ke liye."),
            ),
            LegalSection(
                "Kanun aur contact",
                listOf("Yeh terms Bharat ke kanun ke tahat hain. Pehle $CONTACT par baat karein."),
            ),
            LegalSection(
                "Badlav",
                listOf("Ahem badlav app mein dikhenge aur upar ki date badlegi. App use jaari rakhne ka matlab naye terms sweekar karna hai."),
            ),
        ),
        footer = CONTACT,
    )

    LegalTab.SAFETY -> LegalDoc(
        title = "Data safety",
        updated = UPDATED_HI,
        sections = listOf(
            LegalSection(
                "Permissions aur wajah",
                emptyList(),
                listOf(
                    "Microphone (RECORD_AUDIO): sirf jab aap mic dabate hain yaa hands-free on karte hain. Aawaz ko entry banane ke liye.",
                    "Contacts (READ_CONTACTS): optional, sirf Settings → Contacts se, customer chunne ke liye. Kabhi upload nahi.",
                    "Internet: sirf optional AI provider aur aapke tap kiye links (WhatsApp, key pages) ke liye. Khaata phone se bahar nahi jata.",
                ),
            ),
            LegalSection(
                "Kaunsa data collect hota hai",
                listOf("App khud kuch collect nahi karta. Jo aap likhte hain woh locally rehta hai. Developer ke paas aapke khaate ki access yaa usage analytics nahi hai."),
            ),
            LegalSection(
                "Yeh kabhi na karein",
                emptyList(),
                listOf(
                    "OTP, ATM PIN, CVV, bank password yaa poora bank detail kabhi na daalein. BoloKhata kabhi nahi maangta; koi maange to woh fraud hai.",
                    "Aadhaar number, customer ki photo yaa documents khaate mein store na karein.",
                    "Mic permission kisi unknown app/site ko na dein.",
                ),
            ),
            LegalSection(
                "Device aur backup",
                emptyList(),
                listOf(
                    "Screen lock rakhein — khaata app sandbox se protected hai, andar koi password nahi.",
                    "Android cloud backup band hai. Phone badalne se pehle Settings → Backup share karein.",
                    "App uninstall karne se uski private storage, khaata aur saved API keys delete ho jate hain.",
                ),
            ),
            LegalSection(
                "Dukaandar ki zimmedari",
                listOf(
                    "Customer ka naam/number save karne se pehle unhe batayein aur permission lein. Reminder sirf zaroorat par bhejein. Customer correction yaa deletion maange to app mein woh karein.",
                ),
            ),
            LegalSection(
                "Problem report karna",
                listOf("Security yaa privacy ki chinta: $CONTACT."),
            ),
        ),
        footer = CONTACT,
    )
}

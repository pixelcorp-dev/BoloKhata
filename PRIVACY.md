# Privacy Policy

**Last updated: 29 November 2026**

BoloKhata is a local-first voice ledger for neighbourhood shops. This policy explains what the app
stores, what leaves your device, and what control you have. The same summary is available inside
the app under **Privacy**.

## 1. Data stored on your device

BoloKhata keeps everything in your browser's `localStorage` on the device you use:

- customer names and, if you enter one, a WhatsApp number;
- udhaar (credit) bills with amounts, items and dates;
- jama (payments) and which bills they settled;
- your restock list.

There is no BoloKhata account and no BoloKhata server that receives this data. We cannot read,
recover or delete it for you.

## 2. Data that leaves your device

| When | What is sent | To whom |
| --- | --- | --- |
| You use the microphone | Audio for speech recognition | Your browser's speech service (for example Google in Chrome) |
| You use voice output with Fish Audio configured | The short text being spoken | Fish Audio (`api.fish.audio`) |
| You use push-to-talk with AssemblyAI configured | The recorded clip | AssemblyAI |
| You tap a WhatsApp reminder | The message text and, if saved, the phone number | WhatsApp / Meta, via a `wa.me` link |

Nothing else is uploaded. The app contains no analytics, advertising, tracking pixels or
third-party scripts.

If the shop runs BoloKhata without API keys (the default), no BoloKhata-related request leaves the
device at all; only the browser's own speech recognition may use the network.

## 3. What we do not collect

- No names, emails or phone numbers of shopkeepers.
- No location, contacts, photos or device identifiers.
- No crash reports or usage analytics.
- No payment or bank details. BoloKhata never moves money and never asks for an OTP, PIN, CVV or
  password.

## 4. Retention and deletion

Data stays until you remove it. Clearing site data for the app (browser settings → site data, or
"clear browsing data") deletes the whole ledger. Removing a customer's saved number is done by
clearing the field in their khaata and saving. Uninstalling the browser or the installed app also
removes the local data.

There is no cloud copy, so keep your own backup if the ledger matters to you.

## 5. Children

BoloKhata is intended for shop owners aged 18 and over. It is not directed at children.

## 6. Your rights and your customers' rights

Customer records are under your control. Under India's Digital Personal Data Protection Act, 2023,
a customer may ask you to show, correct or erase their data. You can do all three in the app: open
their khaata to view or correct it, update the number, or clear the app's site data to erase
everything.

If a customer's request concerns data you hold, you are the one who must act on it — BoloKhata
holds no copy.

## 7. Security

Local data is not encrypted at rest; it is protected by your device's lock screen and browser
sandbox. Use a device lock, and be careful on a shared phone. If the device is lost, the ledger
cannot be recovered remotely.

## 8. Changes and contact

We will update this page and the date above when the app's data handling changes; material changes
will be shown in the app.

Questions or complaints: open an issue at
<https://github.com/pixelcorp-dev/BoloKhata/issues>.

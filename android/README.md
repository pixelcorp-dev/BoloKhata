# BoloKhata for Android

A fully native Android app (Kotlin + Jetpack Compose, **no WebView, no Electron**). It is a port of
the web ledger: same Hinglish command grammar, same graph model, same JSON backup format.

- `minSdk 26` — Android 8.0 and newer (tested build target 36 / Android 16).
- `targetSdk 36`, `compileSdk 36`, JDK 17.
- Offline-first: the ledger is a JSON file in the app's private storage. No account, no server.

## Build

```bash
cd android
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk      # AGP requires JDK 17
export ANDROID_HOME=$HOME/android-sdk             # platform 36 + build-tools 36
echo "sdk.dir=$ANDROID_HOME" > local.properties

$ANDROID_HOME/../gradle/bin/gradle :app:assembleDebug    # or your own gradle 8.13+
$ANDROID_HOME/../gradle/bin/gradle :app:assembleRelease
```

APKs land in `app/build/outputs/apk/debug/` and `app/build/outputs/apk/release/`.

Install on a connected phone:

```bash
adb install -r app/build/outputs/apk/release/app-release.apk
```

## Signing

`keystore.properties` and `keystore/bolokhata-release.jks` were generated locally and are
**git-ignored**. Back both up: Android will only accept an update signed with the same key.
`keystore.properties` contains the store/key passwords.

Code minification (R8) is disabled in the release build type so the APK can be built on
low-memory machines. Enable `isMinifyEnabled`/`isShrinkResources` in `app/build.gradle.kts` before
a Play Store upload; the ProGuard rules for kotlinx.serialization are already in place.

If those files are absent, `assembleRelease` falls back to the debug key so the build never breaks —
that APK installs fine but cannot be updated on Play Store with a different key later.

## What is inside

| Area | Implementation |
| --- | --- |
| Voice | Android `SpeechRecognizer` (one-shot and hands-free restart), `TextToSpeech` replies |
| Parser | Kotlin port of `src/lib/parser.ts` + `numbers.ts` (amounts, units, corrections, clarify, undo) |
| Ledger | Kotlin port of `src/lib/graph.ts` (FIFO settlement, advances, bill status) |
| Storage | JSON file matching `bolokhata.graph.v1`, web backup import/export compatible |
| Contacts | System contact picker (no permission) plus optional `READ_CONTACTS` bulk import |
| Reminders | `wa.me` link / share sheet; phone dialer |
| AI assist | Optional, bring-your-own-key: Gemini, Groq, OpenRouter, any OpenAI-compatible endpoint |
| API keys | AES-GCM encrypted with an Android Keystore key, never logged or uploaded |
| Legal | In-app Privacy, Terms and Data safety, consent gate before onboarding |

## AI keys (optional)

The deterministic parser always runs first and works offline. AI is only used when the parser cannot
read a sentence. Settings → **AI assist** lets the shop choose:

| Provider | Default model | Notes |
| --- | --- | --- |
| Google Gemini | `gemini-2.0-flash` | free tier at <https://aistudio.google.com/apikey> |
| Groq | `llama-3.3-70b-versatile` | free tier at <https://console.groq.com/keys> |
| OpenRouter | `meta-llama/llama-3.3-70b-instruct:free` | free models at <https://openrouter.ai/keys> |
| OpenAI / compatible | `gpt-4o-mini` | paid; base URL is editable for self-hosted gateways |

Only the one sentence that was not understood is sent, never the ledger. Keys stay on the phone.

## Permissions

- `RECORD_AUDIO` — requested the first time the mic is used; only while listening.
- `READ_CONTACTS` — optional, requested only from Settings → Contacts.
- `INTERNET` — only the optional AI provider and links you tap.

Android backup/device-transfer is disabled, so the ledger and keys are not copied to a cloud backup.
Use **Settings → Share a backup** instead.

## Store checklist (if publishing)

- Target SDK 36 (required for new Play submissions in 2026) — already set.
- Data safety form: no data collected by the developer; data stored on device; contacts read only
  on user action; optional AI provider receives the typed sentence.
- Contacts permission declaration: core feature is adding a customer from the phonebook; the
  system picker path needs no permission, so the declaration can point at the optional bulk import.
- Provide the privacy policy URL from `PRIVACY.md` and keep the in-app copy in sync.
- The APK contains no ads, analytics or crash-reporting SDKs.

## Known limitations

- Speech recognition quality depends on the phone's speech service and installed language data.
  Typing and quick chips always work without any permission.
- Hinglish understanding is rule-based; unusual phrasing may need the AI fallback or a retype.
- This repository ships source + a locally signed APK; it is not uploaded to Play Store.

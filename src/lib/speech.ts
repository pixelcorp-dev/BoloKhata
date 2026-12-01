import { useCallback, useEffect, useRef, useState } from "react";
import { asrPreference, synthesizeSpeech, transcribeAudio, voiceConfig } from "./voice";
import { getLang, speechLang, t } from "./i18n";

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
};

type SpeechResultEvent = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};

function getRecognizer(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechSupported(): boolean {
  return getRecognizer() !== null;
}

/** MediaRecorder path — needed for the AssemblyAI fallback (and on browsers without Web Speech). */
export function recorderSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.MediaRecorder !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

interface DictationOptions {
  lang?: string;
  onFinal: (text: string) => void;
}

/**
 * Push-to-talk + continuous hands-free dictation.
 * Browser Web Speech API is the default; AssemblyAI (through the proxy) is used
 * when `VITE_ASR_PROVIDER=assemblyai`, or in `auto` mode when the browser has no
 * recognizer. Hands-free streaming stays on Web Speech.
 */
export function useDictation({ lang = speechLang(), onFinal }: DictationOptions) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const keepAlive = useRef(false);
  // Set while BoloKhata is speaking: an ending recognizer must not restart and
  // record the reply through the speaker.
  const paused = useRef(false);
  const restartTimer = useRef<number | null>(null);
  const finalRef = useRef(onFinal);
  finalRef.current = onFinal;

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const sessionRef = useRef(0);

  const clearTimer = () => {
    if (restartTimer.current !== null) {
      window.clearTimeout(restartTimer.current);
      restartTimer.current = null;
    }
  };

  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  /** Drops an in-flight MediaRecorder when switching capture modes. */
  const discardRecording = () => {
    const recorder = recorderRef.current;
    recorderRef.current = null;
    chunksRef.current = [];
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      try {
        recorder.stop();
      } catch {
        // ignore
      }
    }
    releaseStream();
  };

  const begin = useCallback(() => {
    // A pending hands-free restart must not race this call into two recognizers.
    clearTimer();
    paused.current = false;
    const Recognizer = getRecognizer();
    if (!Recognizer) {
      setError(t("speech.noRecognition"));
      return;
    }
    try {
      recRef.current?.abort();
    } catch {
      // ignore
    }

    const rec = new Recognizer();
    rec.lang = lang;
    // Hands-free keeps one streaming session open; push-to-talk ends after a sentence.
    rec.continuous = keepAlive.current;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      if (interimText) setInterim(interimText.trim());
      if (finalText.trim()) {
        setInterim("");
        finalRef.current(finalText.trim());
      }
    };

    rec.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        keepAlive.current = false;
        setError(t("speech.micBlocked"));
      } else if (event.error === "network") {
        // Restarting every 450 ms against a dead service would only spin.
        keepAlive.current = false;
        setError(t("speech.network"));
      } else if (event.error === "audio-capture") {
        keepAlive.current = false;
        setError(t("speech.micBlocked"));
      }
    };

    rec.onend = () => {
      setListening(false);
      setInterim("");
      if (keepAlive.current && !paused.current) {
        clearTimer();
        restartTimer.current = window.setTimeout(() => {
          if (keepAlive.current) begin();
        }, 450);
      }
    };

    try {
      rec.start();
      recRef.current = rec;
      setListening(true);
      setError(null);
    } catch {
      // start() throws if called twice; the running instance is kept.
    }
  }, [lang]);

  async function finishRecording(session: number): Promise<void> {
    releaseStream();
    const mime = recorderRef.current?.mimeType || "audio/webm";
    const blob = new Blob(chunksRef.current, { type: mime });
    chunksRef.current = [];
    recorderRef.current = null;
    setListening(false);
    if (blob.size === 0) {
      setError(t("speech.nothingRecorded"));
      return;
    }

    setBusy(true);
    try {
      const text = await transcribeAudio(blob);
      // A newer recording (or a reset) started while we were waiting: drop this result.
      if (session !== sessionRef.current) return;
      if (text) finalRef.current(text);
      else setError(t("speech.notUnderstood"));
    } catch (caught) {
      if (session !== sessionRef.current) return;
      // Provider detail belongs in the console, not in a shopkeeper's face.
      console.warn("[speech] transcription failed", caught);
      setError(t("speech.asrFailed"));
    } finally {
      if (session === sessionRef.current) setBusy(false);
    }
  }

  async function startRecording(session: number): Promise<void> {
    if (!recorderSupported()) {
      setError(t("speech.noRecording"));
      return;
    }
    // Switching capture modes: never leave the streaming recognizer on the mic.
    try {
      recRef.current?.abort();
    } catch {
      // ignore
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session !== sessionRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const preferred = "audio/webm;codecs=opus";
      const options =
        typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported(preferred)
          ? { mimeType: preferred }
          : undefined;
      const recorder = new MediaRecorder(stream, options);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        void finishRecording(session);
      };
      recorder.start();
      recorderRef.current = recorder;
      setListening(true);
      setError(null);
    } catch {
      setError(t("speech.micBlocked"));
    }
  }

  const start = useCallback(
    (handsFree = false) => {
      paused.current = false;
      clearTimer();
      // Never leave the mic recording while the other recognizer takes over.
      discardRecording();
      sessionRef.current += 1;
      const session = sessionRef.current;
      keepAlive.current = handsFree;

      // Hands-free needs an always-on streaming recognizer; the batch provider can't do that.
      if (handsFree) {
        begin();
        return;
      }

      void (async () => {
        const preference = asrPreference();
        if (preference === "browser") {
          begin();
          return;
        }
        if (preference === "assemblyai") {
          await startRecording(session);
          return;
        }
        if (speechSupported()) {
          begin();
          return;
        }
        const config = await voiceConfig();
        if (session !== sessionRef.current) return;
        if (config.asr) await startRecording(session);
        else begin();
      })();
    },
    [begin],
  );

  const stop = useCallback(() => {
    keepAlive.current = false;
    paused.current = false;
    clearTimer();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      // Finishing the capture keeps its session so the transcript is delivered.
      recorder.stop();
      return;
    }
    sessionRef.current += 1;
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }, []);

  /** Temporarily pause the mic (used while BoloKhata speaks, to avoid echo). */
  const pause = useCallback(() => {
    paused.current = true;
    clearTimer();
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }, []);

  const resume = useCallback(() => {
    if (keepAlive.current) begin();
  }, [begin]);

  useEffect(() => {
    return () => {
      keepAlive.current = false;
      paused.current = false;
      clearTimer();
      try {
        recRef.current?.abort();
      } catch {
        // ignore
      }
      // Drop an in-flight recording instead of transcribing after unmount.
      discardRecording();
    };
  }, []);

  return { listening, interim, error, busy, start, stop, pause, resume, setError };
}

const VOICE_HINTS: Record<string, string[]> = {
  hi: ["hi-in", "hi_in", "hindi", "hi"],
  en: ["en-in", "en_in", "english", "en"],
};

function pickVoice(): SpeechSynthesisVoice | null {
  if (!ttsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  for (const hint of VOICE_HINTS[getLang() === "en" ? "en" : "hi"]) {
    const found = voices.find((v) => v.lang.toLowerCase().startsWith(hint));
    if (found) return found;
  }
  return null;
}

let spokenToken = 0;
let currentAudio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;

function releaseAudio(): void {
  if (currentAudio) {
    currentAudio.onended = null;
    currentAudio.onerror = null;
    try {
      currentAudio.pause();
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
}

/** Offline fallback: the browser's own Hindi voice. */
function browserSpeak(text: string, onEnd: () => void): void {
  if (!ttsSupported()) {
    onEnd();
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = speechLang();
  utterance.rate = 1.02;
  utterance.pitch = 1;
  const voice = pickVoice();
  if (voice) utterance.voice = voice;

  let done = false;
  let guard: number | undefined;
  const finish = () => {
    if (done) return;
    done = true;
    if (guard !== undefined) window.clearTimeout(guard);
    onEnd();
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  // Chrome sometimes swallows onend (background tab, missing voice pack). Without
  // this guard, hands-free would stay paused after a silent reply and the mic
  // would look broken until the page was reloaded.
  guard = window.setTimeout(finish, Math.min(20_000, 2_500 + text.length * 90));
  try {
    synth.speak(utterance);
  } catch {
    finish();
  }
}

/**
 * Speaks a short Hinglish confirmation: Fish Audio through the proxy when a key
 * is configured, browser speechSynthesis otherwise (or if the request fails).
 */
export function speak(text: string, onEnd?: () => void): void {
  if (!text) {
    onEnd?.();
    return;
  }
  spokenToken += 1;
  const token = spokenToken;
  if (ttsSupported()) window.speechSynthesis.cancel();
  releaseAudio();

  const finish = () => {
    if (token === spokenToken) onEnd?.();
  };

  void (async () => {
    const config = await voiceConfig();
    if (token !== spokenToken) return;

    if (config.tts) {
      const blob = await synthesizeSpeech(text).catch(() => null);
      if (token !== spokenToken) return;
      if (blob) {
        const url = URL.createObjectURL(blob);
        currentUrl = url;
        const audio = new Audio(url);
        currentAudio = audio;
        audio.onended = () => {
          releaseAudio();
          finish();
        };
        audio.onerror = () => {
          releaseAudio();
          if (token === spokenToken) browserSpeak(text, finish);
        };
        try {
          await audio.play();
          return;
        } catch {
          releaseAudio();
        }
      }
    }

    if (token === spokenToken) browserSpeak(text, finish);
  })();
}

export function stopSpeaking(): void {
  spokenToken += 1;
  releaseAudio();
  if (ttsSupported()) window.speechSynthesis.cancel();
}

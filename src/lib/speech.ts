import { useCallback, useEffect, useRef, useState } from "react";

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

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

interface DictationOptions {
  lang?: string;
  onFinal: (text: string) => void;
  onError?: (message: string) => void;
}

/**
 * Push-to-talk + continuous hands-free dictation on top of the browser's
 * Web Speech API (hi-IN). No API key, no network service of our own.
 */
export function useDictation({ lang = "hi-IN", onFinal, onError }: DictationOptions) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const keepAlive = useRef(false);
  const restartTimer = useRef<number | null>(null);
  const finalRef = useRef(onFinal);
  const errorRef = useRef(onError);
  finalRef.current = onFinal;
  errorRef.current = onError;

  const clearTimer = () => {
    if (restartTimer.current !== null) {
      window.clearTimeout(restartTimer.current);
      restartTimer.current = null;
    }
  };

  const begin = useCallback(() => {
    const Recognizer = getRecognizer();
    if (!Recognizer) {
      setError("Is browser mein voice recognition nahi hai. Neeche type karke likh sakte hain.");
      return;
    }
    try {
      recRef.current?.abort();
    } catch {
      // ignore
    }

    const rec = new Recognizer();
    rec.lang = lang;
    rec.continuous = false;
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
        setError("Mic permission band hai. Browser settings mein allow kijiye.");
      } else if (event.error === "network") {
        setError("Voice service se connection nahi bana. Type karke likh sakte hain.");
      }
    };

    rec.onend = () => {
      setListening(false);
      setInterim("");
      if (keepAlive.current) {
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

  const start = useCallback(
    (handsFree = false) => {
      clearTimer();
      keepAlive.current = handsFree;
      begin();
    },
    [begin],
  );

  const stop = useCallback(() => {
    keepAlive.current = false;
    clearTimer();
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }, []);

  /** Temporarily pause the mic (used while BoloKhata speaks, to avoid echo). */
  const pause = useCallback(() => {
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
      clearTimer();
      try {
        recRef.current?.abort();
      } catch {
        // ignore
      }
    };
  }, []);

  return { listening, interim, error, start, stop, pause, resume, setError };
}

const HINDI_VOICE_HINTS = ["hi-in", "hi_in", "hindi", "hi"];

function pickVoice(): SpeechSynthesisVoice | null {
  if (!ttsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  for (const hint of HINDI_VOICE_HINTS) {
    const found = voices.find((v) => v.lang.toLowerCase().startsWith(hint));
    if (found) return found;
  }
  return null;
}

let spokenToken = 0;

/** Speaks a short Hinglish confirmation aloud. */
export function speak(text: string, onEnd?: () => void): void {
  if (!ttsSupported()) {
    onEnd?.();
    return;
  }
  const synth = window.speechSynthesis;
  spokenToken += 1;
  const token = spokenToken;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "hi-IN";
  utterance.rate = 1.02;
  utterance.pitch = 1;
  const voice = pickVoice();
  if (voice) utterance.voice = voice;

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    if (token === spokenToken) onEnd?.();
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  synth.speak(utterance);
}

export function stopSpeaking(): void {
  spokenToken += 1;
  if (ttsSupported()) window.speechSynthesis.cancel();
}

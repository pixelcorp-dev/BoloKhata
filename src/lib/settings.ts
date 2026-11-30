import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const THEME_KEY = "bolokhata.theme.v1";
const VOICE_KEY = "bolokhata.voice.v1";
const CONSENT_KEY = "bolokhata.consent.v1";

/** Bump when the policy text changes so the shopkeeper is asked again. */
export const CONSENT_VERSION = "2026-11-29";

function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function readVoice(): boolean {
  try {
    return localStorage.getItem(VOICE_KEY) !== "off";
  } catch {
    return true;
  }
}

function readConsent(): { at: number; version: string } | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: unknown; version?: unknown };
    if (typeof parsed.at !== "number" || typeof parsed.version !== "string") return null;
    return { at: parsed.at, version: parsed.version };
  } catch {
    return null;
  }
}

let theme: Theme = readTheme();
let voiceReplies = readVoice();
let consent = readConsent();

const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function applyTheme(next: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  // Keep the browser chrome in step with the app theme.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", next === "dark" ? "#08080a" : "#f3f3f4");
}

applyTheme(theme);

export function getTheme(): Theme {
  return theme;
}

export function setTheme(next: Theme): void {
  if (next === theme) return;
  theme = next;
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Blocked storage: the choice still applies for this session.
  }
  emit();
}

export function toggleTheme(): void {
  setTheme(theme === "dark" ? "light" : "dark");
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, getTheme);
}

export function getVoiceReplies(): boolean {
  return voiceReplies;
}

export function setVoiceReplies(enabled: boolean): void {
  if (enabled === voiceReplies) return;
  voiceReplies = enabled;
  try {
    localStorage.setItem(VOICE_KEY, enabled ? "on" : "off");
  } catch {
    // Session-only.
  }
  emit();
}

export function useVoiceReplies(): boolean {
  return useSyncExternalStore(subscribe, getVoiceReplies, getVoiceReplies);
}

export function getConsent(): { at: number; version: string } | null {
  return consent;
}

export function acceptConsent(): void {
  consent = { at: Date.now(), version: CONSENT_VERSION };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
  } catch {
    // Session-only.
  }
  emit();
}

export function consentCurrent(): boolean {
  return consent?.version === CONSENT_VERSION;
}

export function useConsent(): { at: number; version: string } | null {
  return useSyncExternalStore(subscribe, getConsent, getConsent);
}

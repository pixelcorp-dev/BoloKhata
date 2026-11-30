import { useEffect } from "react";
import { LANGUAGES, LANGUAGE_NAMES, t, useLang } from "../lib/i18n";
import { setTheme, setVoiceReplies, useConsent, useTheme, useVoiceReplies } from "../lib/settings";
import type { LegalTab } from "../lib/legal";

interface Props {
  open: boolean;
  onClose: () => void;
  onLegal: (tab: LegalTab) => void;
  onExport: () => void;
  onClear: () => void;
}

export function Settings({ open, onClose, onLegal, onExport, onClear }: Props) {
  const { lang, setLang } = useLang();
  const theme = useTheme();
  const voice = useVoiceReplies();
  const consent = useConsent();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="legal-backdrop settings-backdrop" role="presentation" onClick={onClose}>
      <div
        className="legal-sheet settings-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="settings-head">
          <div>
            <h2 id="settings-title">{t("settings.title")}</h2>
            <p>{t("settings.lede")}</p>
          </div>
          <button
            type="button"
            className="legal-close"
            onClick={onClose}
            aria-label={t("settings.close")}
          >
            ✕
          </button>
        </header>

        <div className="settings-body">
          <section className="settings-section">
            <h3>{t("settings.appearance")}</h3>
            <div className="seg" role="group" aria-label={t("settings.theme")}>
              <button
                type="button"
                className={`seg-btn ${theme === "light" ? "is-active" : ""}`}
                aria-pressed={theme === "light"}
                onClick={() => setTheme("light")}
              >
                <span aria-hidden="true">☀</span>
                {t("theme.light")}
              </button>
              <button
                type="button"
                className={`seg-btn ${theme === "dark" ? "is-active" : ""}`}
                aria-pressed={theme === "dark"}
                onClick={() => setTheme("dark")}
              >
                <span aria-hidden="true">☾</span>
                {t("theme.dark")}
              </button>
            </div>
          </section>

          <section className="settings-section">
            <h3>{t("settings.language")}</h3>
            <div className="seg" role="group" aria-label={t("lang.choose")}>
              {LANGUAGES.map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`seg-btn ${code === lang ? "is-active" : ""}`}
                  aria-pressed={code === lang}
                  onClick={() => setLang(code)}
                >
                  {LANGUAGE_NAMES[code]}
                </button>
              ))}
            </div>
          </section>

          <section className="settings-section">
            <h3>{t("settings.voice")}</h3>
            <label className={`switch settings-switch ${voice ? "is-on" : ""}`}>
              <input
                type="checkbox"
                checked={voice}
                onChange={(event) => setVoiceReplies(event.target.checked)}
              />
              <span className="switch-track" aria-hidden="true">
                <span className="switch-knob" />
              </span>
              <span className="switch-text">
                {t("settings.voiceOn")}
                <small>{t("settings.voiceNote")}</small>
              </span>
            </label>
          </section>

          <section className="settings-section">
            <h3>{t("settings.data")}</h3>
            <div className="settings-actions">
              <button type="button" className="settings-btn" onClick={onExport}>
                <span aria-hidden="true">↓</span>
                {t("settings.export")}
              </button>
              <button type="button" className="settings-btn settings-btn--danger" onClick={onClear}>
                {t("settings.clear")}
              </button>
            </div>
            <p className="settings-note">{t("settings.exportNote")}</p>
            <p className="settings-note">{t("settings.clearNote")}</p>
          </section>

          <section className="settings-section">
            <h3>{t("settings.legal")}</h3>
            <div className="settings-legal">
              <button type="button" onClick={() => onLegal("privacy")}>
                {t("legal.privacy")}
              </button>
              <button type="button" onClick={() => onLegal("terms")}>
                {t("legal.terms")}
              </button>
              <button type="button" onClick={() => onLegal("safety")}>
                {t("legal.safety")}
              </button>
            </div>
            <p className="settings-note">
              {consent
                ? t("settings.consentAt", {
                    date: new Date(consent.at).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }),
                  })
                : t("settings.consentNone")}
            </p>
          </section>

          <p className="settings-about">{t("settings.about")}</p>
        </div>
      </div>
    </div>
  );
}

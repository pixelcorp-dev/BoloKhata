import { useState } from "react";
import { t } from "../lib/i18n";

export interface QuickChip {
  label: string;
  text: string;
}

interface Props {
  listening: boolean;
  interim: string;
  handsFree: boolean;
  supported: boolean;
  handsFreeSupported: boolean;
  busy: boolean;
  error: string | null;
  pendingQuestion: string | null;
  undo: { seconds: number; onUndo: () => void } | null;
  chips: QuickChip[];
  onTalk: () => void;
  onHandsFree: (value: boolean) => void;
  onSubmitText: (text: string) => void;
  onCancelPending: () => void;
}

export function Composer({
  listening,
  interim,
  handsFree,
  supported,
  handsFreeSupported,
  busy,
  error,
  pendingQuestion,
  undo,
  chips,
  onTalk,
  onHandsFree,
  onSubmitText,
  onCancelPending,
}: Props) {
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");

  return (
    <div className="composer">
      {undo ? (
        <div className="undo-wrap">
          <button type="button" className="undo-pill" onClick={undo.onUndo}>
            <span className="undo-icon" aria-hidden="true">
              ↺
            </span>
            {t("composer.undo")}
            <span className="undo-count">{undo.seconds}s</span>
          </button>
        </div>
      ) : null}

      {pendingQuestion ? (
        <div className="pending-bar">
          <span>{pendingQuestion}</span>
          <button type="button" onClick={onCancelPending}>
            {t("composer.dismiss")}
          </button>
        </div>
      ) : null}

      {interim ? <div className="interim">“{interim}”</div> : null}

      <div className="composer-row">
        <button
          type="button"
          className={`talk ${listening ? "is-live" : ""}`}
          onClick={onTalk}
          // Without a recognizer or recorder the button cannot work; the note below explains typing.
          disabled={busy || !supported}
          aria-busy={busy}
          aria-label={listening ? t("composer.talkStop") : t("composer.talkStart")}
        >
          <span className="talk-ring" aria-hidden="true" />
          <MicIcon />
          <span className="talk-label">
            {listening
              ? t("composer.listening")
              : busy
                ? t("composer.saving")
                : t("composer.talk")}
          </span>
        </button>

        <div className="composer-side">
          <label className={`switch ${handsFree ? "is-on" : ""}`}>
            <input
              type="checkbox"
              checked={handsFree}
              disabled={!handsFreeSupported}
              onChange={(event) => onHandsFree(event.target.checked)}
            />
            <span className="switch-track" aria-hidden="true">
              <span className="switch-knob" />
            </span>
            <span className="switch-text">
              {t("composer.handsFree")}
              <small>{t("composer.rush")}</small>
            </span>
          </label>

          <button
            type="button"
            className="type-toggle"
            aria-expanded={typing}
            onClick={() => setTyping((v) => !v)}
          >
            {typing ? t("composer.close") : t("composer.type")}
          </button>
        </div>
      </div>

      {!supported ? <p className="composer-note">{t("composer.noMic")}</p> : null}
      {error ? <p className="composer-error">{error}</p> : null}

      {typing ? (
        <form
          className="type-form"
          onSubmit={(event) => {
            event.preventDefault();
            const text = draft.trim();
            if (!text) return;
            setDraft("");
            onSubmitText(text);
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("composer.placeholder")}
            aria-label={t("composer.inputAria")}
          />
          <button type="submit">{t("composer.submit")}</button>
        </form>
      ) : null}

      <div className="chips">
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            className="chip"
            onClick={() => onSubmitText(chip.text)}
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true" focusable="false">
      <rect x="9" y="2.5" width="6" height="11" rx="3" fill="currentColor" />
      <path
        d="M5.5 11.5a6.5 6.5 0 0 0 13 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M12 18v3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

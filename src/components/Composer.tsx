import { useState } from "react";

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
            Pichli entry hatao
            <span className="undo-count">{undo.seconds}s</span>
          </button>
        </div>
      ) : null}

      {pendingQuestion ? (
        <div className="pending-bar">
          <span>{pendingQuestion}</span>
          <button type="button" onClick={onCancelPending}>
            Chhodo
          </button>
        </div>
      ) : null}

      {interim ? <div className="interim">“{interim}”</div> : null}

      <div className="composer-row">
        <button
          type="button"
          className={`talk ${listening ? "is-live" : ""}`}
          onClick={onTalk}
          disabled={busy}
          aria-busy={busy}
          aria-label={listening ? "Sunna band karo" : "Bolna shuru karo"}
        >
          <span className="talk-ring" aria-hidden="true" />
          <MicIcon />
          <span className="talk-label">
            {listening ? "Sun raha hoon…" : busy ? "Likh raha hoon…" : "Bol"}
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
              Hands-free
              <small>rush mode</small>
            </span>
          </label>

          <button
            type="button"
            className="type-toggle"
            aria-expanded={typing}
            onClick={() => setTyping((v) => !v)}
          >
            {typing ? "Band karo" : "Type karke likho"}
          </button>
        </div>
      </div>

      {!supported ? (
        <p className="composer-note">
          Is browser mein mic support nahi hai. Neeche se type karke ya quick button se likh
          sakte hain.
        </p>
      ) : null}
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
            placeholder="Jaise: Sunita didi ka 250 jama kar lo"
            aria-label="Hinglish entry type kijiye"
          />
          <button type="submit">Likho</button>
        </form>
      ) : null}

      <div className="chips" role="list">
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            role="listitem"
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

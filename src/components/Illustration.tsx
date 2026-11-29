export type IllustrationKind = "ledger" | "restock" | "history" | "voice";

/** Small decorative art for empty states and settings. Purely presentational. */
export function Illustration({ kind }: { kind: IllustrationKind }) {
  return (
    <svg className="illustration" viewBox="0 0 160 96" aria-hidden="true" focusable="false">
      <ellipse cx="80" cy="86" rx="52" ry="6" fill="var(--illus-shadow)" />
      {kind === "ledger" ? <LedgerArt /> : null}
      {kind === "restock" ? <RestockArt /> : null}
      {kind === "history" ? <HistoryArt /> : null}
      {kind === "voice" ? <VoiceArt /> : null}
    </svg>
  );
}

function LedgerArt() {
  return (
    <>
      <rect x="38" y="18" width="84" height="60" rx="10" fill="var(--illus-paper)" stroke="var(--illus-line)" strokeWidth="2" />
      <rect x="38" y="18" width="84" height="14" rx="7" fill="var(--illus-green)" />
      <g stroke="var(--illus-line)" strokeWidth="2" strokeLinecap="round">
        <path d="M52 44h34M52 54h44M52 64h26" />
      </g>
      <circle cx="114" cy="63" r="13" fill="var(--illus-amber)" />
      <text x="114" y="68" textAnchor="middle" fontSize="13" fontWeight="700" fill="#3a2a05">
        ₹
      </text>
      <circle cx="48" cy="25" r="3" fill="var(--illus-indigo)" />
    </>
  );
}

function RestockArt() {
  return (
    <>
      <rect x="34" y="42" width="40" height="34" rx="6" fill="var(--illus-amber)" />
      <rect x="34" y="42" width="40" height="9" rx="4" fill="var(--illus-amber-deep)" />
      <path d="M54 42v34" stroke="var(--illus-paper)" strokeWidth="2" opacity="0.6" />
      <rect x="82" y="30" width="44" height="46" rx="7" fill="var(--illus-green)" />
      <rect x="82" y="30" width="44" height="10" rx="5" fill="var(--illus-green-deep)" />
      <path d="M104 30v46" stroke="var(--illus-paper)" strokeWidth="2" opacity="0.55" />
      <circle cx="120" cy="20" r="8" fill="var(--illus-indigo)" />
      <path d="M116 20l3 3 5-6" stroke="var(--illus-paper)" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  );
}

function HistoryArt() {
  return (
    <>
      <rect x="44" y="14" width="72" height="72" rx="10" fill="var(--illus-paper)" stroke="var(--illus-line)" strokeWidth="2" />
      <g strokeLinecap="round" strokeWidth="3">
        <path d="M60 34h40" stroke="var(--illus-green)" />
        <path d="M60 48h40" stroke="var(--illus-indigo)" />
        <path d="M60 62h28" stroke="var(--illus-amber)" />
      </g>
      <circle cx="52" cy="34" r="3" fill="var(--illus-green)" />
      <circle cx="52" cy="48" r="3" fill="var(--illus-indigo)" />
      <circle cx="52" cy="62" r="3" fill="var(--illus-amber)" />
    </>
  );
}

function VoiceArt() {
  return (
    <>
      <circle cx="80" cy="44" r="30" fill="var(--illus-green-soft)" />
      <rect x="73" y="26" width="14" height="26" rx="7" fill="var(--illus-ink)" />
      <path d="M64 45a16 16 0 0 0 32 0" fill="none" stroke="var(--illus-ink)" strokeWidth="3" strokeLinecap="round" />
      <path d="M80 61v7" stroke="var(--illus-ink)" strokeWidth="3" strokeLinecap="round" />
      <g fill="var(--illus-green)">
        <rect x="118" y="34" width="4" height="14" rx="2" />
        <rect x="126" y="28" width="4" height="26" rx="2" />
        <rect x="134" y="36" width="4" height="10" rx="2" />
      </g>
      <circle cx="42" cy="30" r="5" fill="var(--illus-amber)" />
    </>
  );
}

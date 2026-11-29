import type { LegalTab } from "../lib/legal";

interface Props {
  onStart: () => void;
  onLegal: (tab: LegalTab) => void;
}

export function Welcome({ onStart, onLegal }: Props) {
  return (
    <div className="welcome">
      <div className="welcome-glow" aria-hidden="true" />

      <header className="welcome-brand">
        <span className="brand-mark" aria-hidden="true">
          <span className="brand-dot" />
          <span className="brand-bars">
            <i />
            <i />
            <i />
          </span>
        </span>
        <span className="brand-text">
          <span className="brand-name">BoloKhata</span>
          <span className="brand-tag">Bolo, likh do.</span>
        </span>
      </header>

      <div className="welcome-copy">
        <span className="welcome-eyebrow">Kirana ka voice khaata</span>
        <h1>
          Bol kar likho,
          <br />
          hisaab <em>yaad</em> rahe.
        </h1>
        <p>
          Udhaar, jama aur restock — ek hi jagah, bas bol kar. Aapka data sirf aapke phone mein
          rehta hai.
        </p>
      </div>

      <HeroIllustration />

      <ul className="welcome-points">
        <li>
          <span className="point-dot point-dot--green" aria-hidden="true" />
          <span>
            <strong>Bolo, entry ho gayi</strong>
            <small>“Ramesh ke khaate mein 140 doodh likho”</small>
          </span>
        </li>
        <li>
          <span className="point-dot point-dot--indigo" aria-hidden="true" />
          <span>
            <strong>Har bill ka status</strong>
            <small>Paid, aadha paid, yaa baaki — apne aap.</small>
          </span>
        </li>
        <li>
          <span className="point-dot point-dot--amber" aria-hidden="true" />
          <span>
            <strong>WhatsApp reminder</strong>
            <small>Ek tap mein taiyaar message.</small>
          </span>
        </li>
      </ul>

      <div className="welcome-actions">
        <button type="button" className="welcome-cta" onClick={onStart}>
          Shuru kijiye
          <span aria-hidden="true">→</span>
        </button>

        <p className="welcome-note">
          Mic ki permission agle step par maangi jayegi. Aap kabhi bhi band kar sakte hain.
        </p>

        <nav className="welcome-legal" aria-label="Legal">
          <button type="button" onClick={() => onLegal("privacy")}>
            Privacy
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => onLegal("terms")}>
            Terms
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => onLegal("safety")}>
            Data safety
          </button>
        </nav>
      </div>
    </div>
  );
}

function HeroIllustration() {
  return (
    <svg
      className="welcome-art"
      viewBox="0 0 360 240"
      role="img"
      aria-label="Dukaan counter, mic bubble aur paise ka hisaab"
    >
      <ellipse cx="180" cy="216" rx="138" ry="13" fill="#1b1b20" />

      {/* shop */}
      <rect x="66" y="82" width="152" height="124" rx="16" fill="#f7f7f8" />
      <path d="M58 82h168l16 30H42z" fill="#12c22b" />
      <g fill="#0a0a0b" opacity="0.16">
        <rect x="86" y="82" width="16" height="30" />
        <rect x="122" y="82" width="16" height="30" />
        <rect x="158" y="82" width="16" height="30" />
        <rect x="194" y="82" width="16" height="30" />
      </g>
      <rect x="84" y="126" width="56" height="48" rx="10" fill="#e9f9ec" stroke="#12c22b" strokeWidth="2" />
      <circle cx="100" cy="150" r="7" fill="#e8862b" />
      <rect x="112" y="142" width="16" height="22" rx="4" fill="#5c6392" />
      <rect x="96" y="162" width="34" height="5" rx="2.5" fill="#c9ead0" />

      {/* counter */}
      <rect x="150" y="132" width="56" height="8" rx="4" fill="#e8862b" />
      <rect x="156" y="140" width="44" height="46" rx="8" fill="#ececee" />
      <rect x="164" y="150" width="28" height="4" rx="2" fill="#c9c9cf" />
      <rect x="164" y="160" width="20" height="4" rx="2" fill="#c9c9cf" />

      {/* speech bubble + waveform */}
      <rect x="214" y="30" width="124" height="70" rx="20" fill="#101014" stroke="#33333b" strokeWidth="1.5" />
      <path d="M246 100l-6 17 23-17z" fill="#101014" />
      <g fill="#12c22b">
        <rect x="232" y="56" width="5" height="18" rx="2.5" />
        <rect x="242" y="48" width="5" height="34" rx="2.5" />
        <rect x="252" y="60" width="5" height="12" rx="2.5" />
      </g>
      <g fill="#f7f7f8">
        <rect x="266" y="52" width="5" height="26" rx="2.5" />
        <rect x="276" y="58" width="5" height="14" rx="2.5" />
        <rect x="286" y="46" width="5" height="38" rx="2.5" />
        <rect x="296" y="56" width="5" height="18" rx="2.5" />
        <rect x="306" y="62" width="5" height="8" rx="2.5" />
      </g>
      <circle cx="322" cy="38" r="5" fill="#e8862b" />

      {/* coin */}
      <circle cx="286" cy="156" r="21" fill="#f2c14e" />
      <circle cx="286" cy="156" r="21" fill="none" stroke="#d9a72f" strokeWidth="2" />
      <text
        x="286"
        y="163"
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="18"
        fontWeight="700"
        fill="#3a2a05"
      >
        ₹
      </text>

      {/* graph nodes */}
      <g stroke="#5c6392" strokeWidth="2.5" fill="none">
        <path d="M252 196h34" />
        <path d="M300 194l-8-16" />
        <path d="M300 198l14 12" />
      </g>
      <circle cx="236" cy="196" r="11" fill="#5c6392" />
      <text
        x="236"
        y="200"
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="10"
        fontWeight="700"
        fill="#f7f7f8"
      >
        R
      </text>
      <circle cx="296" cy="176" r="8" fill="#12c22b" />
      <circle cx="316" cy="212" r="8" fill="#e8862b" />
    </svg>
  );
}

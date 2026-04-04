export function BuntingBanner() {
  return (
    <div className="w-full flex justify-center overflow-hidden pb-2" aria-hidden>
      <svg
        viewBox="0 0 520 72"
        className="w-full max-w-[640px] h-[72px] drop-shadow-sm"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 8 Q 130 28 260 8 T 520 8"
          stroke="var(--border)"
          strokeWidth="2"
          fill="none"
        />
        <g transform="translate(24, 6)">
          <polygon
            points="0,0 36,0 18,44"
            fill="var(--tier-a)"
            stroke="var(--text)"
            strokeWidth="1"
            strokeOpacity="0.12"
          />
          <polygon
            points="52,2 88,2 70,46"
            fill="var(--tier-b)"
            stroke="var(--text)"
            strokeWidth="1"
            strokeOpacity="0.12"
          />
          <polygon
            points="104,0 140,0 122,44"
            fill="var(--tier-c)"
            stroke="var(--text)"
            strokeWidth="1"
            strokeOpacity="0.12"
          />
          <polygon
            points="156,2 192,2 174,46"
            fill="var(--cta)"
            stroke="var(--text)"
            strokeWidth="1"
            strokeOpacity="0.12"
          />
          <polygon
            points="208,0 244,0 226,44"
            fill="var(--tier-a)"
            stroke="var(--text)"
            strokeWidth="1"
            strokeOpacity="0.12"
          />
          <polygon
            points="260,2 296,2 278,46"
            fill="var(--tier-b)"
            stroke="var(--text)"
            strokeWidth="1"
            strokeOpacity="0.12"
          />
          <polygon
            points="312,0 348,0 330,44"
            fill="var(--tier-c)"
            stroke="var(--text)"
            strokeWidth="1"
            strokeOpacity="0.12"
          />
          <polygon
            points="364,2 400,2 382,46"
            fill="var(--cta)"
            stroke="var(--text)"
            strokeWidth="1"
            strokeOpacity="0.12"
          />
          <polygon
            points="416,0 452,0 434,44"
            fill="var(--tier-a)"
            stroke="var(--text)"
            strokeWidth="1"
            strokeOpacity="0.12"
          />
        </g>
      </svg>
    </div>
  );
}

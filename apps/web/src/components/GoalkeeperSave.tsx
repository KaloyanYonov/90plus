interface GoalkeeperSaveProps {
  className?: string;
}

function GoalkeeperSave({ className = "" }: GoalkeeperSaveProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 150"
      className={`gk-save ${className}`}
    >
      <defs>
        <pattern
          id="gk-net"
          width="13"
          height="13"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M13 0H0v13"
            fill="none"
            strokeWidth="1"
            className="stroke-line"
          />
        </pattern>
      </defs>

      <rect
        x="26"
        y="22"
        width="208"
        height="106"
        fill="url(#gk-net)"
        opacity="0.6"
      />
      <path
        d="M26 128V22h208v106"
        fill="none"
        strokeWidth="4"
        strokeLinejoin="round"
        className="stroke-midnight-soft"
      />
      <path
        d="M6 128h248"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-pitch-800"
      />
      <path
        d="M74 128c14 12 98 12 112 0"
        fill="none"
        strokeWidth="2"
        opacity="0.7"
        className="stroke-pitch-800"
      />

      <g className="gk-save-ball">
        <circle cx="136" cy="46" r="11" className="fill-ink" />
        <polygon
          points="136,41.4 140.37,44.58 138.7,49.72 133.3,49.72 131.63,44.58"
          className="fill-midnight"
        />
        <path
          d="M136 41.4 136 36M140.37 44.58 145.51 42.91M138.7 49.72 141.88 54.09M133.3 49.72 130.12 54.09M131.63 44.58 126.49 42.91"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="stroke-midnight"
        />
      </g>

      <g transform="translate(110 58)">
        <g className="gk-save-glove" strokeWidth="1.5" strokeLinejoin="round">
          <rect
            x="6"
            y="45"
            width="33"
            height="10"
            rx="4"
            className="fill-pitch-700 stroke-pitch-900"
          />
          <rect
            x="-10"
            y="21"
            width="20"
            height="12.5"
            rx="6.25"
            transform="rotate(-28 0 27)"
            className="fill-pitch-400 stroke-pitch-900"
          />
          <rect
            x="4"
            y="3"
            width="9"
            height="30"
            rx="4.5"
            className="fill-pitch-400 stroke-pitch-900"
          />
          <rect
            x="14"
            y="-3"
            width="9"
            height="36"
            rx="4.5"
            className="fill-pitch-400 stroke-pitch-900"
          />
          <rect
            x="24"
            y="-1"
            width="9"
            height="34"
            rx="4.5"
            className="fill-pitch-400 stroke-pitch-900"
          />
          <rect
            x="34"
            y="8"
            width="8.5"
            height="25"
            rx="4.25"
            className="fill-pitch-400 stroke-pitch-900"
          />
          <rect
            x="2"
            y="20"
            width="41"
            height="27"
            rx="10"
            className="fill-pitch-400 stroke-pitch-900"
          />
          <rect
            x="8"
            y="25"
            width="29"
            height="17"
            rx="8"
            className="fill-pitch-100"
          />
        </g>
      </g>

      <circle
        cx="134"
        cy="56"
        r="13"
        fill="none"
        strokeWidth="2.5"
        className="gk-save-flash stroke-pitch-300"
      />
    </svg>
  );
}

export default GoalkeeperSave;

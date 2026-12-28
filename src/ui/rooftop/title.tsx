// Condensed lettering drawn on a common sign painter's grid.
export function Wordmark() {
  return (
    <h1 id="game-title" aria-label="Kings of Kala">
      <svg viewBox="0 0 316 218" aria-hidden="true">
        <defs>
          <linearGradient id="brass" x2="0" y2="1">
            <stop stopColor="#ffdf82" />
            <stop offset=".65" stopColor="#ffb73e" />
            <stop offset="1" stopColor="#f68d25" />
          </linearGradient>
          <path
            id="king-k"
            d="M0 0H18V29L34 0H54L34 34 54 76H33L21 49 18 55V76H0Z"
          />
          <path
            id="kala-a"
            fillRule="evenodd"
            d="M0 76 11 0H44L55 76H35L33 62H22L20 76ZM23 48H32L28 13H27Z"
          />
        </defs>
        <g transform="translate(24 43) skewY(-4) skewX(-6)">
          <path
            fill="#ffc558"
            d="M98 -13 4 -8 98 -9ZM181 -13 280 -8 181 -9ZM113 -11 106 -31 126 -22 139 -33 151 -22 172 -31 164 -11ZM114 -8H164L163 -5H115Z"
          />
          <g fill="#fff3d9">
            <use href="#king-k" />
            <path d="M57 0H76V76H57ZM81 0H99L117 39V0H134V76H117L98 36V76H81Z" />
            <path d="M148 0H180L190 10V25H172V15H158V61H172V47H165V33H190V76H177L175 71 170 76H148L139 67V9Z" />
            <path d="M204 0H235L244 9V24H226V15H213V27L244 41V67L235 76H204L195 67V51H213V61H226V50L195 36V9Z" />
          </g>
          <g fill="#ffcf69">
            <path
              d="M250 0H292V5H250ZM250 71H292V76H250ZM250 17L255 12H266L271 17V59L266 64H255L250 59ZM258 21V55H263V21Z"
              fillRule="evenodd"
            />
            <path d="M274 12H292V21H282V34H290V42H282V64H274Z" />
          </g>
          <g fill="url(#brass)" transform="translate(0 82) scale(1.35 1.21)">
            <use href="#king-k" />
            <use href="#kala-a" x="54" />
            <path d="M112 0H132V59H161L158 76H112Z" />
            <use href="#kala-a" x="161" />
          </g>
        </g>
      </svg>
    </h1>
  );
}

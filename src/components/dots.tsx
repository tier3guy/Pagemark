import { useId } from "react";
export function Dots({ kind }: { kind: "paper" | "score" | "circle" | "word" }) {
  const pattern = useId().replaceAll(":", "") + "p";
  const word = kind === "word",
    circle = kind === "circle";
  const w = word ? 177 : circle ? 47 : 70,
    h = word ? 27 : circle ? 47 : 48;
  return (
    <svg className={"dots " + kind} aria-hidden viewBox={"0 0 " + w + " " + h} fill="none">
      <defs>
        <pattern id={pattern} width="1" height="1" patternUnits="userSpaceOnUse">
          <circle cx=".5" cy=".5" r=".354" fill="currentColor" />
        </pattern>
        <pattern id={pattern + "r"} width="1" height="1" patternUnits="userSpaceOnUse">
          <circle cx=".5" cy=".5" r=".344" stroke="currentColor" strokeWidth=".085" />
        </pattern>
      </defs>
      {word ? (
        <g style={{ font: "700 33px Geist,Arial,sans-serif", letterSpacing: "-1px" }}>
          <text
            x="0"
            y="19"
            textLength="94"
            lengthAdjust="spacingAndGlyphs"
            fill={"url(#" + pattern + "r)"}
            opacity=".72"
          >
            page
          </text>
          <text
            x="95"
            y="19"
            textLength="82"
            lengthAdjust="spacingAndGlyphs"
            fill={"url(#" + pattern + ")"}
          >
            mark
          </text>
        </g>
      ) : circle ? (
        <g fill={"url(#" + pattern + ")"} fillRule="evenodd">
          <path d="M23.5,1a22.5,22.5 0 1,0 .01,0 M10,24L14,20L21,27L34,13L38,17L21,35Z" />
        </g>
      ) : (
        <>
          <g stroke={"url(#" + pattern + "r)"} opacity=".28" strokeWidth="1">
            <rect x="1.5" y="1.5" width="67" height="45" rx="1" />
          </g>
          <g stroke={"url(#" + pattern + ")"} strokeWidth="1">
            {kind === "paper" ? (
              <>
                <path d="M6.5 7.5H63.5V40.5H6.5Z M6.5 13.5H63.5 M44.5 13.5V40.5" />
                <path
                  d="M9 10.5H13 M15 10.5H18 M49 10.5H61 M11 18.5H38 M11 21.5H31"
                  strokeWidth="2"
                />
                <path d="M11 26.5H14V29.5H11ZM11 33.5H14V36.5H11ZM27 26.5H30V29.5H27ZM27 33.5H30V36.5H27Z" />
                <path
                  d="M16 28.5H22M16 35.5H22M32 28.5H39M32 35.5H39 M48 33.5H60"
                  strokeWidth="2"
                />
                <circle cx="54.5" cy="23.5" r="6" />
                <path d="M54.5 19V24L57 25.5" strokeWidth="1.5" />
              </>
            ) : (
              <>
                <rect x="6.5" y="7.5" width="57" height="33" />
                <circle cx="22" cy="24" r="10" strokeWidth="4" opacity=".18" />
                <path d="M22 14A10 10 0 1 1 12 24" strokeWidth="4" />
                <path d="M17 24L21 28L27 20" strokeWidth="2" />
                <path
                  d="M39 14.5H58M39 20.5H58M39 26.5H58M39 32.5H58"
                  strokeWidth="3"
                  opacity=".21"
                />
                <path d="M39 14.5H57M39 20.5H49M39 26.5H54M39 32.5H46" strokeWidth="3" />
              </>
            )}
          </g>
        </>
      )}
    </svg>
  );
}

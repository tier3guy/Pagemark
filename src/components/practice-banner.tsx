import { I } from "./icons";
import { Button } from "./ui/button";
import { count, order, questions, playable } from "@/lib/engine";

// The two edges of each ribbon are cubic curves. Interpolate between their
// control points to keep the individual contour lines crisp at any density.
function ribbon(a: number[], b: number[], steps: number) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const coords = a.map((v, j) => (v + ((b[j] - v) * i) / steps).toFixed(1));
    return "M" + coords.slice(0, 2).join(" ") + " C" + coords.slice(2).join(" ");
  }).join(" ");
}
const wide = ribbon(
  [-15, 205, 165, 259, 157, -40, 374, 64, 500, 124, 537, 237, 745, 78],
  [-15, 207, 162, 342, 235, 105, 355, 105, 459, 105, 522, -33, 755, -107],
  45,
);
const fold = ribbon(
  [112, 280, 220, 175, 309, 277, 432, 78, 508, -45, 545, -32, 743, 37],
  [97, 297, 180, 220, 374, 132, 447, 140, 574, 154, 625, 130, 744, -80],
  38,
);
const edge = ribbon(
  [350, 312, 445, 96, 560, 388, 754, 40],
  [341, 324, 512, 168, 530, 246, 760, 9],
  19,
);
function Contours() {
  return (
    <svg
      aria-hidden="true"
      className="contours"
      viewBox="0 0 700 210"
      preserveAspectRatio="none"
      fill="none"
    >
      <defs>
        <linearGradient id="pm-wave-a" x1="0" x2="1" y1="0.5" y2="0.5">
          <stop stopColor="#7284FC" stopOpacity="0" />
          <stop offset=".24" stopColor="#6171F5" stopOpacity=".65" />
          <stop offset=".52" stopColor="#978CFF" />
          <stop offset=".74" stopColor="#6353FC" />
          <stop offset="1" stopColor="#7A6BFF" stopOpacity=".37" />
        </linearGradient>
        <linearGradient id="pm-wave-b" x1="0" x2="1" y1="1" y2="0">
          <stop stopColor="#6F48FC" stopOpacity=".05" />
          <stop offset=".38" stopColor="#7C6BFF" />
          <stop offset=".78" stopColor="#65CAFF" />
          <stop offset="1" stopColor="#778BFF" stopOpacity=".45" />
        </linearGradient>
      </defs>
      <path stroke="url(#pm-wave-a)" strokeWidth=".95" d={wide} />
      <path stroke="url(#pm-wave-b)" strokeWidth=".86" opacity=".88" d={fold} />
      <path stroke="#7577FC" opacity=".6" strokeWidth=".76" d={edge} />
    </svg>
  );
}
export function PracticeBanner({
  resume,
  done,
  challenge,
}: {
  resume?: () => void;
  done: boolean;
  challenge: () => void;
}) {
  return (
    <section className="hero" aria-labelledby="practice-heading">
      <Contours />
      <div className="copy">
        <h1 id="practice-heading">SSC CGL Practice</h1>
        <p className="bank-stats">
          <span>{count(order.length, "subject")}</span>
          <span>{count(playable.length, "topic")}</span>
          <span>{count(questions.length, "question")}</span>
        </p>
        <Button variant="outline" className="daily" onClick={resume || challenge}>
          <I name={resume ? "play" : done ? "correct" : "calendar"} />
          {resume ? "Resume session" : done ? "Replay daily challenge" : "Daily challenge"}
          {!resume && <span>10 min</span>}
        </Button>
      </div>
    </section>
  );
}

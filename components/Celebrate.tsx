import type { CSSProperties } from "react";

const PIECES = 44;
const COLORS = ["var(--green)", "var(--brick)", "#e2b04f", "#8fae98", "#dfa996"];

/** 모든 단계에서 업체를 골랐을 때 잠깐 보이는 축하. 누르는 것을 막지 않고 저절로 사라진다. */
export function Celebrate({ steps }: { steps: number }) {
  return (
    <div className="celebrate">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: PIECES }, (_, i) => (
          <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--drift": `${((i * 53) % 25) - 12}vw`, "--turn": `${((i * 97) % 900) + 360}deg`, "--wait": `${(i * 29) % 500}ms`, background: COLORS[i % COLORS.length] } as CSSProperties} />
        ))}
      </div>
      <p>
        <strong>코스 완주!</strong> {steps}단계를 모두 골랐어요
      </p>
    </div>
  );
}

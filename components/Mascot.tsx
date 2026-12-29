import type { ReactNode } from "react";

const props: Record<string, ReactNode> = {
  moving: <><rect x="92" y="62" width="24" height="20" rx="2" fill="#cdb595" /><rect x="101" y="62" width="6" height="20" fill="#fffaf0" /></>,
  wedding: <><path d="M97 74h14l-7 16Z" fill="#8fae98" /><circle cx="98" cy="70" r="6" fill="#dfa996" /><circle cx="110" cy="70" r="6" fill="#fffaf0" /><circle cx="104" cy="64" r="6" fill="#e2b04f" /></>,
  baby: <><rect x="98" y="66" width="13" height="20" rx="4" fill="#fffaf0" /><rect x="98" y="74" width="13" height="12" rx="4" fill="#b9d3d6" /><rect x="100" y="61" width="9" height="6" rx="2" fill="#dfa996" /></>,
  pet: <g fill="#e2b04f"><ellipse cx="104" cy="78" rx="8" ry="6.500" /><circle cx="95" cy="70" r="3.500" /><circle cx="101" cy="65" r="3.500" /><circle cx="108" cy="65" r="3.500" /><circle cx="114" cy="70" r="3.500" /></g>,
};

/** 직접 그린 집 캐릭터. 몸을 흔들고 손을 흔들고 눈을 깜빡인다. 움직임은 CSS에 있다. */
export function Mascot({ course }: { course: string }) {
  return (
    <svg className="mascot" viewBox="0 0 128 128" width="112" height="112" aria-hidden="true">
      <ellipse className="shade" cx="62" cy="121" rx="34" ry="4" fill="rgb(0 0 0 / .28)" />
      <g className="body">
        <path d="M50 104v13M74 104v13" stroke="#dfa996" strokeWidth="6" strokeLinecap="round" />
        <path className="wave" d="M32 82C20 78 15 68 14 56" fill="none" stroke="#dfa996" strokeWidth="6" strokeLinecap="round" />
        <path d="M92 84c6 2 8 0 11-3" fill="none" stroke="#dfa996" strokeWidth="6" strokeLinecap="round" />
        <rect x="80" y="20" width="10" height="20" rx="2" fill="#dfa996" />
        <rect x="30" y="50" width="64" height="58" rx="10" fill="#fffaf0" />
        <path d="M20 56 57 22q5-4 10 0l37 34q3 4-3 5H23q-6-1-3-5Z" fill="#c4573f" />
        <g className="eyes" fill="#20221f">
          <circle cx="51" cy="77" r="4" />
          <circle cx="73" cy="77" r="4" />
        </g>
        <circle cx="42" cy="86" r="5" fill="#f1c3b2" />
        <circle cx="82" cy="86" r="5" fill="#f1c3b2" />
        <path d="M54 86q8 10 16 0Z" fill="#98412f" />
        {props[course]}
      </g>
    </svg>
  );
}

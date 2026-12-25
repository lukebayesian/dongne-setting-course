import type { ReactNode } from "react";

function Line({ children, size = 24 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const HomeIcon = () => (
  <Line>
    <path d="M3.5 11 12 4l8.5 7" />
    <path d="M6 9.5V20h12V9.5" />
    <path d="M10 20v-5.5h4V20" />
  </Line>
);
export const ListIcon = () => (
  <Line>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M8 3v4M16 3v4M8 13l2.5 2.5L16 11" />
  </Line>
);
export const BackIcon = () => (
  <Line>
    <path d="m15 5-7 7 7 7" />
  </Line>
);
export const ShareIcon = () => (
  <Line>
    <circle cx="6" cy="12" r="2.4" />
    <circle cx="17.5" cy="5.5" r="2.4" />
    <circle cx="17.5" cy="18.5" r="2.4" />
    <path d="m8.2 10.8 7.1-4.1M8.2 13.2l7.1 4.1" />
  </Line>
);
export const PinIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" fillRule="evenodd" d="M12 2a7.5 7.5 0 0 0-7.5 7.5C4.500 15 12 22 12 22s7.500-7 7.500-12.500A7.500 7.500 0 0 0 12 2Zm0 10a2.700 2.700 0 1 1 0-5.400 2.700 2.700 0 0 1 0 5.400Z" />
  </svg>
);

const drawings: Record<string, ReactNode> = {
  moving: (
    <>
      <path className="fill" d="M23 25 34 15l11 10v9H23z" />
      <path d="M20 27 34 14l14 13" />
      <rect className="fill" x="14" y="33" width="39" height="25" rx="2" />
      <path className="fill" d="M53 41h11l8 9v8H53z" />
      <path d="M59 45h4l4 5h-8zM4 40h7M1 46h10M5 52h6" />
      <circle className="paper" cx="25" cy="59" r="5" />
      <circle className="paper" cx="61" cy="59" r="5" />
      <circle className="fill" cx="58" cy="16" r="6" />
      <path d="m62 21 9 10m-3-3 3-3m-6-1 3-3" />
    </>
  ),
  wedding: (
    <>
      <circle cx="17" cy="46" r="13" />
      <circle cx="17" cy="46" r="10" />
      <path className="fill" d="m12 25 3-4h6l3 4-6 7z" />
      <circle cx="32" cy="50" r="12" />
      <path className="fill" d="m45 38 7 24h7l6-24z" />
      <circle className="fill" cx="46" cy="30" r="7" />
      <circle className="fill" cx="57" cy="20" r="7" />
      <circle className="fill" cx="67" cy="30" r="7" />
      <circle className="fill" cx="57" cy="34" r="6" />
      <circle cx="46" cy="30" r="2" />
      <circle cx="57" cy="20" r="2" />
      <circle cx="67" cy="30" r="2" />
      <circle cx="57" cy="34" r="2" />
      <path d="m50 53 11 1M55 54l-6 8m7-8 6 7M42 21l-5-5M71 21l3-6" />
    </>
  ),
  baby: (
    <>
      <path className="fill" d="M10 38h44c0 12-8 18-20 18h-4c-12 0-20-6-20-18Z" />
      <path className="fill" d="M10 38c0-12 8-20 21-20v20z" />
      <path d="M31 38 15 25M31 38 23 19M54 38c1-7 4-10 10-10M22 56l20 9M42 56l-20 9" />
      <circle className="paper" cx="20" cy="66" r="5" />
      <circle className="paper" cx="44" cy="66" r="5" />
      <path d="M44 9c9-5 19-5 28 0M58 5V1M47 8v8M58 5v13M69 8v8" />
      <path className="fill" d="M49 17a5 5 0 1 0 1 8 6 6 0 0 1-1-8Z" />
      <circle className="fill" cx="58" cy="21" r="3" />
      <path className="fill" d="m69 16 1.500 3 3.500.500-2.500 2.500.500 3.500-3-1.700-3 1.700.500-3.500-2.500-2.500 3.500-.500z" />
    </>
  ),
  pet: (
    <>
      <path className="fill" d="M18 64c-4-14 2-24 10-32-2-10 3-17 11-17 6 0 8 4 9 7l5 3c0 5-3 7-9 7 1 10 3 20 2 32z" />
      <path className="fill" d="M31 18c-6 1-8 8-5 14 4 0 7-5 7-10M18 62C8 62 5 54 8 48" />
      <path d="M36 64V48M42 22v.500" />
      <path className="fill" d="M51 64c-2-8 0-14 4-18-2-3-2-8-1-12l5 4h6l5-4c1 5 1 9-1 12 4 5 5 12 3 18z" />
      <path d="M72 62c6-1 7-7 4-12M59 43v.500M66 43v.500M61 47l1.500 1 1.500-1M62 64v-8" />
    </>
  ),
};

export function EventDrawing({ course }: { course: string }) {
  return (
    <svg className="drawing" viewBox="-1 -1 82 74" aria-hidden="true">
      {drawings[course]}
    </svg>
  );
}

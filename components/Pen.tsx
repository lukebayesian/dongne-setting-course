import type { ReactNode } from "react";

/** 빨간 펜으로 친 동그라미. 화면마다 가장 중요한 것 하나에만 쓴다. */
export const Pen = ({ children }: { children: ReactNode }) => (
  <span className="pen">
    {children}
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <path d="M5 24C-1 11 32 2 60 3c26 1 39 8 38 18-2 13-32 17-56 16C16 36-2 29 2 17 5 8 22 3 42 2" vectorEffect="non-scaling-stroke" />
    </svg>
  </span>
);

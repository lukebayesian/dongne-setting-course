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
export const CheckIcon = () => (
  <Line size={18}>
    <path d="m5 12.5 4.500 4.500L19 7.500" />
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

export const MoonIcon = () => (
  <Line>
    <path d="M19.5 14.5A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z" />
  </Line>
);
export const SunIcon = () => (
  <Line>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400" />
  </Line>
);

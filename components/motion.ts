/** 기기에서 움직임 줄이기를 켰는지 */
export const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 짧은 진동. 지원하지 않는 기기(아이폰 등)와 움직임 줄이기를 켠 기기에서는 아무 일도 없다. */
export function buzz(pattern: number | number[]) {
  try {
    if (!isCalm()) navigator.vibrate?.(pattern);
  } catch {
    // 진동을 막은 브라우저
  }
}

"use client";
import { useRef, type PointerEvent, type ReactNode } from "react";
import { isCalm } from "./motion";

/** 가장 많이 기울 때의 각도 */
const TILT = 5;

/** 완주 카드. 올리거나 누른 쪽으로 살짝 기운다. 끌어서 넘기는 동작은 없고 스크롤도 막지 않는다. */
export function LiveCard({ className, children }: { className: string; children: ReactNode }) {
  const card = useRef<HTMLElement>(null);
  function lean(e: PointerEvent) {
    const el = card.current;
    if (!el || isCalm()) return;
    const box = el.getBoundingClientRect();
    el.style.setProperty("--at", `${((e.clientX - box.left) / box.width) * 100}%`);
    el.style.setProperty("--lean-y", `${((e.clientX - box.left) / box.width - 0.5) * 2 * TILT}deg`);
    el.style.setProperty("--lean-x", `${(0.5 - (e.clientY - box.top) / box.height) * 2 * TILT}deg`);
  }
  function rest() {
    card.current?.style.removeProperty("--at");
    card.current?.style.removeProperty("--lean-x");
    card.current?.style.removeProperty("--lean-y");
  }
  return (
    <section ref={card} className={`${className} live`} onPointerDown={lean} onPointerMove={lean} onPointerLeave={rest} onPointerUp={(e) => e.pointerType !== "mouse" && rest()} onPointerCancel={rest}>
      {children}
    </section>
  );
}

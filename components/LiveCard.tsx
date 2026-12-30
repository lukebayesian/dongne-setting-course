"use client";
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { isCalm } from "./motion";

/** 가장 많이 기울 때의 각도 */
const TILT = 5;

/** 홈의 대표 카드와 완주 카드. 올리거나 누른 쪽으로 살짝 기운다. 끌어서 넘기는 동작은 없고 스크롤도 막지 않는다. */
export function LiveCard({ id, className, children }: { id?: string; className: string; children: ReactNode }) {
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
    <section ref={card} id={id} className={`${className} live`} onPointerDown={lean} onPointerMove={lean} onPointerLeave={rest} onPointerUp={(e) => e.pointerType !== "mouse" && rest()} onPointerCancel={rest}>
      {children}
    </section>
  );
}

/** 화면에 들어올 때 한 번 통통 튄다. 숫자는 처음부터 끝까지 진짜 값이다. 0부터 세면 멈춘 화면에서 0번으로 보인다. */
export function PopNumber({ value, unit }: { value: number; unit: string }) {
  const spot = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = spot.current;
    if (!el || isCalm()) return;
    const eye = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      eye.disconnect();
      el.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)", offset: 0.4 }, { transform: "scale(1)" }], { duration: 600, easing: "ease-out" });
    });
    eye.observe(el);
    return () => eye.disconnect();
  }, []);
  return (
    <b ref={spot}>
      {value}
      {unit}
    </b>
  );
}

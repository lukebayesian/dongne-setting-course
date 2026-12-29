"use client";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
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

const TIME = 900;

/** 화면에 들어올 때 한 번 0부터 세어 올라간다. 화면 낭독기에는 처음부터 끝 숫자만 읽힌다. */
export function CountUp({ to, unit }: { to: number; unit: string }) {
  const spot = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(to);
  useEffect(() => {
    const el = spot.current;
    if (!el || isCalm()) return;
    let frame = 0;
    const eye = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        eye.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, Math.max(0, now - start) / TIME);
          setShown(Math.round(to * (1 - (1 - t) ** 3)));
          if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 1 },
    );
    eye.observe(el);
    return () => {
      eye.disconnect();
      cancelAnimationFrame(frame);
      setShown(to);
    };
  }, [to]);
  return (
    <b ref={spot}>
      <span aria-hidden="true">
        {shown}
        {unit}
      </span>
      <span className="sr-only">
        {to}
        {unit}
      </span>
    </b>
  );
}

"use client";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { PAPER, THEME_KEY, type Theme } from "@/lib/theme";
import { MoonIcon, SunIcon } from "./Icons";

const DARK = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();
// 저장 공간이 막힌 브라우저에서도 화면이 열려 있는 동안은 고른 모드를 지킨다.
let memory: Theme | null = null;

function chosen(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    if (value === "light" || value === "dark") return value;
  } catch {
    // 아래의 memory를 쓴다.
  }
  return memory;
}

const current = (): Theme => chosen() ?? (window.matchMedia(DARK).matches ? "dark" : "light");

function subscribe(notify: () => void) {
  const system = window.matchMedia(DARK);
  listeners.add(notify);
  system.addEventListener("change", notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    system.removeEventListener("change", notify);
    window.removeEventListener("storage", notify);
  };
}

const useTheme = () => useSyncExternalStore<Theme | null>(subscribe, current, () => null);

/** 모드가 바뀌면 화면과 주소창 색에 반영한다. 모든 화면에 하나만 둔다. */
export function ThemeSync() {
  const theme = useTheme();
  const path = usePathname();
  useEffect(() => {
    if (!theme) return;
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", PAPER[theme]));
  }, [theme, path]);
  return null;
}

export function ThemeToggle() {
  const theme = useTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  function change() {
    memory = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // 저장 공간이 막혀 있으면 이 화면에서만 바뀐다.
    }
    listeners.forEach((notify) => notify());
  }
  return (
    <button type="button" className="theme" disabled={!theme} onClick={change} aria-label={next === "dark" ? "다크 모드로 바꾸기" : "라이트 모드로 바꾸기"}>
      <MoonIcon />
      <SunIcon />
    </button>
  );
}

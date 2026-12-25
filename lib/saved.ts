"use client";
// 저장한 코스와 완료 체크. 로그인이 없으므로 이 브라우저의 localStorage에만 남는다.
import { useCallback, useMemo, useSyncExternalStore } from "react";

export type Pick = { slug: string; name: string; label: string };
export type SavedCourse = {
  regionName: string;
  courseName: string;
  /** 코스의 단계(leaf) 목록. 진행률을 계산할 때 쓴다. */
  steps: string[];
  done: string[];
  /** 단계(leaf)마다 고른 업체. 매주 후보가 바뀌어도 이름이 남도록 함께 적어 둔다. */
  picks?: Record<string, Pick>;
  saved: boolean;
};
type Store = Record<string, SavedCourse>;

const KEY = "neighborhood-course:v1";
const listeners = new Set<() => void>();
// 저장 공간이 막힌 브라우저에서도 화면이 열려 있는 동안은 동작하게 한다.
let memory: string | null = null;

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? memory ?? "{}";
  } catch {
    return memory ?? "{}";
  }
}

function parse(raw: string): Store {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value as Store).filter(([, c]) => Array.isArray(c?.steps) && Array.isArray(c?.done)),
    );
  } catch {
    return {};
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

/** ready는 브라우저에서 저장 내용을 읽은 뒤에 true가 된다. */
export function useSavedCourses() {
  const raw = useSyncExternalStore<string | null>(subscribe, read, () => null);
  const courses = useMemo(() => parse(raw ?? "{}"), [raw]);
  /** 저장 공간에 남겼으면 true, 이 화면에만 남았으면 false */
  const update = useCallback((id: string, next: SavedCourse): boolean => {
    memory = JSON.stringify({ ...parse(read()), [id]: next });
    let persisted = true;
    try {
      localStorage.setItem(KEY, memory);
    } catch {
      persisted = false;
    }
    listeners.forEach((notify) => notify());
    return persisted;
  }, []);
  return { ready: raw !== null, courses, update };
}

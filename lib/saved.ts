"use client";
// 고른 업체와 저장한 코스. 로그인이 없으므로 이 브라우저의 localStorage에만 남는다.
import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Seen } from "./changes";
import type { Standout } from "./facts";
import type { ProgressMap } from "./progress";

export type Pick = { slug: string; name: string; label: string };
export type Picks = Record<string, Pick>;
export type SavedCourse = {
  regionName: string;
  courseName: string;
  /** 코스의 단계(leaf) 목록. 진행률을 계산할 때 쓴다. */
  steps: string[];
  /** 단계(leaf)의 이름. 안 고른 단계를 "내 코스"에 보여 줄 때 쓴다. */
  labels?: Record<string, string>;
  /** 저장 버튼을 누른 시각. 최근에 저장한 코스를 먼저 보여 준다. */
  savedAt?: number;
  /** 단계(leaf)마다 지금 고른 업체. 매주 후보가 바뀌어도 이름이 남도록 함께 적어 둔다. */
  picks?: Picks;
  /** 저장 버튼을 눌렀을 때의 picks. "내 코스"에는 이 목록이 보인다. */
  savedPicks?: Picks;
  /** 이사일, 예식일처럼 일정을 계산하는 기준 날짜 */
  date?: string;
  /** 단계(leaf)마다 비교에 담은 업체의 slug. 최대 3곳 */
  compare?: Record<string, string[]>;
  /** 저장할 때 단계마다 어떤 업체가 후보였는지. 새로 들어온 업체를 찾을 때 비교한다. */
  seen?: Record<string, Seen>;
  /** 저장할 때 화면에 있던 다른 지역과의 비교. 공유 이미지에 넣는다. */
  standout?: Standout;
  /** 단계(leaf)마다 붙여 넣은 업체 주소. 업체를 바꾸면 쓰지 않는다. */
  addresses?: Record<string, { slug: string; address: string }>;
  /** 단계(leaf)마다 고른 업체에 문의하고 예약한 기록 */
  progress?: ProgressMap;
  saved: boolean;
};
type Store = Record<string, SavedCourse>;

const KEY = "neighborhood-course:v1";
const listeners = new Set<() => void>();
// 저장 공간이 막힌 브라우저에서도 화면이 열려 있는 동안은 동작하게 한다.
let memory: string | null = null;
/** 마지막으로 저장할 때 저장 공간이 막혀 있었는지 */
let blocked = false;
export const NOT_KEPT = "이 브라우저에는 저장할 수 없어요. 화면을 닫으면 사라져요.";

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
      Object.entries(value as Store).filter(([, c]) => Array.isArray(c?.steps)),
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
  const unkept = useSyncExternalStore(subscribe, () => blocked, () => false);
  /** 저장 공간에 남겼으면 true, 이 화면에만 남았으면 false. quiet: 곧 다른 화면으로 가므로 지금 화면은 바꾸지 않는다. */
  const update = useCallback((id: string, next: SavedCourse, quiet = false): boolean => {
    memory = JSON.stringify({ ...parse(read()), [id]: next });
    try {
      localStorage.setItem(KEY, memory);
      blocked = false;
    } catch {
      blocked = true;
    }
    if (!quiet) listeners.forEach((notify) => notify());
    return !blocked;
  }, []);
  /** 고른 업체까지 모두 지운다. */
  const remove = useCallback((id: string) => {
    const { [id]: _removed, ...rest } = parse(read());
    memory = JSON.stringify(rest);
    try {
      localStorage.setItem(KEY, memory);
    } catch {
      // 저장 공간이 막혀 있으면 이 화면에서만 지워진다.
    }
    listeners.forEach((notify) => notify());
  }, []);
  return { ready: raw !== null, courses, unkept, update, remove };
}

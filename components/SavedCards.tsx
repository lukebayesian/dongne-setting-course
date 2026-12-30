"use client";
import { useSavedCourses } from "@/lib/saved";
import { Today } from "./Today";

/** 코스를 저장한 사람의 첫 화면. available: 지금 열 수 있는 코스 주소("지역/코스") */
export function SavedCards({ available }: { available: string[] }) {
  const { courses } = useSavedCourses();
  const saved = Object.entries(courses)
    .filter(([id, c]) => c.saved && available.includes(id))
    .sort(([, a], [, b]) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
  return saved.length > 0 && <Today saved={saved} />;
}

"use client";
import Link from "next/link";
import { countDone } from "@/lib/progress";
import { useSavedCourses } from "@/lib/saved";
import { DeleteCourse } from "./DeleteCourse";
import { Pending } from "./Pending";
import { Today } from "./Today";

const MAX = 2;

/** 첫 화면 맨 위의 저장한 코스. available: 지금 열 수 있는 코스 주소("지역/코스") */
export function SavedCards({ available }: { available: string[] }) {
  const { courses } = useSavedCourses();
  const saved = Object.entries(courses)
    .filter(([id, c]) => c.saved && available.includes(id))
    .sort(([, a], [, b]) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
  if (saved.length === 0) return null;

  return (
    <section className="saved-cards" aria-label="오늘 할 일과 저장한 코스">
      <Today saved={saved} />
      {saved.slice(0, MAX).map(([id, c]) => {
        const picks = c.savedPicks ?? c.picks ?? {};
        const done = countDone(c.steps, picks, c.progress);
        const title = `${c.regionName} ${c.courseName} 코스`;
        return (
          <div key={id} className="saved-card">
            <Link href={`/${id}`} prefetch={false}>
              <small>저장한 코스</small>
              <strong>{title}</strong>
              <span>
                {c.steps.length}단계 중 {c.steps.filter((leaf) => picks[leaf]).length}단계 업체 선택 완료{done > 0 && `, ${done}단계는 마쳤어요`}
                <Pending />
              </span>
            </Link>
            <DeleteCourse id={id} title={title} />
          </div>
        );
      })}
      {saved.length > MAX && (
        <Link className="all" href="/my">
          저장한 코스 {saved.length}개 모두 보기
        </Link>
      )}
    </section>
  );
}

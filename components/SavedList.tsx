"use client";
import Link from "next/link";
import { useSavedCourses } from "@/lib/saved";

/** available: 지금 열 수 있는 코스 주소("지역/코스") */
export function SavedList({ available }: { available: string[] }) {
  const { ready, courses, update } = useSavedCourses();
  if (!ready) return <p className="hint">불러오는 중입니다.</p>;

  const saved = Object.entries(courses).filter(([, c]) => c.saved);
  if (saved.length === 0) {
    return (
      <div className="empty">
        <p>아직 저장한 코스가 없습니다.</p>
        <Link className="primary" href="/">
          코스 고르러 가기
        </Link>
      </div>
    );
  }

  return (
    <ul className="saved">
      {saved.map(([id, c]) => {
        const done = c.steps.filter((s) => c.done.includes(s)).length;
        const title = `${c.regionName} · ${c.courseName} 코스`;
        return (
          <li key={id}>
            {available.includes(id) ? <Link href={`/${id}`}>{title}</Link> : <strong>{title}</strong>}
            <p>
              {available.includes(id)
                ? `${done} / ${c.steps.length} 단계 완료`
                : "이번 주에는 데이터가 부족해 열 수 없습니다."}
            </p>
            {c.picks && Object.keys(c.picks).length > 0 && (
              <ul className="picks" aria-label={`${title}에서 고른 곳`}>
                {c.steps.flatMap((leaf) => {
                  const p = c.picks?.[leaf];
                  return p ? [<li key={leaf}><small>{p.label}</small> {p.name}</li>] : [];
                })}
              </ul>
            )}
            <progress max={c.steps.length} value={done} aria-label={`${title} 진행 상황`} />
            <button type="button" onClick={() => update(id, { ...c, saved: false })} aria-label={`${title} 저장 취소`}>
              저장 취소
            </button>
          </li>
        );
      })}
    </ul>
  );
}

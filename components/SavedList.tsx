"use client";
import Link from "next/link";
import { useState } from "react";
import { COURSES } from "@/lib/courses";
import { useSavedCourses } from "@/lib/saved";
import { dday, daysUntil, isDay, koreanDay, today } from "@/lib/schedule";
import { courseText, placePath } from "@/lib/share";
import { DeleteCourse } from "./DeleteCourse";
import { MapLinks } from "./MapLinks";
import { Pending } from "./Pending";
import { copyText } from "./send";

/** available: 지금 열 수 있는 코스 주소("지역/코스") */
export function SavedList({ available }: { available: string[] }) {
  const { ready, courses } = useSavedCourses();
  const [notice, setNotice] = useState({ id: "", text: "" });
  if (!ready) return <p className="hint">불러오는 중입니다.</p>;

  const saved = Object.entries(courses)
    .filter(([, c]) => c.saved)
    .sort(([, a], [, b]) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
  if (saved.length === 0) {
    return (
      <div className="empty">
        <h2>아직 저장한 코스가 없습니다</h2>
        <p>코스에서 업체를 고르고 저장하기를 누르면 여기에 모입니다.</p>
        <Link className="primary" href="/">
          홈에서 코스 고르기
        </Link>
      </div>
    );
  }

  return (
    <ul className="saved">
      {saved.map(([id, c]) => {
        const picks = c.savedPicks ?? c.picks ?? {};
        const picked = c.steps.flatMap((leaf) => (picks[leaf] ? [picks[leaf]] : []));
        const title = `${c.regionName} ${c.courseName} 코스`;
        const canOpen = available.includes(id);
        const dateLabel = COURSES.find((d) => d.slug === id.split("/")[1])?.dateLabel;
        return (
          <li key={id}>
            <h2>{canOpen ? <Link href={`/${id}`} prefetch={false}>{title}</Link> : title}</h2>
            <p>
              {c.steps.length}단계 중 {picked.length}단계 선택
              {!canOpen && ". 이번 주에는 데이터가 부족해 코스 화면을 열 수 없습니다."}
            </p>
            {dateLabel && isDay(c.date) && (
              <p>
                {dateLabel} {koreanDay(c.date)}, 오늘은 <span className="nowrap">{dday(-daysUntil(c.date, today()))}</span>
              </p>
            )}
            <ol className="picks" aria-label={`${title}에서 고른 업체`}>
              {c.steps.map((leaf) => {
                const pick = picks[leaf];
                // 예전에 저장한 코스에는 안 고른 단계의 이름이 없다.
                const label = pick?.label ?? c.labels?.[leaf];
                return label ? (
                  <li key={leaf}>
                    <small>{label}</small>
                    {pick ? (
                      <strong>
                        <Link href={placePath(pick.slug, leaf)} prefetch={false}>
                          {pick.name}
                          <Pending />
                        </Link>
                      </strong>
                    ) : <span className="none">아직 안 고름</span>}
                    {pick && <MapLinks regionName={c.regionName} name={pick.name} />}
                  </li>
                ) : null;
              })}
            </ol>
            {picked.length > 0 && (
              <button
                type="button"
                className="primary"
                aria-label={`${title} 텍스트로 복사`}
                onClick={async () => setNotice({ id, text: await copyText(courseText(title, picked), "고른 업체를 복사했습니다.") })}
              >
                텍스트로 복사
              </button>
            )}
            <p role="status">{notice.id === id && notice.text}</p>
            <div className="actions">
              {canOpen && (
                <Link href={`/${id}`} prefetch={false} aria-label={`${title} ${picked.length < c.steps.length ? "이어서 고르기" : "다시 보기"}`}>
                  {picked.length < c.steps.length ? "이어서 고르기" : "다시 보기"}
                  <Pending />
                </Link>
              )}
              <DeleteCourse id={id} title={title} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

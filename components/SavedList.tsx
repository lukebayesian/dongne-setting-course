"use client";
import Link from "next/link";
import { useState } from "react";
import { COURSES, findStep, inOrder } from "@/lib/courses";
import type { Standout } from "@/lib/facts";
import { asOf, NEW_WEEK } from "@/lib/genrank";
import { countDone, progressOf } from "@/lib/progress";
import { useSavedCourses } from "@/lib/saved";
import { dday, daysUntil, dueDay, dueLabel, dueText, isDay, koreanDay, today } from "@/lib/schedule";
import { courseText, placePath } from "@/lib/share";
import { DeleteCourse } from "./DeleteCourse";
import { GenRankLink } from "./GenRankLink";
import { MapLinks } from "./MapLinks";
import { Pending } from "./Pending";
import { Progress } from "./Progress";
import { ShareImage } from "./ShareImage";
import { copyText } from "./send";
import { track } from "./track";
import { TogetherButton } from "./Together";

/** 문의, 예약 버튼 위의 안내. 같은 말이 되풀이되지 않게 코스마다 첫 업체에만 붙인다. */
const HOW = "문의하거나 예약했으면 눌러 주세요. 남은 일은 홈의 수첩에 적어 둘게요.";

/** available: 지금 열 수 있는 코스 주소("지역/코스"). standouts: 저장본으로 계산한 다른 지역과의 비교 */
export function SavedList({ available, standouts }: { available: string[]; standouts: Record<string, Standout | null> }) {
  const { ready, courses, update } = useSavedCourses();
  const [notice, setNotice] = useState({ id: "", text: "" });
  if (!ready) return <p className="hint">불러오고 있어요.</p>;

  const saved = Object.entries(courses)
    .filter(([, c]) => c.saved)
    .sort(([, a], [, b]) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
  if (saved.length === 0) {
    return (
      <div className="empty">
        <h2>아직 저장한 코스가 없어요</h2>
        <p>날짜를 넣고 저장하면 여기에 모여요.</p>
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
        const done = countDone(c.steps, picks, c.progress);
        const picked = c.steps.flatMap((leaf) => (picks[leaf] ? [picks[leaf]] : []));
        const title = `${c.regionName} ${c.courseName} 코스`;
        const canOpen = available.includes(id);
        const course = id.split("/")[1];
        const dateLabel = COURSES.find((d) => d.slug === course)?.dateLabel;
        const date = isDay(c.date) ? c.date : undefined;
        const dayOf = (leaf: string) => {
          const step = findStep(course, leaf);
          return date && step ? dueDay(date, step.due) : "";
        };
        // 날짜가 있으면 마감일이 빠른 단계부터 보여 준다.
        const steps = date ? [...c.steps].sort((a, b) => dayOf(a).localeCompare(dayOf(b))) : inOrder(course, c.steps);
        const weeks = [...new Set(steps.flatMap((leaf) => (picks[leaf] && c.seen?.[leaf]?.slugs.includes(picks[leaf].slug) ? [c.seen[leaf].week] : [])))];
        const firstPicked = steps.find((leaf) => picks[leaf]);
        return (
          <li key={id}>
            <h2>{canOpen ? <Link href={`/${id}`} prefetch={false}>{title}</Link> : title}</h2>
            <p>
              {c.steps.length}단계 중 {picked.length}단계 골랐어요{done > 0 && `, ${done}단계는 마쳤어요`}
              {!canOpen && ". 이번 주에는 데이터가 모자라 코스를 못 열어요."}
            </p>
            {dateLabel && date && (
              <p>
                {dateLabel} {koreanDay(date)}, 오늘은 <span className="nowrap">{dday(-daysUntil(date, today()))}</span>
              </p>
            )}
            {dateLabel && !date && canOpen && <p>{dateLabel}을 넣으면 마감일도 보여요.</p>}
            {weeks.length === 1 && (
              <p className="as-of">
                <span>{asOf(weeks[0])}, 출처: GenRank.com</span>
                <span>{NEW_WEEK} 새 숫자는 코스에서 볼 수 있어요.</span>
              </p>
            )}
            <ol className="picks" aria-label={`${title}에서 고른 업체`}>
              {steps.map((leaf) => {
                const pick = picks[leaf];
                // 예전에 저장한 코스에는 안 고른 단계의 이름이 없어 코스 정의에서 찾는다.
                const step = findStep(course, leaf);
                const label = pick?.label ?? c.labels?.[leaf] ?? step?.label;
                return label ? (
                  <li key={leaf}>
                    <small>{label}</small>
                    {date && step && (
                      <small className="by">
                        {dueLabel(step.due)}, {dueText(date, step.due)}
                        {!pick && dayOf(leaf) < today() && ", 지났어요"}
                      </small>
                    )}
                    {pick ? (
                      <strong>
                        <Link href={placePath(pick.slug, leaf)} prefetch={false}>
                          {pick.name}
                          <Pending />
                        </Link>
                      </strong>
                    ) : <span className="none">아직 안 고름</span>}
                    {pick && <GenRankLink slug={pick.slug} name={pick.name} />}
                    {pick && <MapLinks regionName={c.regionName} name={pick.name} />}
                    {pick && (
                      <Progress
                        name={pick.name}
                        slug={pick.slug}
                        step={step}
                        hint={leaf === firstPicked ? HOW : undefined}
                        value={progressOf(c.progress, leaf, pick.slug)}
                        onChange={(next) => {
                          if (!update(id, { ...c, progress: { ...c.progress, [leaf]: next } })) setNotice({ id, text: "이 브라우저에는 저장할 수 없어요. 화면을 닫으면 사라져요." });
                        }}
                      />
                    )}
                  </li>
                ) : null;
              })}
            </ol>
            {(picked.length > 0 || date) && canOpen && (
              <>
                <TogetherButton
                  id={id}
                  title={title}
                  className="primary together"
                  text={courseText(title, picked)}
                  shared={{ picks, date, compare: c.compare ?? {} }}
                  onNotice={(text) => setNotice({ id, text })}
                />
                <p className="hint">고른 업체{date ? "와 날짜" : ""}, 비교에 담은 업체를 링크로 보내요. 기록과 메모는 안 보내요. 나중에 바꾸면 링크를 다시 보내 주세요.</p>
              </>
            )}
            {picked.length > 0 && (
              <ShareImage
                id={id}
                course={course}
                title={title}
                standout={c.standout ?? standouts[id] ?? undefined}
                dateLine={dateLabel && date ? `${dateLabel} ${koreanDay(date)}` : undefined}
                rows={steps.flatMap((leaf) => {
                  const step = findStep(course, leaf);
                  return picks[leaf] ? [{ label: picks[leaf].label, name: picks[leaf].name, due: date && step ? dueText(date, step.due) : undefined }] : [];
                })}
              />
            )}
            {picked.length > 0 && (
              <button
                type="button"
                className="primary second copy"
                aria-label={`${title} 텍스트로 복사`}
                onClick={async () => {
                  track("share_click", id, { kind: "text" });
                  setNotice({ id, text: await copyText(courseText(title, picked), "고른 업체를 복사했어요.") });
                }}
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

"use client";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { COURSES, findStep } from "@/lib/courses";
import { useSavedCourses } from "@/lib/saved";
import { dueDay, dueLabel, dueText, isDay, today } from "@/lib/schedule";
import { josa } from "@/lib/facts";
import type { PickerRegion } from "./CoursePicker";

/** "종로구는 현재 결혼 코스만 제공해요" */
export const onlyText = (region: PickerRegion) => `${josa(region.name, "은", "는")} 현재 ${region.courses.map((c) => c.name).join(", ")} 코스만 제공해요`;

/** 첫 화면에서 이벤트와 날짜만 고르면 할 일을 날짜순으로 보여 주고, 업체를 고르지 않아도 저장하게 한다. */
export function Planner({ region }: { region: PickerRegion }) {
  const input = useId();
  const router = useRouter();
  const [going, go] = useTransition();
  const { ready, courses, update } = useSavedCourses();
  const [kind, setKind] = useState("moving");
  const [typed, setTyped] = useState<string>();
  const [failed, setFailed] = useState(false);
  const course = region.courses.find((c) => c.slug === kind);
  const steps = course?.steps ?? [];
  const dateLabel = COURSES.find((c) => c.slug === kind)?.dateLabel ?? "날짜";
  const id = `${region.slug}/${kind}`;
  const entry = courses[id];
  const value = typed ?? entry?.date ?? "";
  const date = isDay(value) && value >= "2020-01-01" ? value : undefined;
  const now = today();
  const rows = date
    ? steps
        .flatMap((leaf) => findStep(kind, leaf) ?? [])
        .map((s) => ({ ...s, day: dueDay(date, s.due) }))
        .sort((a, b) => a.day.localeCompare(b.day))
    : [];

  function save() {
    if (!date || !course) return;
    const kept = update(id, {
      ...entry,
      regionName: region.label,
      courseName: course.name,
      steps: course.steps,
      labels: Object.fromEntries(rows.map((r) => [r.leaf, r.label])),
      savedPicks: entry?.saved ? (entry.savedPicks ?? entry.picks) : {},
      savedAt: Date.now(),
      date,
      saved: true,
    });
    setFailed(!kept);
    go(() => router.push(`/${id}`));
  }

  return (
    <section className="planner" aria-label="날짜로 할 일 보기">
      <h2>언제, 무엇을 앞두고 있나요?</h2>
      <div className="kinds" role="group" aria-label="이벤트">
        {COURSES.map((c) => (
          <button
            key={c.slug}
            type="button"
            className="chip"
            aria-pressed={c.slug === kind}
            data-off={!region.courses.some((r) => r.slug === c.slug) || undefined}
            onClick={() => {
              setKind(c.slug);
              setTyped(undefined);
            }}
          >
            {c.name}
          </button>
        ))}
      </div>
      <p role="status" className="only">{!course && `${onlyText(region)}. 위에서 제공하는 코스를 고르거나 지역을 바꿔 주세요.`}</p>
      {course && (
        <>
      <label htmlFor={input}>{dateLabel}</label>
      <div className="date">
        <input id={input} type="date" value={value} min="2020-01-01" max="2099-12-31" disabled={!ready} onChange={(e) => setTyped(e.target.value)} />
      </div>
      <div aria-live="polite">
        {date ? (
          <ol className="timeline">
            {rows.map((r) => (
              <li key={r.leaf} data-past={r.day < now || undefined}>
                <b>{dueLabel(r.due)}</b>
                <span>
                  <strong>{r.label}</strong>
                  <small>{r.task}</small>
                  <small>
                    {dueText(date, r.due)}
                    {r.day < now && ", 이미 지났으니 먼저 챙기세요"}
                  </small>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="hint">날짜를 고르면 준비할 일 {steps.length}가지가 날짜순으로 바로 나와요.</p>
        )}
      </div>
      {date && (
        <>
          <button type="button" className="primary" disabled={!ready || going} onClick={save}>
            {going ? "코스를 여는 중입니다" : "일정 저장하고 업체 보러 가기"}
          </button>
          <p className="hint">
            {failed ? "이 브라우저에는 저장할 수 없어, 화면을 닫으면 사라집니다. " : "업체를 고르지 않아도 저장돼요. 이 기기에만 저장합니다. "}
            날짜 간격은 저희가 정한 권장값이고 GenRank 데이터가 아닙니다.
          </p>
        </>
      )}
        </>
      )}
    </section>
  );
}

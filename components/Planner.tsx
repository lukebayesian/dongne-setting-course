"use client";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { COURSES, findStep } from "@/lib/courses";
import { NOT_KEPT, useSavedCourses } from "@/lib/saved";
import { dueDay, dueLabel, dueText, isDay, today } from "@/lib/schedule";
import { josa } from "@/lib/facts";
import { guessDay } from "@/lib/todo";
import type { PickerRegion } from "./CoursePicker";

/** "종로구는 현재 결혼 코스만 제공해요" */
export const onlyText = (region: PickerRegion) => `${josa(region.name, "은", "는")} 현재 ${region.courses.map((c) => c.name).join(", ")} 코스만 제공해요`;

/** 첫 화면에서 이벤트와 날짜만 고르면 할 일을 날짜순으로 보여 주고, 업체를 고르지 않아도 저장하게 한다. */
export function Planner({ region }: { region: PickerRegion }) {
  const input = useId();
  const router = useRouter();
  const [going, go] = useTransition();
  const { ready, courses, update } = useSavedCourses();
  const [kind, setKind] = useState("wedding");
  const [typed, setTyped] = useState<string>();
  const [failed, setFailed] = useState(false);
  const course = region.courses.find((c) => c.slug === kind);
  const steps = course?.steps ?? [];
  const dateLabel = COURSES.find((c) => c.slug === kind)?.dateLabel ?? "날짜";
  const id = `${region.slug}/${kind}`;
  const entry = courses[id];
  const now = today();
  // 빈칸으로 시작하지 않게 첫 할 일까지 여유 있는 날을 미리 적어 둔다. 서버와 기기의 오늘이 다를 수 있어 저장 내용을 읽은 뒤에 넣는다.
  const value = typed ?? entry?.date ?? (ready ? guessDay(kind, steps, now) : "");
  const guessed = typed === undefined && !entry?.date;
  const date = isDay(value) && value >= "2020-01-01" ? value : undefined;
  const over = !!date && date < now;
  const rows = date
    ? steps
        .flatMap((leaf) => findStep(kind, leaf) ?? [])
        .map((s) => ({ ...s, day: dueDay(date, s.due) }))
        .sort((a, b) => a.day.localeCompare(b.day))
    : [];

  function save() {
    if (!date || !course) return;
    // 업체 화면이 열릴 때까지 이 화면이 수첩으로 바뀌지 않게 조용히 저장한다.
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
    }, true);
    setFailed(!kept);
    go(() => router.push(`/${id}`));
  }

  return (
    <section className="planner" aria-label="날짜로 할 일 보기">
      <h2>무엇을 앞두고 있나요?</h2>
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
      <p role="status" className="only">{!course && `${onlyText(region)}. 다른 코스를 고르거나 동네를 바꿔 주세요.`}</p>
      {course && (
        <>
      <div className="date">
        <label htmlFor={input}>{dateLabel}</label>
        <input id={input} type="date" value={value} min="2020-01-01" max="2099-12-31" disabled={!ready} onChange={(e) => setTyped(e.target.value)} />
      </div>
      <p className="hint" role="status">{over ? "이미 지난 날짜예요. 날짜를 확인해 주세요." : guessed && date && "여유 있는 날로 적어 뒀어요. 내 날짜로 바꿔 보세요."}</p>
      {date && (
        <button type="button" className="primary" disabled={!ready || going} onClick={save}>
          {going ? "코스를 열고 있어요" : "저장하고 업체 보러 가기"}
        </button>
      )}
      {date && <p className="hint">저장하면 다음에 열 때 남은 날과 할 일 하나가 먼저 보여요.</p>}
      {failed && <p className="hint">{NOT_KEPT}</p>}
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
                    {r.day < now && (over ? ", 지났어요" : ", 지났으니 먼저 챙기세요")}
                  </small>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="hint">날짜를 고르면 할 일 {steps.length}가지를 적어 드려요.</p>
        )}
      </div>
      {date && (
        <p className="hint">업체는 나중에 골라도 돼요. 이 기기에만 저장해요. 날짜 간격은 저희가 정한 권장값이에요. GenRank 데이터가 아니에요.</p>
      )}
        </>
      )}
    </section>
  );
}

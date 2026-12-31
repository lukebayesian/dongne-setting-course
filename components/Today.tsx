"use client";
import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import { findChanges, type Comparable } from "@/lib/changes";
import { COURSES } from "@/lib/courses";
import { monthDay } from "@/lib/genrank";
import { countDone, type ProgressMap } from "@/lib/progress";
import { useSavedCourses, type SavedCourse } from "@/lib/saved";
import { daysUntil, isDay, koreanDay, today } from "@/lib/schedule";
import { isOver, pageOf, SOON_DAYS, todoOf, type Task } from "@/lib/todo";
import { DeleteCourse } from "./DeleteCourse";
import { Pen } from "./Pen";
import { Pending } from "./Pending";

const MAX = 3;
type Saved = [id: string, course: SavedCourse];
/** "2027년 1월 5일 (화)"에서 연도를 뺀다. 오늘과 가까운 날에만 쓴다. */
const shortDay = (day: string) => koreanDay(day).replace(/^\d+년 /, "");
const leftText = (day: string, now: string) => {
  const left = daysUntil(day, now);
  return left === 0 ? "오늘까지" : left > 0 ? `${left}일 남음` : `${-left}일 지남`;
};
const sinceText = (since: string | undefined, now: string) => since && (since === now ? ", 오늘 문의했어요" : `, 문의한 지 ${daysUntil(now, since)}일`);

/** 준비 수첩의 첫 장. 최근에 저장한 코스의 날짜, 할 일, 가장 가까운 마감을 먼저 보이고, 나머지 저장 코스는 한 줄로 접는다. */
export function Today({ saved }: { saved: Saved[] }) {
  const now = today();
  const field = useId();
  const { update } = useSavedCourses();
  const [last, setLast] = useState<{ id: string; text: string; before: ProgressMap | undefined; key: number } | null>(null);
  // 오래전에 끝난 코스는 첫 장에 두지 않는다. 모두 끝났으면 가장 최근 코스를 둔다.
  const [id, course] = saved.find(([, c]) => !isOver(c.date, now)) ?? saved[0];
  const { date, guessed, rows, late, next } = pageOf(id, course, now);
  const upcoming = rows.filter((r) => !late.includes(r));
  const dateLabel = COURSES.find((c) => c.slug === id.split("/")[1])?.dateLabel ?? "날짜";
  const rest = saved.filter(([key]) => key !== id);
  const other = todoOf(rest, now);
  const urgent = other.past.length + other.today.length + other.soon.length;
  const fresh = useFresh(saved);
  const added = fresh.reduce((sum, r) => sum + r.added.length, 0);

  const put = (key: string, progress: ProgressMap | undefined) => {
    const target = saved.find(([k]) => k === key)?.[1];
    if (target) update(key, { ...target, progress });
  };
  function record(task: Task) {
    if (!task.record) return;
    const before = saved.find(([key]) => key === task.id)?.[1].progress;
    put(task.id, { ...before, [task.leaf]: { ...task.record.value, at: now } });
    setLast({ id: task.id, text: `${task.record.name}, "${task.record.label}"로 적었어요.`, before, key: Date.now() });
  }
  // 누른 줄이 바뀌거나 사라지므로 되돌리기로 초점을 옮긴다.
  const focus = useCallback((button: HTMLButtonElement | null) => button?.focus({ preventScroll: true }), []);

  return (
    <section className="notebook" aria-label="준비 수첩">
      <h2>
        {course.regionName} {course.courseName} 수첩
      </h2>
      <div className="when">
        <label htmlFor={field}>{dateLabel}</label>
        <input
          id={field}
          type="date"
          value={date}
          min="2020-01-01"
          max="2099-12-31"
          onChange={(e) => {
            // 연도를 치는 중에는 0002년처럼 덜 채워진 값이 온다.
            if (isDay(e.target.value) && e.target.value >= "2020-01-01") update(id, { ...course, date: e.target.value });
          }}
        />
      </div>
      {guessed && (
        <p className="guess">
          아직 안 정해서 두 달 뒤로 적어 뒀어요.{" "}
          <button type="button" className="quiet" onClick={() => update(id, { ...course, date })}>
            이 날짜로 정하기
          </button>
        </p>
      )}
      {late.length > 0 && (
        <div className="late">
          <h3>기한이 지난 할 일 {late.length}가지</h3>
          <ul className="todo">
            {late.slice(0, MAX).map((r) => (
              <Row key={r.leaf} row={r} now={now} onRecord={record} />
            ))}
          </ul>
          {late.length > MAX && (
            <details>
              <summary>지난 할 일 {late.length - MAX}가지 더 보기</summary>
              <ul className="todo">
                {late.slice(MAX).map((r) => (
                  <Row key={r.leaf} row={r} now={now} onRecord={record} />
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      {next ? (
        <p className="nearest">
          가장 가까운 마감은 <Pen>{shortDay(next.day)}</Pen>
          <small>
            {next.label}, {leftText(next.day, now)}
          </small>
        </p>
      ) : (
        late.length === 0 && <p className="nearest">할 일을 다 마쳤어요.</p>
      )}
      <p className="recorded" role="status">
        {last && (
          <>
            {last.text}{" "}
            <button
              key={last.key}
              ref={focus}
              type="button"
              className="quiet"
              onClick={() => {
                put(last.id, last.before);
                setLast(null);
              }}
            >
              되돌리기
            </button>
          </>
        )}
      </p>
      <h3>
        {late.length > 0 ? "남은 일정" : "할 일"} {upcoming.length}가지
      </h3>
      <ol className="todo">
        {upcoming.map((r) => (
          <Row key={r.leaf} row={r} now={now} onRecord={record} />
        ))}
      </ol>
      <Link className="primary" href={`/${id}`} prefetch={false}>
        코스 열기
        <Pending />
      </Link>

      <details className="shelf">
        <summary>
          저장한 코스 {saved.length}개
          {urgent > 0 && `, 다른 코스 할 일 ${urgent}개`}
          {added > 0 && `, 새 업체 ${added}곳`}
        </summary>
        <Tasks name="오늘 마감" tasks={other.today} now={now} onRecord={record} />
        <Tasks name={`${SOON_DAYS}일 안에 마감`} tasks={other.soon} now={now} onRecord={record} />
        <Tasks name="지난 할 일" tasks={other.past} now={now} onRecord={record} />
        <NewPlaces rows={fresh} />
        <ul className="saved-list">
          {saved.map(([key, c]) => {
            const picks = c.savedPicks ?? c.picks ?? {};
            const done = countDone(c.steps, picks, c.progress);
            const title = `${c.regionName} ${c.courseName} 코스`;
            return (
              <li key={key}>
                <Link href={`/${key}`} prefetch={false}>
                  <strong>{title}</strong>
                  <small>
                    {c.steps.length}단계 중 {c.steps.filter((leaf) => picks[leaf]).length}단계 골랐어요{done > 0 && `, ${done}단계는 마쳤어요`}
                    {!isDay(c.date) && ". 날짜는 아직이에요"}
                    <Pending />
                  </small>
                </Link>
                <DeleteCourse id={key} title={title} />
              </li>
            );
          })}
        </ul>
        <Link className="all" href="/my">
          내 코스에서 자세히 보기
        </Link>
      </details>
    </section>
  );
}

/** 첫 장의 할 일 한 줄 */
function Row({ row: r, now, onRecord }: { row: ReturnType<typeof pageOf>["rows"][number]; now: string; onRecord: (task: Task) => void }) {
  return (
    <li data-late={(r.task && r.day < now) || undefined} data-done={!r.task || undefined}>
      <b>{monthDay(r.day)}</b>
      <span>
        {r.task ? <TaskLink task={r.task} /> : <Link href="/my">{r.label}</Link>}
        <small>
          {r.task ? leftText(r.day, now) : "마쳤어요"}
          {r.task && sinceText(r.task.since, now)}
        </small>
      </span>
      {r.task?.record && <RecordButton task={r.task} onRecord={onRecord} />}
    </li>
  );
}

function TaskLink({ task }: { task: Task }) {
  return (
    <Link href={task.record ? "/my" : `/${task.id}#${task.leaf}`} prefetch={false}>
      {task.text}
      <Pending />
    </Link>
  );
}

const RecordButton = ({ task, onRecord }: { task: Task; onRecord: (task: Task) => void }) =>
  task.record && (
    <button type="button" className="chip" aria-label={`${task.text}, ${task.record.label}`} onClick={() => onRecord(task)}>
      {task.record.label}
    </button>
  );

/** 첫 장에 없는 다른 코스의 급한 일 */
function Tasks({ name, tasks, now, onRecord }: { name: string; tasks: Task[]; now: string; onRecord: (task: Task) => void }) {
  if (tasks.length === 0) return null;
  return (
    <>
      <h3>
        {name} {tasks.length}개
      </h3>
      <ul className="todo">
        {tasks.slice(0, MAX).map((t) => (
          <li key={`${t.id}/${t.leaf}`} data-late={t.day < now || undefined}>
            <b>{monthDay(t.day)}</b>
            <span>
              <TaskLink task={t} />
              <small>
                {t.title}, {leftText(t.day, now)}
                {sinceText(t.since, now)}
              </small>
            </span>
            <RecordButton task={t} onRecord={onRecord} />
          </li>
        ))}
      </ul>
      {tasks.length > MAX && <Link href="/my">나머지 {tasks.length - MAX}개는 내 코스에서 보기</Link>}
    </>
  );
}

/** 저장할 때의 후보와 이번 측정을 견준다. 서버는 이미 읽어 둔 측정만 돌려준다. */
function useFresh(saved: Saved[]) {
  const ids = saved.map(([id]) => id).join(",");
  const [fresh, setFresh] = useState<Record<string, (Comparable & { live: boolean })[]> | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    fetch(`/api/fresh?courses=${encodeURIComponent(ids)}`, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then(setFresh)
      .catch(() => {});
    return () => stop.abort();
  }, [ids]);
  return saved.flatMap(([id, c]) => (fresh?.[id] ? [{ id, title: `${c.regionName} ${c.courseName} 코스`, unread: fresh[id].some((s) => !s.live), ...findChanges(fresh[id], c.seen) }] : []));
}

function NewPlaces({ rows }: { rows: ReturnType<typeof useFresh> }) {
  if (rows.length === 0) return null;
  const compared = rows.filter((r) => r.compared > 0);
  const unread = rows.filter((r) => r.unread && r.compared === 0);
  return (
    <div className="news">
      <h3>새로 들어온 업체</h3>
      {compared.map((r) => (
        <p key={r.id}>
          {r.added.length > 0 ? (
            <Link href={`/${r.id}#${r.added[0].leaf}`} prefetch={false}>
              {r.added
                .slice(0, MAX)
                .map((a) => a.name)
                .join(", ")}
              {r.added.length > MAX && ` 외 ${r.added.length - MAX}곳`}
              <Pending />
            </Link>
          ) : (
            "없어요."
          )}{" "}
          <small>
            {r.title}, {r.compared}단계를 {monthDay(r.since!)} 후보와 비교했어요.
          </small>
        </p>
      ))}
      {unread.slice(0, MAX).map((r) => (
        <p key={r.id}>
          <Link href={`/${r.id}`} prefetch={false}>
            {r.title}를 열면 확인해요
            <Pending />
          </Link>
        </p>
      ))}
      {compared.length + unread.length === 0 && <p>다음 측정 뒤에 홈을 열면 다시 비교해요.</p>}
    </div>
  );
}

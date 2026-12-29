"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { findChanges, type Comparable } from "@/lib/changes";
import { dot } from "@/lib/genrank";
import type { SavedCourse } from "@/lib/saved";
import { daysUntil, koreanDay, today } from "@/lib/schedule";
import { SOON_DAYS, todoOf, type Task } from "@/lib/todo";
import { Pending } from "./Pending";

const MAX = 3;
/** "2027년 1월 5일 (화)"에서 연도를 뺀다. 오늘과 가까운 날에만 쓴다. */
const shortDay = (day: string) => koreanDay(day).replace(/^\d+년 /, "");

/** 저장한 코스가 있을 때 홈 맨 위에 보이는 오늘 할 일과 새로 들어온 업체 */
export function Today({ saved }: { saved: [id: string, course: SavedCourse][] }) {
  const now = today();
  const { past, today: due, soon, next, undated } = todoOf(saved, now);
  const quiet = past.length + due.length + soon.length === 0;
  return (
    <div className="today">
      <h2>
        오늘 할 일 <small>{koreanDay(now)}</small>
      </h2>
      <Tasks name="오늘 마감" tasks={due} now={now} />
      <Tasks name={`마감 임박, ${SOON_DAYS}일 안`} tasks={soon} now={now} />
      <Tasks name="지난 할 일" tasks={past} now={now} late />
      {quiet && (undated.length < saved.length || next) && (
        <p>
          {SOON_DAYS}일 안에 마감인 일이 없습니다.
          {next && (
            <>
              {" "}
              다음은 {koreanDay(next.day)}까지인 <TaskLink task={next} />
              입니다.
            </>
          )}
        </p>
      )}
      {undated.length > 0 && (
        <p>
          날짜를 넣으면 할 일과 마감을 알려 드립니다.{" "}
          {undated.slice(0, MAX).map((c) => (
            <Link key={c.id} href={`/${c.id}`} prefetch={false}>
              {c.title}에 날짜 넣기
              <Pending />
            </Link>
          ))}
        </p>
      )}
      <NewPlaces saved={saved} />
    </div>
  );
}

function TaskLink({ task }: { task: Task }) {
  return (
    <Link href={`/${task.id}#${task.leaf}`} prefetch={false}>
      {task.label} 고르기
      <Pending />
    </Link>
  );
}

function Tasks({ name, tasks, now, late }: { name: string; tasks: Task[]; now: string; late?: boolean }) {
  if (tasks.length === 0) return null;
  return (
    <section data-late={late}>
      <h3>
        {name} <b>{tasks.length}개</b>
      </h3>
      <ul>
        {tasks.slice(0, MAX).map((t) => {
          const left = daysUntil(t.day, now);
          return (
            <li key={`${t.id}/${t.leaf}`}>
              <TaskLink task={t} />
              <small>
                {t.title}, {shortDay(t.day)}, {left === 0 ? "오늘" : left > 0 ? `${left}일 남음` : `${-left}일 지남`}
              </small>
            </li>
          );
        })}
      </ul>
      {tasks.length > MAX && <Link href="/my">나머지 {tasks.length - MAX}개는 내 코스에서 보기</Link>}
    </section>
  );
}

/** 저장할 때의 후보와 이번 측정을 견준다. 서버는 이미 읽어 둔 측정만 돌려준다. */
function NewPlaces({ saved }: { saved: [id: string, course: SavedCourse][] }) {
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
  if (!fresh) return null;

  const rows = saved.flatMap(([id, c]) => (fresh[id] ? [{ id, title: `${c.regionName} ${c.courseName} 코스`, unread: fresh[id].some((s) => !s.live), ...findChanges(fresh[id], c.seen) }] : []));
  const compared = rows.filter((r) => r.compared > 0);
  const added = compared.reduce((sum, r) => sum + r.added.length, 0);
  const unread = rows.filter((r) => r.unread && r.compared === 0);
  return (
    <section>
      {compared.length > 0 && (
        <>
          <h3>
            {added > 0 ? (
              <>
                저장한 뒤 새로 들어온 업체 <b>{added}곳</b>
              </>
            ) : (
              "새로 들어온 업체가 없습니다"
            )}
          </h3>
          <ul>
            {compared.map((r) => (
              <li key={r.id}>
                {r.added.length > 0 && (
                  <Link href={`/${r.id}#${r.added[0].leaf}`} prefetch={false}>
                    {r.added
                      .slice(0, MAX)
                      .map((a) => a.name)
                      .join(", ")}
                    {r.added.length > MAX && ` 외 ${r.added.length - MAX}곳`}
                    <Pending />
                  </Link>
                )}
                <small>
                  {r.title}, {r.compared}단계를 {dot(r.since!)} 주 후보와 비교
                </small>
              </li>
            ))}
          </ul>
        </>
      )}
      {unread.length > 0 ? (
        <p>
          <small>이번 측정을 아직 읽지 않은 코스가 있습니다. 열면 새로 들어온 업체를 확인합니다.</small>{" "}
          {unread.slice(0, MAX).map((r) => (
            <Link key={r.id} href={`/${r.id}`} prefetch={false}>
              {r.title} 열기
              <Pending />
            </Link>
          ))}
        </p>
      ) : (
        compared.length === 0 && rows.length > 0 && <p><small>새로 들어온 업체는 다음 측정이 나오면 알려 드립니다. 저장할 때와 지금의 측정 주가 같습니다.</small></p>
      )}
    </section>
  );
}

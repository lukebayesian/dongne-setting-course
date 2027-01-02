// 저장한 코스에서 오늘 할 일을 고른다. 브라우저에 저장한 날짜, 고른 업체, 진행 기록만 쓴다.
import { findStep } from "./courses.ts";
import { nextAction, progressOf, type Progress, type ProgressMap } from "./progress.ts";
import { addDays, addMonths, dueDay, isDay, roughDays } from "./schedule.ts";

type Picked = Record<string, { slug: string; name: string }>;
type Saved = { regionName: string; courseName: string; steps: string[]; date?: string; picks?: Picked; savedPicks?: Picked; progress?: ProgressMap };
/** text: 할 일. record: 고른 업체에 할 일이면, 마쳤을 때 남길 기록과 버튼 이름. since: 문의한 날 */
export type Task = { id: string; title: string; leaf: string; text: string; day: string; since?: string; record?: { name: string; label: string; value: Progress } };
export type Todo = {
  past: Task[];
  today: Task[];
  soon: Task[];
  /** 위 셋이 모두 비었을 때 보여 줄 가장 가까운 일 */
  next: Task | null;
  /** 날짜를 넣지 않아 계산하지 못한 코스 */
  undated: { id: string; title: string }[];
};

/** 며칠 안에 닥친 마감을 "마감 임박"으로 볼지 */
export const SOON_DAYS = 7;
/** 이벤트가 이만큼 지난 코스는 더 알리지 않는다. */
const OVER_DAYS = 90;

export const isOver = (date: string | undefined, now: string) => isDay(date) && addDays(date, OVER_DAYS) < now;

/** 한 단계에 남은 일. 업체를 고르고, 문의하고, 예약할 때까지 할 일로 본다. 다 했으면 null */
function taskOf(id: string, c: Saved, leaf: string, date: string): { label: string; day: string; task: Task | null } | null {
  const step = findStep(id.split("/")[1], leaf);
  if (!step) return null;
  const day = dueDay(date, step.due);
  const base = { id, title: `${c.regionName} ${c.courseName} 코스`, leaf, day };
  const pick = (c.savedPicks ?? c.picks ?? {})[leaf];
  if (!pick) return { label: step.label, day, task: { ...base, text: `${step.label} 고르기` } };
  const now = progressOf(c.progress, leaf, pick.slug);
  const next = nextAction(step, pick.name, now?.state);
  return { label: step.label, day, task: next && { ...base, text: next.text, since: now?.state && now.at, record: { name: pick.name, label: next.label, value: { slug: pick.slug, note: now?.note, state: next.state } } } };
}

/** 미리 적어 둔 날짜에서 첫 할 일까지 남기는 날 수 */
const SLACK = 14;
/** 날짜를 안 정했을 때 미리 적어 두는 날. 가장 먼저 할 일의 마감이 2주 남게 잡아, 처음부터 지난 일이 생기지 않게 한다. */
export function guessDay(course: string, steps: string[], now: string): string {
  const first = steps.flatMap((leaf) => findStep(course, leaf)?.due ?? []).sort((a, b) => roughDays(a) - roughDays(b))[0] ?? 0;
  const start = addDays(now, SLACK);
  if (roughDays(first) >= 0) return start;
  return typeof first === "number" ? addDays(start, -first) : addMonths(start, -first.months);
}

/** 준비 수첩의 첫 장. guessed: 날짜를 아직 안 정해 guessDay로 계산했다. late: 기한이 지났는데 남은 일. next: 앞으로 올 가장 가까운 마감 */
export function pageOf(id: string, c: Saved, now: string) {
  const guessed = !isDay(c.date);
  const date = isDay(c.date) ? c.date : guessDay(id.split("/")[1], c.steps, now);
  const rows = c.steps
    .flatMap((leaf) => {
      const row = taskOf(id, c, leaf, date);
      return row ? [{ leaf, ...row }] : [];
    })
    .sort((a, b) => a.day.localeCompare(b.day));
  const left = rows.filter((r) => r.task);
  return { date, guessed, rows, late: left.filter((r) => r.day < now), next: left.find((r) => r.day >= now) ?? null };
}

export function todoOf(courses: [id: string, course: Saved][], now: string): Todo {
  const undated: Todo["undated"] = [];
  const tasks: Task[] = [];
  for (const [id, c] of courses) {
    const title = `${c.regionName} ${c.courseName} 코스`;
    const { date } = c;
    if (!isDay(date)) {
      undated.push({ id, title });
      continue;
    }
    if (isOver(date, now)) continue;
    tasks.push(...c.steps.flatMap((leaf) => taskOf(id, c, leaf, date)?.task ?? []));
  }
  tasks.sort((a, b) => a.day.localeCompare(b.day));
  const limit = addDays(now, SOON_DAYS);
  return {
    past: tasks.filter((t) => t.day < now),
    today: tasks.filter((t) => t.day === now),
    soon: tasks.filter((t) => t.day > now && t.day <= limit),
    next: tasks.find((t) => t.day > limit) ?? null,
    undated,
  };
}

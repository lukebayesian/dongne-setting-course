// 저장한 코스에서 오늘 할 일을 고른다. 브라우저에 저장한 날짜, 고른 업체, 진행 기록만 쓴다.
import { findStep } from "./courses.ts";
import { nextAction, progressOf, type Progress, type ProgressMap } from "./progress.ts";
import { addDays, dueDay, isDay } from "./schedule.ts";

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

/** 업체를 고르고, 문의하고, 예약할 때까지 할 일로 본다. */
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
    if (addDays(date, OVER_DAYS) < now) continue;
    const picks = c.savedPicks ?? c.picks ?? {};
    for (const leaf of c.steps) {
      const step = findStep(id.split("/")[1], leaf);
      if (!step) continue;
      const base = { id, title, leaf, day: dueDay(date, step.due) };
      const pick = picks[leaf];
      if (!pick) {
        tasks.push({ ...base, text: `${step.label} 고르기` });
        continue;
      }
      const now = progressOf(c.progress, leaf, pick.slug);
      const next = nextAction(step, pick.name, now?.state);
      if (next) tasks.push({ ...base, text: next.text, since: now?.state && now.at, record: { name: pick.name, label: next.label, value: { slug: pick.slug, note: now?.note, state: next.state } } });
    }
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

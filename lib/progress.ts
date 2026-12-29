// 고른 뒤의 진행 기록. 문의와 예약을 어디까지 했는지, 짧은 메모와 함께 브라우저에만 남긴다.
import type { StepDef } from "./courses.ts";

/** asked: 문의했다. done: 예약까지 마쳤다(예약이 필요 없는 단계는 확인하거나 다녀왔다). */
export type State = "asked" | "done";
/** slug: 기록한 업체. 다른 업체로 바꾸면 이 기록은 쓰지 않는다. at: 상태를 바꾼 날 */
export type Progress = { slug: string; state?: State; at?: string; note?: string };
export type ProgressMap = Record<string, Progress>;

export const MAX_NOTE = 60;

/** 지금 고른 업체의 기록만 돌려준다. */
export const progressOf = (all: ProgressMap | undefined, leaf: string, slug: string | undefined): Progress | undefined =>
  slug && all?.[leaf]?.slug === slug ? all[leaf] : undefined;

type Once = Pick<StepDef, "once"> | undefined;

/** 누를 수 있는 상태와 그 이름 */
export const statesOf = (step: Once): { state: State; label: string }[] =>
  step?.once ? [{ state: "done", label: step.once.done }] : [{ state: "asked", label: "문의했어요" }, { state: "done", label: "예약했어요" }];

export const stateLabel = (step: Once, state: State | undefined) => statesOf(step).find((s) => s.state === state)?.label;

/** 고른 업체에 다음으로 할 일과, 마쳤을 때 누를 상태. 다 했으면 null */
export function nextAction(step: Once, name: string, state: State | undefined): { text: string; state: State; label: string } | null {
  if (state === "done") return null;
  const states = statesOf(step);
  if (step?.once) return { text: `${name} ${step.once.todo}`, ...states[0] };
  return state === "asked" ? { text: `${name} 예약하기`, ...states[1] } : { text: `${name}에 문의하기`, ...states[0] };
}

/** 고른 단계 가운데 마친 단계의 수 */
export const countDone = (steps: string[], picks: Record<string, { slug: string }>, all: ProgressMap | undefined) =>
  steps.filter((leaf) => progressOf(all, leaf, picks[leaf]?.slug)?.state === "done").length;

// 저장한 뒤 후보에 새로 들어온 업체를 찾는다. 비교할 수 있는 단계만 비교하고, 못 한 단계는 숨기지 않는다.
import type { Business } from "./genrank.ts";

/** 어느 측정 주에 어떤 업체가 후보였는지 */
export type Seen = { week: string; slugs: string[] };
type Step = { leaf: string; label: string; week: string; businesses: Business[]; previous: Seen | null };

export type Changes = {
  added: { leaf: string; label: string; slug: string; name: string }[];
  /** 비교한 단계 수 */
  compared: number;
  /** 저장할 때와 측정 주가 같아 아직 비교할 것이 없는 단계 수 */
  same: number;
  /** 비교한 이전 측정 주. 여러 주가 섞이면 가장 오래된 주 */
  since: string | null;
};

/** seen: 저장할 때의 후보. 없으면 저장본에 있는 이전 주의 후보와 비교한다. */
export function findChanges(steps: Step[], seen: Record<string, Seen> | undefined): Changes {
  const result: Changes = { added: [], compared: 0, same: 0, since: null };
  for (const step of steps) {
    const before = seen?.[step.leaf] ?? step.previous;
    if (!before) continue;
    if (before.week === step.week) result.same += 1;
    if (before.week >= step.week) continue;
    result.compared += 1;
    if (!result.since || before.week < result.since) result.since = before.week;
    for (const b of step.businesses)
      if (!before.slugs.includes(b.slug)) result.added.push({ leaf: step.leaf, label: step.label, slug: b.slug, name: b.name });
  }
  return result;
}

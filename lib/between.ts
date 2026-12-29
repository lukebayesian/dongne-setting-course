// 지금 사는 동네와 새 동네에 같은 질문을 했을 때 무엇이 다른지 문장으로 만든다. 측정된 횟수만 쓰고 점수는 매기지 않는다.
import { josa, placeOf, share } from "./facts.ts";
import type { LeafData } from "./genrank.ts";

type Side = { label: string; data: LeafData };
export type Difference = { leaf: string; title: string; detail: string; week: string; gap: number };
export type Between = {
  from: { slug: string; name: string };
  to: { slug: string; name: string };
  week: string;
  /** 차이가 큰 단계부터 */
  rows: Difference[];
  /** 한쪽 동네에 데이터가 없어 견주지 못한 단계 */
  missing: string[];
};

/** 언급 비율이 이만큼은 달라야 "다르다"고 말한다. 24번 물었으면 4번 차이다. */
const CLEAR = 0.15;

/** 질문에 쓴 동네 이름("수원"). 두 동네의 이름이 같으면 도시를 붙인 이름을 쓴다. */
export function placeNames(from: Side, to: Side): [from: string, to: string] {
  const [a, b] = [placeOf(from.data.question) ?? from.label, placeOf(to.data.question) ?? to.label];
  return a === b ? [from.label, to.label] : [a, b];
}

/** 같은 주에 같은 횟수를 물은 답만 견준다. */
export function difference(step: { leaf: string; label: string }, from: Side, to: Side): Difference | null {
  const [f, t] = [from.data, to.data];
  if (share(f) === 0 || share(t) === 0 || f.week !== t.week || f.asked !== t.asked) return null;
  const [a, b] = placeNames(from, to);
  const [was, now] = [f.businesses[0], t.businesses[0]];
  const gap = share(t) - share(f);
  const row = (title: string, detail: string): Difference => ({ leaf: step.leaf, title: `${step.label}, ${title}`, detail, week: t.week, gap: Math.abs(gap) });
  if (gap >= CLEAR)
    return row(`${josa(b, "이", "가")} 한 곳으로 더 모입니다`, `${josa(a, "은", "는")} 많아야 ${was.mentions}번이었지만, ${josa(b, "은", "는")} ${t.asked}번 중 ${now.mentions}번 같은 곳입니다. ${now.name}입니다.`);
  if (gap <= -CLEAR)
    return row(`${josa(b, "이", "가")} 더 갈립니다`, `${josa(a, "은", "는")} ${f.asked}번 중 ${was.mentions}번 같은 곳이지만, ${josa(b, "은", "는")} 많아야 ${now.mentions}번입니다. ${b}에서는 여러 곳을 비교해 보세요.`);
  // 지점이 다를 수 있어 같은 업체라고 하지 않고 이름만 말한다.
  if (was.name === now.name) return row("두 동네에서 같은 이름이 나옵니다", `두 동네 모두 ${josa(now.name, "이", "가")} 가장 많이 나왔습니다. ${a} ${was.mentions}번, ${b} ${now.mentions}번입니다.`);
  return share(t) >= 0.5
    ? row("두 동네 모두 한 곳으로 모입니다", `${b}에서는 ${josa(now.name, "이", "가")} ${t.asked}번 중 ${now.mentions}번 나왔습니다. ${josa(a, "은", "는")} ${was.mentions}번이었습니다.`)
    : row("두 동네 모두 답이 갈립니다", `${b}에서 가장 많이 나온 ${now.name}도 ${t.asked}번 중 ${now.mentions}번입니다. ${b}에서도 여러 곳을 비교해 보세요.`);
}

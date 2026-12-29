// 지금 사는 동네와 새 동네에 같은 질문을 했을 때 무엇이 다른지 문장으로 만든다. 측정된 횟수만 쓰고 점수는 매기지 않는다.
import { daysUntil } from "./schedule.ts";
import { agrees, josa, placeOf, share } from "./facts.ts";
import { asOf, monthDay, type LeafData } from "./genrank.ts";

type Side = { label: string; data: LeafData };
export type Difference = { leaf: string; title: string; detail: string; /** 숫자의 기준일 */ basis: string; gap: number };
export type Between = {
  from: { slug: string; name: string };
  to: { slug: string; name: string };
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

/** 최근 4주를 모은 숫자라, 두 측정이 이만큼 넘게 떨어지면 겹치는 기간이 없다. */
const WINDOW = 28;

/** 같은 횟수를 물은 답만 견준다. 새 동네의 숫자는 화면의 다른 곳과 같은 측정이어야 해서, 두 동네의 기준일이 다르면 둘 다 적는다. */
export function difference(step: { leaf: string; label: string }, from: Side, to: Side): Difference | null {
  const [f, t] = [from.data, to.data];
  if (share(f) === 0 || share(t) === 0 || Math.abs(daysUntil(f.week, t.week)) >= WINDOW || f.asked !== t.asked) return null;
  const [a, b] = placeNames(from, to);
  const [was, now] = [f.businesses[0], t.businesses[0]];
  const gap = share(t) - share(f);
  const row = (title: string, detail: string): Difference => ({ leaf: step.leaf, title: `${step.label}, ${title}`, detail, basis: f.week === t.week ? asOf(t.week) : `${josa(a, "은", "는")} ${monthDay(f.week)}, ${josa(b, "은", "는")} ${asOf(t.week)}`, gap: Math.abs(gap) });
  const counts = `${t.asked}번 물었을 때 가장 많이 나온 곳이 ${josa(a, "은", "는")} ${was.mentions}번, ${josa(b, "은", "는")} ${now.mentions}번 나왔어요.`;
  const [before, after] = [agrees(f), agrees(t)];
  // 지점이 다를 수 있어 같은 업체라고 하지 않고 이름만 말한다.
  if (was.name === now.name) return row("두 동네에서 같은 이름이 나와요", `두 동네 모두 ${josa(now.name, "이", "가")} 가장 많이 나왔어요. ${josa(a, "은", "는")} ${was.mentions}번, ${josa(b, "은", "는")} ${now.mentions}번이에요.`);
  if (before !== after && Math.abs(gap) < CLEAR) return row("두 동네가 비슷해요", `${counts} 직접 비교해 보세요.`);
  const who = before === after ? "두 동네 모두 " : `${b}에서는 `;
  return after
    ? row(`${who}AI들이 대체로 같은 곳을 말해요`, `${counts} ${b}에서는 ${josa(now.name, "이에요", "예요")}.`)
    : row(`${who}AI마다 다른 곳을 말해요`, `${counts} 직접 비교해 보세요.`);
}

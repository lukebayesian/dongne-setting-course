// "이 동네에서만 보이는 것". 측정된 횟수만으로 계산하고, 없는 점수나 평가는 만들지 않는다.
import type { Seen } from "./changes.ts";
import { asOf, type Business, type LeafData } from "./genrank.ts";

/** links: 근거가 된 질문. 화면에서 GenRank.com 질문 페이지로 잇는다. */
export type Fact = { title: string; detail: string; basis: string; week: string; links: { leaf: string; label: string }[] };
type Step = { leaf: string; label: string; data: LeafData; previous?: Seen | null };
/** 같은 질문을 한 다른 지역들. typical은 가장 많이 언급된 업체의 언급 비율 중간값이다. */
export type Benchmark = { regions: number; typical: number; week: string };

export const share = (d: LeafData) => (d.asked > 0 && d.businesses[0] ? d.businesses[0].mentions / d.asked : 0);
/** 물은 횟수의 절반 넘게 같은 업체가 나오면 "대체로 같은 곳을 말한다"고 쓴다. */
export const agrees = (d: LeafData) => share(d) >= 0.5;
/** 다른 지역과 이만큼은 달라야 "다르다"고 말한다. */
const CLEAR_GAP = 0.1;
const MIN_REGIONS = 10;

export function benchmark(leaves: LeafData[]): Benchmark | null {
  const shares = leaves.map(share).filter((s) => s > 0).sort((a, b) => a - b);
  if (shares.length < MIN_REGIONS) return null;
  const mid = shares.length >> 1;
  const typical = shares.length % 2 ? shares[mid] : (shares[mid - 1] + shares[mid]) / 2;
  return { regions: shares.length, typical, week: leaves.map((l) => l.week).sort().at(-1)! };
}

/** 기준일이 다른 숫자는 견주지 않는다. 한 화면에 날짜가 섞이지 않게 한다. */
const sameWeek = (data: LeafData, b: Benchmark | null) => (b?.week === data.week ? b : null);

/** 가장 많이 언급된 업체의 언급 비율이 다른 지역보다 얼마나 높은지. 음수면 답이 더 갈린다. */
const gapOf = (data: LeafData, b: Benchmark | null) => (b && share(data) > 0 ? share(data) - b.typical : 0);

const usualOf = (data: LeafData, b: Benchmark) => Math.round(b.typical * data.asked);
const agreement = (data: LeafData) => {
  const { aiCount } = data.businesses[0];
  return aiCount === data.panel ? `AI 서비스 ${data.panel}종이 모두 말했어요.` : `AI 서비스 ${data.panel}종 중 ${aiCount}종이 말했어요.`;
};
const basisOf = (data: LeafData, b: Benchmark | null) =>
  `언급 ${data.businesses[0].mentions}번 / 질문 ${data.asked}번` + (b ? ` · 다른 지역 ${b.regions}곳의 중간값 ${usualOf(data, b)}번` : "");

/** 답이 한 업체로 모인 단계 */
function gathered(step: Step, b: Benchmark | null): Fact {
  const [top] = step.data.businesses;
  const more = b ? top.mentions - usualOf(step.data, b) : 0;
  return {
    title: agrees(step.data) ? `${step.label}, AI들이 대체로 같은 곳을 말해요` : `${step.label}, AI에게 ${step.data.asked}번 물었더니 ${top.mentions}번 같은 곳이에요`,
    detail:
      `${step.data.asked}번 물었을 때 ${josa(top.name, "이", "가")} ${top.mentions}번 나왔어요. ` +
      (b ? `다른 지역은 보통 ${usualOf(step.data, b)}번${more > 0 ? `이라 ${more}번 더 많아요` : "이에요"}. ` : "") +
      agreement(step.data),
    basis: basisOf(step.data, b),
    week: step.data.week,
    links: [step],
  };
}

/** 답이 여러 업체로 갈린 단계 */
function scattered(step: Step, b: Benchmark | null): Fact {
  const [top] = step.data.businesses;
  const less = b ? usualOf(step.data, b) - top.mentions : 0;
  return {
    title: agrees(step.data) ? `${step.label}, AI가 말한 이름이 ${step.data.named}곳이나 돼요` : `${step.label}, AI마다 다른 곳을 말해요`,
    detail:
      `이름이 ${step.data.named}곳이나 나왔고, 가장 많이 나온 ${top.name}도 ${step.data.asked}번 중 ${top.mentions}번이에요. ` +
      (b && less > 0 ? `다른 지역은 보통 ${usualOf(step.data, b)}번이라 ${less}번 적어요. ` : "") +
      "직접 비교해 보세요.",
    basis: basisOf(step.data, b),
    week: step.data.week,
    links: [step],
  };
}

export function findFacts(steps: Step[], others: (leaf: string) => Benchmark | null): Fact[] {
  const measured = steps
    .filter((s) => share(s.data) > 0)
    .map((step) => {
      const b = sameWeek(step.data, others(step.leaf));
      return { step, b, share: share(step.data), gap: gapOf(step.data, b) };
    });
  if (measured.length === 0) return [];
  const facts: { fact: Fact; weight: number }[] = [];

  // 다른 지역과 뚜렷이 다른 단계를 먼저 찾고, 없으면 이 코스 안에서 가장 모이고 가장 갈리는 단계를 쓴다.
  const byGap = [...measured].sort((a, b) => b.gap - a.gap);
  const byShare = [...measured].sort((a, b) => b.share - a.share);
  const high = byGap[0].gap >= CLEAR_GAP ? byGap[0] : byShare[0];
  const low = byGap.at(-1)!.gap <= -CLEAR_GAP ? byGap.at(-1)! : byShare.at(-1)!;
  facts.push({ fact: gathered(high.step, high.b), weight: high.gap });
  if (low !== high) facts.push({ fact: scattered(low.step, low.b), weight: -low.gap });
  facts.sort((a, b) => b.weight - a.weight);

  const agreed = measured.flatMap(({ step }) => {
    const all = step.data.panel > 1 && step.data.businesses.find((b) => b.aiCount === step.data.panel);
    return all ? [{ step, name: all.name, mentions: all.mentions }] : [];
  });
  const { panel, week } = (agreed[0]?.step ?? measured[0].step).data;
  if (agreed.length > 0) {
    const shown = agreed.slice(0, 3);
    facts.push({
      weight: 0,
      fact: {
        title: `AI 서비스 ${panel}종이 모두 언급한 후보가 있는 단계는 ${measured.length}단계 중 ${agreed.length}단계`,
        detail: `${shown.map((a) => `${a.step.label}의 ${a.name}`).join(", ")}${agreed.length > shown.length ? " 등" : ""}입니다.${agreed.length < measured.length ? ` 나머지 단계의 후보 가운데는 ${panel}종이 모두 언급한 업체가 없습니다.` : ""}`,
        basis: `${shown.map((a) => `${a.name} ${a.mentions}번`).join(", ")} 언급 · AI 서비스 ${panel}종 중 ${panel}종`,
        week,
        links: shown.map((a) => a.step),
      },
    });
  }

  const entered = measured.flatMap(({ step }) => {
    const { previous } = step;
    if (!previous || previous.week >= step.data.week) return [];
    return step.data.businesses.filter((b) => !previous.slugs.includes(b.slug)).map((b) => ({ step, b }));
  });
  if (entered.length > 0) {
    const shown = entered.slice(0, 3);
    facts.push({
      weight: 0,
      fact: {
        title: `지난 측정에는 없던 업체 ${entered.length}곳이 후보에 새로 들어왔습니다`,
        detail: `${shown.map((e) => `${e.step.label}의 ${e.b.name}`).join(", ")}${entered.length > shown.length ? " 등" : ""}입니다.`,
        basis: `${shown.map((e) => `${e.b.name} ${e.b.mentions}번`).join(", ")} 언급 · 단계마다 후보 3곳 비교`,
        week: entered[0].step.data.week,
        links: [...new Map(shown.map((e) => [e.step.leaf, e.step])).values()],
      },
    });
  }
  return facts.map(({ fact }) => ({ ...fact, links: fact.links.map(({ leaf, label }) => ({ leaf, label })) }));
}

/** 공유하는 그림에 넣는 사실 하나. 그 코스에서 다른 지역과 차이가 가장 큰 단계이고, 같은 기준일의 다른 지역이 없으면 답이 가장 모인 단계다. */
export type Standout = { label: string; name: string; mentions: number; asked: number; week: string; usual: { regions: number; mentions: number; week: string } | null };

export function standout(steps: Step[], others: (leaf: string) => Benchmark | null): Standout | null {
  const [best] = steps
    .filter((step) => share(step.data) > 0)
    .map((step) => {
      const b = sameWeek(step.data, others(step.leaf));
      return { step, b, gap: Math.abs(gapOf(step.data, b)) };
    })
    .sort((x, y) => y.gap - x.gap || share(y.step.data) - share(x.step.data));
  if (!best) return null;
  const { label, data } = best.step;
  const [top] = data.businesses;
  return { label, name: top.name, mentions: top.mentions, asked: data.asked, week: data.week, usual: best.b && { regions: best.b.regions, mentions: usualOf(data, best.b), week: best.b.week } };
}

/** 그림에 쓰는 글. 막대의 전체 길이는 물은 횟수(asked)다. 예전에 저장한 코스에는 기준일이 다른 중간값이 남아 있을 수 있어 뺀다. */
export const standoutText = (s: Standout) => ({
  title: `${s.label}, AI에게 ${s.asked}번 물었더니`,
  bars: [
    { label: `가장 많이 나온 ${s.name}`, mentions: s.mentions },
    ...(s.usual?.week === s.week ? [{ label: `다른 지역 ${s.usual.regions}곳의 중간값`, mentions: s.usual.mentions }] : []),
  ],
  source: `출처: GenRank.com, ${asOf(s.week)}`,
});

export type Side = { region: string; place: string; question: string; week: string; asked: number; top: Business };
/** topic: 질문에서 동네를 뺀 말. "사진관" */
export type Contrast = { leaf: string; topic: string; high: Side; low: Side; usual: { regions: number; mentions: number } | null };
type Region = { region: string; data: LeafData };

/** 두 동네의 답이 이만큼은 달라야 홈에 올린다. */
const CLEAR_CONTRAST = 0.3;

/** "일산 카페 추천해 줘" → ["일산", "카페"] */
function split(question: string): [place: string, topic: string] | null {
  const m = question.match(/^(\S+) (.+) 추천해 줘$/);
  return m && [m[1], m[2]];
}

/** 질문에 쓴 동네 이름 */
export const placeOf = (question: string) => split(question)?.[0];

/** 받침이 있으면 앞의 조사, 없으면 뒤의 조사를 붙인다. */
export const josa = (word: string, closed: string, open: string) => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0 ? closed : open);

/** 같은 질문을 한 동네 가운데 답이 갈린 곳. 갈렸다는 것은 가장 많이 나온 업체도 물은 횟수의 절반이 안 된다는 뜻이다. */
export type Tally = { regions: number; split: number };

/** 기준일이 week인 숫자만으로 센다. 다른 날짜가 하나라도 섞여 있으면 세지 않는다. */
export function tally(leaves: LeafData[], week: string): Tally | null {
  const measured = leaves.filter((d) => share(d) > 0);
  if (measured.length < MIN_REGIONS || measured.some((d) => d.week !== week)) return null;
  return { regions: measured.length, split: measured.filter((d) => !agrees(d)).length };
}

export const spreadOf = (high: LeafData, low: LeafData) => share(high) - share(low);

/** 같은 질문을 한 지역들 가운데 답이 가장 모인 곳과 가장 갈린 곳. 지역이 적으면 고르지 않는다. */
export function extremes(regions: Region[]): { high: Region; low: Region } | null {
  const measured = regions.filter((r) => share(r.data) > 0).sort((a, b) => share(b.data) - share(a.data));
  return measured.length < MIN_REGIONS ? null : { high: measured[0], low: measured.at(-1)! };
}

/** 홈의 대표 사실. 같은 주에 같은 횟수를 물은 두 동네의 차이가 뚜렷할 때만 만든다. */
export function contrast(leaf: string, high: Region, low: Region, b: Benchmark | null): Contrast | null {
  const [h, l] = [split(high.data.question), split(low.data.question)];
  if (!h || !l || h[1] !== l[1] || high.data.week !== low.data.week || high.data.asked !== low.data.asked) return null;
  if (share(low.data) === 0 || spreadOf(high.data, low.data) < CLEAR_CONTRAST) return null;
  const { asked, week } = high.data;
  const side = ({ region, data }: Region, place: string): Side => ({ region, place, question: data.question, week, asked, top: data.businesses[0] });
  const usual = sameWeek(high.data, b);
  return {
    leaf,
    topic: h[1],
    high: side(high, h[0]),
    low: side(low, l[0]),
    usual: usual && { regions: usual.regions, mentions: Math.round(usual.typical * asked) },
  };
}

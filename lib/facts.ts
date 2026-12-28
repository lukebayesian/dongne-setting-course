// "이 동네에서만 보이는 것". 측정된 횟수만으로 계산하고, 없는 점수나 평가는 만들지 않는다.
import { dot, type LeafData } from "./genrank.ts";

export type Fact = { title: string; detail: string; basis: string; leaf: string };
type Step = { leaf: string; label: string; data: LeafData };
/** 같은 질문을 한 다른 지역들. typical은 가장 많이 언급된 업체의 언급 비율 중간값이다. */
export type Benchmark = { regions: number; typical: number; week: string };

const share = (d: LeafData) => (d.asked > 0 && d.businesses[0] ? d.businesses[0].mentions / d.asked : 0);
/** 다른 지역보다 이만큼은 높아야 "다르다"고 말한다. */
const CLEAR_GAP = 0.1;
const MIN_REGIONS = 10;

export function benchmark(leaves: LeafData[]): Benchmark | null {
  const shares = leaves.map(share).filter((s) => s > 0).sort((a, b) => a - b);
  if (shares.length < MIN_REGIONS) return null;
  const mid = shares.length >> 1;
  const typical = shares.length % 2 ? shares[mid] : (shares[mid - 1] + shares[mid]) / 2;
  return { regions: shares.length, typical, week: leaves.map((l) => l.week).sort().at(-1)! };
}

export function findFacts(steps: Step[], others: (leaf: string) => Benchmark | null): Fact[] {
  const measured = steps.filter((s) => share(s.data) > 0);
  if (measured.length === 0) return [];
  const facts: Fact[] = [];
  const count = (s: Step) => `언급 ${s.data.businesses[0].mentions}번 / 질문 ${s.data.asked}번 · 측정 주 ${dot(s.data.week)}`;
  const used = new Set<string>();
  const add = (step: Step, title: string, detail: string, basis: string) => {
    used.add(step.leaf);
    facts.push({ title, detail, basis, leaf: step.leaf });
  };

  const gap = measured
    .flatMap((s) => {
      const b = others(s.leaf);
      return b ? [{ s, b, by: share(s.data) - b.typical }] : [];
    })
    .sort((a, b) => b.by - a.by)[0];
  if (gap && gap.by >= CLEAR_GAP) {
    const usual = Math.round(gap.b.typical * gap.s.data.asked);
    add(
      gap.s,
      `다른 동네보다 답이 한 곳에 모인 단계는 ${gap.s.label}`,
      `${gap.s.data.businesses[0].name} 언급이 ${gap.s.data.asked}번 중 ${gap.s.data.businesses[0].mentions}번입니다. 다른 지역 ${gap.b.regions}곳에서 가장 많이 언급된 업체는 보통 ${usual}번입니다.`,
      `${count(gap.s)} · 다른 지역은 ${dot(gap.b.week)} 주의 중간값`,
    );
  }

  const byShare = [...measured].sort((a, b) => share(b.data) - share(a.data));
  const first = byShare[0];
  if (!used.has(first.leaf)) {
    const b = others(first.leaf);
    add(
      first,
      `AI의 답이 가장 모이는 단계는 ${first.label}`,
      `AI에게 ${first.data.asked}번 물었더니 ${first.data.businesses[0].mentions}번 ${first.data.businesses[0].name}의 이름이 나왔습니다.${b ? ` 다른 지역 ${b.regions}곳에서 가장 많이 언급된 업체는 보통 ${Math.round(b.typical * first.data.asked)}번입니다.` : ""}`,
      count(first) + (b ? ` · 다른 지역은 ${dot(b.week)} 주의 중간값` : ""),
    );
  }

  const agreed = measured.flatMap((s) => {
    const all = s.data.panel > 1 && s.data.businesses.find((b) => b.aiCount === s.data.panel);
    return all ? [{ ...s, name: all.name }] : [];
  });
  if (agreed.length > 0) {
    const panel = agreed[0].data.panel;
    facts.push({
      title: `AI ${panel}곳이 모두 언급한 후보가 있는 단계는 ${measured.length}단계 중 ${agreed.length}단계`,
      detail: agreed.slice(0, 3).map((s) => `${s.label}의 ${s.name}`).join(", ") + (agreed.length > 3 ? " 등입니다." : "입니다."),
      basis: `AI ${panel}곳 중 ${panel}곳 언급 · 측정 주 ${dot(agreed[0].data.week)}`,
      leaf: agreed[0].leaf,
    });
  }

  const last = byShare.at(-1)!;
  if (!used.has(last.leaf)) {
    add(
      last,
      `AI의 답이 가장 갈리는 단계는 ${last.label}`,
      `가장 많이 나온 업체도 ${last.data.asked}번 중 ${last.data.businesses[0].mentions}번뿐이고, 언급된 업체는 ${last.data.named}곳입니다. 여러 곳을 비교해 보세요.`,
      count(last),
    );
  }
  return facts;
}

// GenRank 응답을 화면에 쓸 만큼만 줄이는 순수 함수와 타입. 네트워크 호출은 없다.

import { isNotAPlace } from "./not-a-place.ts";

export const GENRANK = "https://www.genrank.com";

export type Business = {
  name: string;
  slug: string;
  mentions: number;
  /** 최근 4주에 이 업체를 언급한 AI의 수. 지금 측정 중인 AI만 센다. */
  aiCount: number;
};
export type LeafData = {
  question: string;
  week: string;
  fromWeek: string;
  toWeek: string;
  /** 언급 횟수가 많은 순서로 최대 3곳 */
  businesses: Business[];
};
export type RegionData = {
  slug: string;
  name: string;
  fullName: string;
  collectedAt: string;
  leaves: Record<string, LeafData>;
};

export type ApiResult = {
  question: { slug: string; text: string };
  week_start: string;
  models: { model_id: string }[];
  cells_4w: {
    from_week: string;
    to_week: string;
    cells: { entity_id: string; model_id: string; mentions: number }[];
  };
  entities: { id: string; slug: string; name: string }[];
};

const MAX_BUSINESSES = 3;

export function summarize(result: ApiResult): LeafData {
  const current = new Set(result.models.map((m) => m.model_id));
  const tally = new Map<string, { mentions: number; aiCount: number }>();
  for (const cell of result.cells_4w.cells) {
    // 창 안에는 측정에서 빠진 옛 AI의 칸도 섞여 있다.
    if (!current.has(cell.model_id) || cell.mentions < 1) continue;
    const row = tally.get(cell.entity_id) ?? { mentions: 0, aiCount: 0 };
    row.mentions += cell.mentions;
    row.aiCount += 1;
    tally.set(cell.entity_id, row);
  }

  const businesses = result.entities
    .flatMap((e) => {
      const row = tally.get(e.id);
      return row && !isNotAPlace(e.name) ? [{ ...e, ...row }] : [];
    })
    .sort((a, b) => b.mentions - a.mentions || b.aiCount - a.aiCount || a.name.localeCompare(b.name, "ko"))
    .slice(0, MAX_BUSINESSES)
    .map(({ name, slug, mentions, aiCount }) => ({ name, slug, mentions, aiCount }));

  return {
    question: result.question.text,
    week: result.week_start,
    fromWeek: result.cells_4w.from_week,
    toWeek: result.cells_4w.to_week,
    businesses,
  };
}

export const evidence = (b: Pick<Business, "mentions" | "aiCount">) =>
  `AI ${b.aiCount}곳이 최근 4주에 ${b.mentions}번 언급`;

export const leafUrl = (leaf: string, region: string) => `${GENRANK}/ko-kr/c/${leaf}/r/${region}`;
export const businessUrl = (slug: string) => `${GENRANK}/ko-kr/e/${encodeURIComponent(slug)}`;
export const regionUrl = (region: string) => `${GENRANK}/ko-kr/r/${region}`;

/** "2026-12-20" → "2026.12.20" */
export const dot = (day: string) => day.replaceAll("-", ".");

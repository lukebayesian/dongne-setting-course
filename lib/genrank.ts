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
  /** 최근 4주에 AI에게 물은 횟수. 업체의 언급 횟수는 이 숫자를 넘지 않는다. */
  asked: number;
  /** 지금 측정 중인 AI의 수 */
  panel: number;
  /** 한 번이라도 언급된 업체의 수 (앱과 플랫폼 제외) */
  named: number;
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
    cells: { entity_id: string; model_id: string; trials: number; mentions: number }[];
  };
  entities: { id: string; slug: string; name: string }[];
};

const MAX_BUSINESSES = 3;

export function summarize(result: ApiResult): LeafData {
  const current = new Set(result.models.map((m) => m.model_id));
  const tally = new Map<string, { mentions: number; aiCount: number }>();
  const trials = new Map<string, number>();
  for (const cell of result.cells_4w.cells) {
    // 창 안에는 측정에서 빠진 옛 AI의 칸도 섞여 있다.
    if (!current.has(cell.model_id)) continue;
    trials.set(cell.model_id, Math.max(trials.get(cell.model_id) ?? 0, cell.trials));
    if (cell.mentions < 1) continue;
    const row = tally.get(cell.entity_id) ?? { mentions: 0, aiCount: 0 };
    row.mentions += cell.mentions;
    row.aiCount += 1;
    tally.set(cell.entity_id, row);
  }

  const named = result.entities
    .flatMap((e) => {
      const row = tally.get(e.id);
      return row && !isNotAPlace(e.name) ? [{ ...e, ...row }] : [];
    })
    .sort((a, b) => b.mentions - a.mentions || b.aiCount - a.aiCount || a.name.localeCompare(b.name, "ko"));
  const businesses = named
    .slice(0, MAX_BUSINESSES)
    .map(({ name, slug, mentions, aiCount }) => ({ name, slug, mentions, aiCount }));

  return {
    question: result.question.text,
    week: result.week_start,
    fromWeek: result.cells_4w.from_week,
    toWeek: result.cells_4w.to_week,
    asked: [...trials.values()].reduce((sum, n) => sum + n, 0),
    panel: result.models.length,
    named: named.length,
    businesses,
  };
}

export const evidence = (b: Pick<Business, "mentions" | "aiCount">) =>
  `AI 서비스 ${b.aiCount}종이 최근 4주에 ${b.mentions}번 언급`;

/** 업종과 지역으로 만든 질문의 이름. API와 GenRank.com 주소에 똑같이 쓴다. */
export const questionSlug = (leaf: string, region: string) => `${leaf}--${region}`;
export const questionUrl = (leaf: string, region: string) => `${GENRANK}/ko-kr/q/${questionSlug(leaf, region)}`;
export const businessUrl = (slug: string) => `${GENRANK}/ko-kr/e/${encodeURIComponent(slug)}`;
export const regionUrl = (region: string) => `${GENRANK}/ko-kr/r/${region}`;

/** 한국 시간으로 이번 주 일요일. GenRank의 한 주는 일요일 0시에 시작한다. */
export function currentWeek(now = Date.now()): string {
  const kst = new Date(now + 9 * 60 * 60 * 1000);
  kst.setUTCDate(kst.getUTCDate() - kst.getUTCDay());
  return kst.toISOString().slice(0, 10);
}

/** 다음 측정 주가 시작하는 일요일 */
export function nextWeek(now = Date.now()): string {
  return currentWeek(now + 7 * 24 * 60 * 60 * 1000);
}

/** 새 측정이 언제 나오는지. 코스와 내 코스에서 같은 말로 알린다. */
export const NEW_WEEK = "새 측정은 매주 일요일에 시작해요.";

/** "2026-12-20" → "2026.12.20" */
export const dot = (day: string) => day.replaceAll("-", ".");

/** "2026-12-27" → "12월 27일" */
export const monthDay = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;
/** 측정이 시작된 날. "2026-12-27" → "12월 27일 기준" */
export const asOf = (day: string) => `${monthDay(day)} 기준`;

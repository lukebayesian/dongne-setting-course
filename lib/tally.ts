// 첫 화면 맨 위의 "N개 동네 중 M곳". 저장해 둔 측정만으로 세며, 판정 기준은 docs/tally.md에 있다.
import { agrees, share } from "./facts.ts";
import type { RegionData } from "./genrank.ts";

/** 모든 동네에 똑같이 묻는 대표 질문(사진관) */
export const QUESTION = "services-events-photography";
const MIN_REGIONS = 10;

/** wide: 부산광역시처럼 시·도 전체를 물은 것. 동네가 아니라서 세지 않는다. */
export type TallyRow = { slug: string; name: string; wide: boolean; week: string; asked: number; top: string; topSlug: string; mentions: number; split: boolean };
export type Nationwide = {
  question: string;
  fromWeek: string;
  toWeek: string;
  asked: number;
  regions: number;
  split: number;
  /** 시·도 전체까지 넣고 셌을 때 */
  withWide: { regions: number; split: number };
  /** 대표 질문의 측정이 저장돼 있지 않은 곳 */
  unmeasured: string[];
  rows: TallyRow[];
};

export function nationwide(all: RegionData[]): Nationwide | null {
  const sorted = [...all].sort((a, b) => (a.slug < b.slug ? -1 : 1));
  const rows: TallyRow[] = [];
  const unmeasured: string[] = [];
  for (const region of sorted) {
    const data = region.leaves[QUESTION];
    if (!data || share(data) === 0) {
      unmeasured.push(region.fullName);
      continue;
    }
    const [top] = data.businesses;
    rows.push({ slug: region.slug, name: region.fullName, wide: region.name === region.fullName, week: data.week, asked: data.asked, top: top.name, topSlug: top.slug, mentions: top.mentions, split: !agrees(data) });
  }
  const towns = rows.filter((r) => !r.wide);
  if (towns.length < MIN_REGIONS) return null;
  const count = (list: TallyRow[]) => ({ regions: list.length, split: list.filter((r) => r.split).length });
  const weeks = towns.map((r) => r.week).sort();
  return {
    question: QUESTION,
    fromWeek: weeks[0],
    toWeek: weeks.at(-1)!,
    asked: Math.max(...towns.map((r) => r.asked)),
    ...count(towns),
    withWide: count(rows),
    unmeasured,
    rows,
  };
}

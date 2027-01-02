// 업체의 공식 안내에서 직접 확인한 결과. GenRank 데이터가 아니며, 결과는 data/checks.json, 기준은 docs/checks.md에 있다.
import data from "../data/checks.json" with { type: "json" };
import { josa } from "./facts.ts";

export type Status = "confirmed" | "not_found" | "unchecked";
/** looked: 우리가 찾아본 업체. 아니면 확인일을 보여 주지 않는다. */
export type Check = { slug: string; leaf: string; status: Status; sources: { url: string; label: string }[]; note?: string; looked: boolean; checkedAt?: string };

export const CHECKED_AT: string = data.checkedAt;
/** 확인일이 따로 없는 항목은 파일의 확인일이다. */
export const CHECKS = (data.items as (Omit<Check, "looked"> & { name: string })[]).map((c) => ({ ...c, looked: true, checkedAt: c.checkedAt ?? CHECKED_AT }));
export const STATUS_TEXT: Record<Status, string> = { confirmed: "확인됨", not_found: "공식 안내에서 확인 안 됨", unchecked: "미확인" };

/** 결혼 코스에서 단계마다 업체에 바라는 일 */
const PURPOSE: Record<string, string> = {
  "services-events-wedding": "예식 진행",
  "services-events-photography": "웨딩 촬영",
  "services-realestate-agents": "신혼집 중개",
  "services-beauty-skincare": "웨딩 관리",
  "services-home-remodeling": "신혼집 인테리어",
  "services-events-florists": "부케 제작",
  "services-beauty-hair": "신부·혼주 헤어",
};

export const purposeOf = (course: string, leaf: string): string | undefined => (course === "wedding" ? PURPOSE[leaf] : undefined);

export const checkOf = (slug: string, leaf: string): Check =>
  CHECKS.find((c) => c.slug === slug && c.leaf === leaf) ?? { slug, leaf, status: "unchecked", sources: [], looked: false };

/** 업체들의 확인 결과를 표시별로 센다. */
export function countChecks(slugs: string[], leaf: string): Record<Status, number> {
  const count = { confirmed: 0, not_found: 0, unchecked: 0 };
  for (const slug of slugs) count[checkOf(slug, leaf).status]++;
  return count;
}

/** 전화로 물어볼 첫 질문. 확인하지 못한 것을 업체가 안 한다고 말하지 않는다. */
export function phoneQuestion(purpose: string, status: Status): string {
  if (status === "confirmed") return `공식 안내에서 ${josa(purpose, "을", "를")} 봤어요. 원하는 날짜에 가능한가요, 비용에는 무엇이 들어가나요?`;
  if (status === "not_found") return `공식 안내에서는 ${purpose} 내용을 찾지 못했어요. ${purpose}도 하시나요?`;
  return `${josa(purpose, "이", "가")} 가능한가요? 가능하다면 비용이 어느 정도인지 알려 주세요.`;
}

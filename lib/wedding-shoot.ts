// 비교 창의 웨딩 촬영 안내. GenRank 데이터에는 촬영 종류가 없어, 업체의 공식 안내에서 직접 확인한 곳만 적는다.
// 2026년 12월 30일에 마포와 수원의 후보를 찾아봤고, 공식 안내에서 웨딩 촬영을 확인한 곳은 아직 없다.

/** 업체 slug → 웨딩 촬영을 안내하는 공식 페이지 주소 */
const CONFIRMED: Record<string, string> = {};

/** 웨딩 촬영을 따로 확인해야 하는 단계인지 */
export const needsShootCheck = (course: string, leaf: string) => course === "wedding" && leaf === "services-events-photography";
export const shootPage = (slug: string): string | undefined => CONFIRMED[slug];

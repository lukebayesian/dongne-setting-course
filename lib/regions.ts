// 지역 이름 표시. "서구", "중구"처럼 여러 도시에 있는 이름은 도시를 붙여 구분한다.

const SIDO: [prefix: string, short: string][] = [
  ["서울", "서울"], ["경기", "경기"], ["인천", "인천"], ["부산", "부산"], ["대구", "대구"], ["광주", "광주"],
  ["대전", "대전"], ["울산", "울산"], ["세종", "세종"], ["강원", "강원"], ["충청북", "충북"], ["충청남", "충남"],
  ["전북", "전북"], ["전라북", "전북"], ["전라남", "전남"], ["경상북", "경북"], ["경상남", "경남"], ["제주", "제주"],
];
const ORDER = [...new Set(SIDO.map(([, short]) => short))];

type Named = { name: string; fullName: string };

export function sidoOf({ fullName }: Named): string {
  return SIDO.find(([prefix]) => fullName.startsWith(prefix))?.[1] ?? fullName.split(" ")[0];
}

/** "광주광역시 서구" → "광주 서구", "부산광역시" → "부산", "경기도 수원시" → "수원시" */
export function displayName(region: Named): string {
  if (region.name === region.fullName) return sidoOf(region);
  return /(특별시|광역시)$/.test(region.fullName.split(" ")[0]) ? `${sidoOf(region)} ${region.name}` : region.name;
}

/** 띄어쓰기와 상관없이 "강남", "서울 강남구", "경기 수원"으로 찾는다. */
export function matchesRegion(region: Named, query: string): boolean {
  const squash = (s: string) => s.replace(/\s/g, "");
  const wanted = squash(query);
  return [region.fullName, sidoOf(region) + region.name].some((name) => squash(name).includes(wanted));
}

/** 시도 순서대로 묶는다. 도시 전체가 있으면 그 묶음의 맨 앞에 둔다. */
export function groupBySido<T extends Named>(regions: T[]): { sido: string; regions: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const r of regions) groups.set(sidoOf(r), [...(groups.get(sidoOf(r)) ?? []), r]);
  const rank = (sido: string) => (ORDER.includes(sido) ? ORDER.indexOf(sido) : ORDER.length);
  const whole = (r: T) => (r.name === r.fullName ? 0 : 1);
  return [...groups]
    .map(([sido, list]) => ({
      sido,
      regions: list.sort((a, b) => whole(a) - whole(b) || a.name.localeCompare(b.name, "ko")),
    }))
    .sort((a, b) => rank(a.sido) - rank(b.sido));
}

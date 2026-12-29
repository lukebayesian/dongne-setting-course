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

const squash = (s: string) => s.replace(/\s/g, "");
const namesOf = (region: Named) => [region.fullName, sidoOf(region) + region.name].map(squash);

/** 띄어쓰기와 상관없이 "강남", "서울 강남구", "경기 수원"으로 찾는다. */
export function matchesRegion(region: Named, query: string): boolean {
  const wanted = squash(query);
  return namesOf(region).some((name) => name.includes(wanted));
}

const INITIAL = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const VOWEL = ["ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅗㅏ", "ㅗㅐ", "ㅗㅣ", "ㅛ", "ㅜ", "ㅜㅓ", "ㅜㅔ", "ㅜㅣ", "ㅠ", "ㅡ", "ㅡㅣ", "ㅣ"];
const FINAL = ["", "ㄱ", "ㄲ", "ㄱㅅ", "ㄴ", "ㄴㅈ", "ㄴㅎ", "ㄷ", "ㄹ", "ㄹㄱ", "ㄹㅁ", "ㄹㅂ", "ㄹㅅ", "ㄹㅌ", "ㄹㅍ", "ㄹㅎ", "ㅁ", "ㅂ", "ㅂㅅ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

/** 자판을 누른 순서대로 푼 글자. "원" → "ㅇㅜㅓㄴ" */
const keys = (text: string) =>
  [...text].map((char) => {
    const n = char.charCodeAt(0) - 0xac00;
    return n < 0 || n > 11171 ? char : INITIAL[Math.floor(n / 588)] + VOWEL[Math.floor((n % 588) / 28)] + FINAL[n % 28];
  }).join("");
const initials = (text: string) => [...text].map((char) => keys(char)[0]).join("");

/** 치는 대로 좁힌다. 그대로 맞는 곳이 없으면, 아직 다 치지 않은 글자("수우" → 수원)와 첫소리("ㅅㅇ")로 찾는다. */
export function searchRegions<T extends Named>(regions: T[], query: string): T[] {
  const wanted = squash(query);
  if (!wanted) return [];
  const exact = regions.filter((r) => matchesRegion(r, wanted));
  if (exact.length > 0) return exact;
  if (/^[ㄱ-ㅎ]+$/.test(wanted)) return regions.filter((r) => namesOf(r).some((name) => initials(name).includes(wanted)));
  return regions.filter((r) => namesOf(r).some((name) => keys(name).includes(keys(wanted))));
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

// 고른 업체를 지도에서 찾거나 글로 옮길 때 쓰는 순수 함수.

/** 지도 검색어. 괄호 설명과 "/" 뒤의 다른 이름은 빼고, 이름에 없는 동네 이름을 앞에 붙인다. */
export function mapQuery(regionName: string, name: string): string {
  const plain = name.replace(/\s*\([^)]*\)/g, "").split("/")[0].trim() || name;
  const place = regionName.split(" ").filter((word) => !plain.includes(word.length > 2 ? word.replace(/[시군구]$/, "") : word));
  return [...place, plain].join(" ");
}

/** 업체 화면의 주소. step을 붙이면 그 단계의 이번 측정을 보여 준다. */
export const placePath = (slug: string, step?: string) => `/place/${encodeURIComponent(slug)}${step ? `?step=${step}` : ""}`;

export const naverMapUrl = (query: string) => `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
export const kakaoMapUrl = (query: string) => `https://map.kakao.com/link/search/${encodeURIComponent(query)}`;

/** "수원시 이사 코스" 다음 줄부터 "1. 부동산: 수원 코리아부동산" */
export const courseText = (title: string, picks: { label: string; name: string }[]) =>
  [title, ...picks.map((p, i) => `${i + 1}. ${p.label}: ${p.name}`)].join("\n");

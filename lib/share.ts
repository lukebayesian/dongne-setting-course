// 고른 업체를 지도에서 찾거나 글로 옮길 때 쓰는 순수 함수.

/** 지도 검색어. 괄호 설명과 "/" 뒤의 다른 이름은 빼고, 이름에 없는 동네 이름을 앞에 붙인다. */
export function mapQuery(regionName: string, name: string): string {
  const plain = name.replace(/\s*\([^)]*\)/g, "").split("/")[0].trim() || name;
  const place = regionName.split(" ").filter((word) => !plain.includes(word.length > 2 ? word.replace(/[시군구]$/, "") : word));
  return [...place, plain].join(" ");
}

/** 업체 화면의 주소. step을 붙이면 그 단계의 이번 측정을 보여 준다. */
export const placePath = (slug: string, step?: string) => `/place/${encodeURIComponent(slug)}${step ? `?step=${step}` : ""}`;

/** 코스 주소 뒤에 붙이면 그 단계의 후보를 나란히 비교하는 창이 열린다. 붙이지 않은 "#단계"는 단계만 연다. */
export const compareHash = (leaf: string) => `#${leaf}&compare`;
export function readHash(hash: string): { leaf: string; compare: boolean } {
  const [leaf, action] = hash.replace(/^#/, "").split("&");
  return { leaf, compare: action === "compare" };
}

export const naverMapUrl = (query: string) => `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
export const kakaoMapUrl = (query: string) => `https://map.kakao.com/link/search/${encodeURIComponent(query)}`;

/** 폭에 맞게 줄을 나눈다. 띄어쓰기에서 나누고, 한 낱말이 폭보다 길면 글자에서 나눈다. */
export function wrapText(text: string, fits: (part: string) => boolean): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const joined = line ? `${line} ${word}` : word;
    if (fits(joined)) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && !fits(line + char)) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  return line ? [...lines, line] : lines;
}

/** "수원시 이사 코스" 다음 줄부터 "1. 부동산: 수원 코리아부동산" */
export const courseText = (title: string, picks: { label: string; name: string }[]) =>
  [title, ...picks.map((p, i) => `${i + 1}. ${p.label}: ${p.name}`)].join("\n");

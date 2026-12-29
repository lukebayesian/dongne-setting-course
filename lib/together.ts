// "함께 준비하기" 링크. 고른 업체, 날짜, 비교에 담은 업체를 주소의 # 뒤에 담는다.
// # 뒤는 브라우저가 서버로 보내지 않으므로, 날짜와 고른 업체가 우리 서버에도 남지 않는다.
import { isDay } from "./schedule.ts";

type Named = { slug: string; name: string };
export type Shared = {
  /** 단계(leaf)마다 고른 업체 */
  picks: Record<string, Named>;
  date?: string;
  /** 단계(leaf)마다 비교에 담은 업체의 slug */
  compare: Record<string, string[]>;
};

export const SHARE_KEY = "#share=";
export const MAX_COMPARE = 3;
/** 이보다 긴 주소는 우리가 만든 것이 아니다. */
const MAX_LENGTH = 12_000;

/** 같은 상태면 늘 같은 글자가 나오게, 단계 이름순으로 담는다. */
function pack({ picks, date, compare }: Shared): string {
  const sorted = <T>(o: Record<string, T>) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1));
  return JSON.stringify([date ?? "", sorted(picks).map(([leaf, p]) => [leaf, p.slug, p.name]), sorted(compare).flatMap(([leaf, slugs]) => (slugs.length > 0 ? [[leaf, ...slugs]] : []))]);
}

export const sameShared = (a: Shared, b: Shared) => pack(a) === pack(b);
export const isEmptyShared = (s: Shared) => sameShared(s, { picks: {}, compare: {} });

const through = async (bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** 주소에 붙일 글자. 압축해서 메신저로 보내기 좋은 길이로 줄인다. */
export async function encodeShared(shared: Shared): Promise<string> {
  const bytes = await through(new TextEncoder().encode(pack(shared)), new CompressionStream("deflate-raw"));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max;

/** 잘렸거나 우리가 만들지 않은 글자면 null. 누구나 고칠 수 있는 주소라서 모양을 하나씩 확인한다. */
export async function decodeShared(text: string): Promise<Shared | null> {
  if (text.length > MAX_LENGTH || !/^[\w-]+$/.test(text)) return null;
  try {
    const packed = Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
    const value: unknown = JSON.parse(new TextDecoder().decode(await through(packed, new DecompressionStream("deflate-raw"))));
    if (!Array.isArray(value) || !Array.isArray(value[1]) || !Array.isArray(value[2])) return null;
    const [date, picks, compare] = value as [unknown, unknown[], unknown[]];
    const rows = (list: unknown[]) => list.filter((r): r is unknown[] => Array.isArray(r) && isText(r[0], 100));
    return {
      picks: Object.fromEntries(rows(picks).flatMap(([leaf, slug, name]) => (isText(slug, 300) && isText(name, 200) ? [[leaf as string, { slug, name }]] : []))),
      date: typeof date === "string" && isDay(date) && date >= "2020-01-01" ? date : undefined,
      compare: Object.fromEntries(rows(compare).map(([leaf, ...slugs]) => [leaf as string, slugs.filter((s) => isText(s, 300)).slice(0, MAX_COMPARE) as string[]])),
    };
  } catch {
    return null;
  }
}

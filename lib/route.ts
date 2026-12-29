// 고른 업체를 도는 순서와 거리. 네트워크를 쓰지 않는 계산만 둔다.
import { distance } from "./nearest.ts";
import { mapQuery } from "./share.ts";

export const MAX_STOPS = 7;
export const MAX_ADDRESS = 80;

/** address: 사용자가 붙여 넣은 업체 주소. 없으면 이름으로 찾는다. */
export type Stop = { leaf: string; slug: string; address?: string };
export type Leg = { meters: number; minutes: number };
/** order: 도는 순서(leaf). legs[i]는 order[i]에서 order[i+1]까지이고, 길을 찾지 못하면 null */
export type Route = { found: Record<string, string>; order: string[]; legs: (Leg | null)[]; searchable: boolean };

const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;

/** 모양이 맞는 요청만 읽는다. */
export function readStops(value: unknown): { region: string; stops: Stop[] } | null {
  if (!value || typeof value !== "object") return null;
  const { region, stops } = value as Record<string, unknown>;
  if (!isText(region, 60) || !Array.isArray(stops) || stops.length < 2 || stops.length > MAX_STOPS) return null;
  const read = stops.flatMap((s): Stop[] => (s && isText(s.leaf, 60) && isText(s.slug, 300) && (s.address === undefined || isText(s.address, MAX_ADDRESS)) ? [{ leaf: s.leaf, slug: s.slug, ...(s.address && { address: s.address.trim() }) }] : []));
  return read.length === stops.length && new Set(read.map((s) => s.leaf)).size === read.length ? { region, stops: read } : null;
}

/** 직선거리의 합이 가장 짧은 순서. 최대 7곳이라 모든 순서를 견준다. 길이가 같으면 앞 단계부터 시작한다. */
export function shortestOrder(points: [lat: number, lon: number][]): number[] {
  let best: number[] = points.map((_, i) => i);
  let least = Infinity;
  const walk = (path: number[], length: number) => {
    if (length >= least - 1e-9) return;
    if (path.length === points.length) {
      best = path;
      least = length;
      return;
    }
    points.forEach((p, i) => {
      if (!path.includes(i)) walk([...path, i], path.length === 0 ? 0 : length + distance(points[path[path.length - 1]], p));
    });
  };
  walk([], 0);
  return best;
}

const squash = (s: string) => s.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/[\s·.,'"()-]/g, "").toLowerCase();

export type Found = { title: string; address: string; point: [lat: number, lon: number] };

/** 지역 검색 결과 가운데 이름과 동네가 모두 맞는 곳. 확실하지 않으면 고르지 않는다. */
export function pickSpot(items: Found[], name: string, regionFullName: string): Found | null {
  const wanted = squash(mapQuery("", name));
  const words = regionFullName.split(" ").map((w) => w.replace(/(특별자치도|특별자치시|특별시|광역시|도|시|군|구)$/, ""));
  const near = items.filter((i) => words.every((w) => i.address.includes(w)));
  const exact = near.find((i) => squash(i.title) === wanted);
  if (exact) return exact;
  // "헤어다이아 수원역점"과 "헤어다이아 수원역"처럼 한쪽이 다른 쪽을 담고 있는 곳이 하나뿐일 때만 쓴다.
  const close = near.filter((i) => squash(i.title).includes(wanted) || (squash(i.title).length >= 4 && wanted.includes(squash(i.title))));
  return close.length === 1 ? close[0] : null;
}

/** { meters: 3044, minutes: 15 } → "차로 15분, 3.0km" */
export const legText = ({ meters, minutes }: Leg) => `차로 ${minutes}분, ${meters < 1000 ? `${meters}m` : `${(meters / 1000).toFixed(1)}km`}`;

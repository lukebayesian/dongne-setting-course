import "server-only";
import { unstable_cache } from "next/cache";
import type { Found, Leg } from "./route";

// 네이버 지도 API. 키는 서버에서만 읽고, 업체 이름과 업체 주소, 좌표만 보낸다.
//   지역 검색    업체 이름으로 위치 찾기 (NAVER API HUB 이용 신청이 필요하다)
//   Geocoding    붙여 넣은 주소의 위치
//   Directions 5 두 곳 사이의 차로 가는 거리와 시간

const MAP = { id: process.env.NAVER_MAP_CLIENT_ID, secret: process.env.NAVER_MAP_CLIENT_SECRET };
/** 지역 검색을 다른 애플리케이션으로 신청했으면 그 키를 쓴다. */
const SEARCH = process.env.NAVER_SEARCH_CLIENT_ID ? { id: process.env.NAVER_SEARCH_CLIENT_ID, secret: process.env.NAVER_SEARCH_CLIENT_SECRET } : MAP;
const HOUR = 3_600;
const TIMEOUT = 5_000;

export const hasMapKey = () => !!MAP.id && !!MAP.secret;

/** 이용 신청이 안 됐거나 키가 틀렸을 때 */
export class NotAllowed extends Error {}

async function read(url: string, key: typeof MAP): Promise<unknown> {
  const response = await fetch(url, {
    headers: { "x-ncp-apigw-api-key-id": key.id ?? "", "x-ncp-apigw-api-key": key.secret ?? "", Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-store",
  });
  if (response.status === 401 || response.status === 403) throw new NotAllowed(String(response.status));
  // 길찾기는 길이 없을 때 400과 함께 code를 돌려준다.
  if (!response.ok && response.status !== 400) throw new Error(`네이버 지도 응답 ${response.status}`);
  return response.json();
}

/** 예전 형식은 좌표를 1천만 배한 정수로 준다. */
const degree = (v: unknown) => (Math.abs(Number(v)) > 1000 ? Number(v) / 1e7 : Number(v));

export const searchPlaces = unstable_cache(
  async (query: string): Promise<Found[]> => {
    const data = (await read(`https://naverapihub.apigw.ntruss.com/search/v1/local?${new URLSearchParams({ query, display: "5", format: "json" })}`, SEARCH)) as { items?: Record<string, string>[] };
    return (data.items ?? []).map((i) => ({ title: i.title, address: i.address || i.roadAddress, point: [degree(i.mapy), degree(i.mapx)] as [number, number] })).filter((i) => i.address && i.point.every(Number.isFinite));
  },
  ["naver-local:v1"],
  { revalidate: 24 * HOUR },
);

export const findAddress = unstable_cache(
  async (query: string): Promise<Found | null> => {
    const data = (await read(`https://maps.apigw.ntruss.com/map-geocode/v2/geocode?${new URLSearchParams({ query, count: "1" })}`, MAP)) as { addresses?: { roadAddress?: string; jibunAddress?: string; x: string; y: string }[] };
    const hit = data.addresses?.[0];
    return hit ? { title: "", address: hit.roadAddress || hit.jibunAddress || query, point: [Number(hit.y), Number(hit.x)] } : null;
  },
  ["naver-geocode:v1"],
  { revalidate: 24 * HOUR },
);

export const drive = unstable_cache(
  async (from: [number, number], to: [number, number]): Promise<Leg | null> => {
    if (from[0] === to[0] && from[1] === to[1]) return { meters: 0, minutes: 0 };
    const at = ([lat, lon]: [number, number]) => `${lon},${lat}`;
    const data = (await read(`https://maps.apigw.ntruss.com/map-direction/v1/driving?${new URLSearchParams({ start: at(from), goal: at(to), option: "traoptimal" })}`, MAP)) as { route?: { traoptimal?: { summary: { distance: number; duration: number } }[] } };
    const summary = data.route?.traoptimal?.[0]?.summary;
    return summary ? { meters: summary.distance, minutes: Math.max(1, Math.round(summary.duration / 60_000)) } : null;
  },
  ["naver-drive:v1"],
  { revalidate: HOUR },
);

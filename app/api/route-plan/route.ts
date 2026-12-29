import { getPlaces, getRegions } from "@/lib/data";
import { peekLeaves } from "@/lib/live";
import { drive, findAddress, hasMapKey, NotAllowed, searchPlaces } from "@/lib/naver";
import { pickSpot, readStops, shortestOrder, type Found, type Route, type Stop } from "@/lib/route";
import { mapQuery } from "@/lib/share";

// 고른 업체를 도는 순서와 업체 사이의 거리. 버튼을 눌렀을 때만 부른다. 네이버 지도 키는 서버에만 있다.

const MAX = 4_000;
/** 서버 하나가 1분, 하루에 받는 요청. 누가 계속 눌러도 네이버 지도 이용량이 넘치지 않게 한다. */
const LIMITS = [
  { every: 60_000, most: 30, from: 0, count: 0 },
  { every: 86_400_000, most: 500, from: 0, count: 0 },
];

function allowed(now = Date.now()): boolean {
  for (const limit of LIMITS) if (now - limit.from >= limit.every) Object.assign(limit, { from: now, count: 0 });
  if (LIMITS.some((limit) => limit.count >= limit.most)) return false;
  for (const limit of LIMITS) limit.count++;
  return true;
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return fail(403, "다른 사이트에서는 쓸 수 없습니다");
  const text = await request.text();
  let value: unknown = null;
  try {
    if (text.length <= MAX) value = JSON.parse(text);
  } catch {
    // 아래에서 400으로 답한다.
  }
  const asked = readStops(value);
  const region = asked && getRegions().find((r) => r.region.slug === asked.region)?.region;
  if (!asked || !region) return fail(400, "요청을 읽지 못했습니다");
  if (!hasMapKey()) return fail(503, "지도 키가 없습니다");
  if (!allowed()) return fail(429, "잠시 뒤 다시 눌러 주세요");

  // 우리 데이터에 있는 업체만 찾는다. 이번 주에 새로 들어온 업체는 이미 읽어 둔 측정에 있다. GenRank API는 부르지 않는다.
  const fresh = await peekLeaves(region.slug, asked.stops.map((s) => s.leaf));
  const nameOf = (s: Stop) => getPlaces().get(s.slug)?.name ?? fresh.get(s.leaf)?.businesses.find((b) => b.slug === s.slug)?.name;
  let searchable = true;
  async function locate(s: Stop): Promise<Found | null> {
    const name = nameOf(s);
    if (!name) return null;
    try {
      if (s.address) return await findAddress(s.address);
      return pickSpot(await searchPlaces(mapQuery(region!.label, name)), name, region!.fullName);
    } catch (error) {
      if (!s.address && error instanceof NotAllowed) searchable = false;
      else console.warn(`업체 위치를 찾지 못했습니다: ${error instanceof Error ? error.message : ""}`);
      return null;
    }
  }
  const spots = await Promise.all(asked.stops.map(async (s) => ({ leaf: s.leaf, spot: await locate(s) })));
  const known = spots.flatMap((s) => (s.spot ? [{ leaf: s.leaf, ...s.spot }] : []));
  const order = shortestOrder(known.map((k) => k.point)).map((i) => known[i]);
  const legs = await Promise.all(order.slice(1).map((to, i) => drive(order[i].point, to.point).catch(() => null)));
  const route: Route = { found: Object.fromEntries(known.map((k) => [k.leaf, k.address])), order: order.map((k) => k.leaf), legs, searchable };
  return Response.json(route, { headers: { "Cache-Control": "no-store" } });
}

import { getBetween } from "@/lib/data";

// 코스 화면에서 지금 사는 동네를 고르면 두 동네의 차이를 돌려준다. 캐시와 저장본만 읽고, GenRank API는 부르지 않는다.
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const found = await getBetween(q.get("course") ?? "", q.get("from") ?? "", q.get("to") ?? "", q.get("week"));
  return found ? Response.json(found, { headers: { "Cache-Control": "no-store" } }) : Response.json({ error: "비교할 수 없는 동네입니다" }, { status: 404 });
}

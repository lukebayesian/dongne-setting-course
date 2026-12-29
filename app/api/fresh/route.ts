import { peekCourse } from "@/lib/data";

// 저장한 코스에 새로 들어온 업체가 있는지 홈에서 견줄 때 쓴다.
// 이미 캐시에 있는 이번 측정과 저장본만 읽고, GenRank API는 부르지 않는다.

const MAX = 6;

export async function GET(request: Request) {
  const ids = [...new Set((new URL(request.url).searchParams.get("courses") ?? "").split(","))].slice(0, MAX);
  const found = await Promise.all(
    ids.map(async (id) => {
      const [region, course] = id.split("/");
      const steps = region && course ? await peekCourse(region, course) : null;
      return steps ? [[id, steps] as const] : [];
    }),
  );
  return Response.json(Object.fromEntries(found.flat()), { headers: { "Cache-Control": "no-store" } });
}

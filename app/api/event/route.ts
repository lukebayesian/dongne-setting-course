import { after } from "next/server";
import { findStep } from "@/lib/courses";
import { getRegions } from "@/lib/data";
import { readEvent } from "@/lib/events";

// 익명 사용 통계를 PostHog로 넘긴다. 브라우저가 직접 보내면 방문자의 IP가 PostHog에 닿으므로 서버가 대신 보낸다.
// 쿠키, IP, 기기 정보는 읽지도 넘기지도 않는다.

// 서버에서만 읽는다. 배포 환경의 이름을 바꾸는 동안 통계가 끊기지 않게 예전 이름도 읽는다.
const KEY = process.env.POSTHOG_KEY || process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.POSTHOG_HOST || process.env.NEXT_PUBLIC_POSTHOG_HOST;
const MAX = 1_000;

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });
  const text = await request.text();
  let value: unknown = null;
  try {
    if (text.length <= MAX) value = JSON.parse(text);
  } catch {
    // 아래에서 400으로 답한다.
  }
  const found = readEvent(value);
  // 실제로 있는 코스와 단계만 받는다.
  const known = found && getRegions().some(({ region, courses }) => region.slug === found.region && courses.some((c) => c.slug === found.course));
  if (!found || !known || (found.step && !findStep(found.course, found.step))) return new Response(null, { status: 400 });
  if (KEY && HOST) {
    const { event, visit, ...properties } = found;
    after(() =>
      fetch(new URL("/i/v0/e/", HOST), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: KEY, event, distinct_id: visit, properties: { ...properties, $process_person_profile: false, $geoip_disable: true } }),
        signal: AbortSignal.timeout(5_000),
      }).then(
        (r) => r.ok || console.warn(`사용 통계를 보내지 못했습니다: ${r.status}`),
        () => console.warn("사용 통계를 보내지 못했습니다"),
      ),
    );
  }
  return new Response(null, { status: 204 });
}

import type { UsageEvent } from "@/lib/events";

let visit: string | undefined;

/** 익명 사용 통계를 우리 서버로 보낸다. 추적을 거부한 브라우저에서는 보내지 않고, 실패해도 화면에는 영향이 없다. */
export function track(event: UsageEvent["event"], id: string, more: Pick<UsageEvent, "step" | "kind"> = {}) {
  try {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.globalPrivacyControl || nav.doNotTrack === "1") return;
    visit ??= crypto.randomUUID();
    const [region, course] = id.split("/");
    navigator.sendBeacon("/api/event", new Blob([JSON.stringify({ event, visit, region, course, ...more })], { type: "application/json" }));
  } catch {
    // 통계 때문에 화면이 멈추면 안 된다.
  }
}

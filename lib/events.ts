// 익명 사용 통계에 보내도 되는 것. 여기 없는 값은 서버가 버린다. 업체 이름, 날짜, 메모, 위치는 넣지 않는다.
export const EVENTS = ["course_open", "place_pick", "share_click"] as const;
export type EventName = (typeof EVENTS)[number];
export const SHARE_KINDS = ["link", "together", "image", "text"] as const;
/** visit: 화면을 새로 열 때마다 새로 만드는 임의의 값. 기기에 남기지 않는다. */
export type UsageEvent = { event: EventName; visit: string; region: string; course: string; step?: string; kind?: (typeof SHARE_KINDS)[number] };

const isSlug = (v: unknown): v is string => typeof v === "string" && /^[a-z][a-z-]{1,60}$/.test(v);

/** 모양이 맞는 값만 골라 담는다. 하나라도 어긋나면 null */
export function readEvent(value: unknown): UsageEvent | null {
  if (!value || typeof value !== "object") return null;
  const { event, visit, region, course, step, kind } = value as Record<string, unknown>;
  if (!EVENTS.includes(event as EventName) || typeof visit !== "string" || !/^[0-9a-f-]{36}$/.test(visit) || !isSlug(region) || !isSlug(course)) return null;
  if ((step !== undefined && !isSlug(step)) || (kind !== undefined && !SHARE_KINDS.includes(kind as never))) return null;
  return { event: event as EventName, visit, region, course, ...(step !== undefined && { step }), ...(kind !== undefined && { kind: kind as UsageEvent["kind"] }) };
}

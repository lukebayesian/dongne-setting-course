// 이벤트 날짜에서 단계별 권장 날짜를 거꾸로 계산하고, 캘린더 파일을 만든다. 날짜는 "2027-03-05" 형식의 글자로만 다룬다.

export const isDay = (value: string | undefined): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && addDays(value, 0) === value;

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** 그날까지의 가장 가까운 일요일과 그 전 일요일. 측정 주는 일요일에 시작한다. */
export function lastSundays(day: string): [string, string] {
  const sunday = addDays(day, -new Date(`${day}T00:00:00Z`).getUTCDay());
  return [sunday, addDays(sunday, -7)];
}

/** 달을 더한다. 그 달에 없는 날이면 그 달의 마지막 날로 맞춘다. */
export function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const last = new Date(Date.UTC(y, m + months, 0));
  last.setUTCDate(Math.min(d, last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}

/** 이벤트 날짜에서 센 간격. 숫자는 날 수이고, 음수면 그 전이다. */
export type Due = number | { months: number };
const size = (due: Due) => (typeof due === "number" ? due : due.months);

/** 날짜 없이 순서를 정할 때 쓰는 어림한 날 수 */
export const roughDays = (due: Due) => (typeof due === "number" ? due : due.months * 30.4);

/** 이벤트 날짜에서 거꾸로 센 마감일 */
export const dueDay = (date: string, due: Due) => (typeof due === "number" ? addDays(date, due) : addMonths(date, due.months));

/** { months: -6 } → "6개월 전", -14 → "2주 전", 3 → "3일 뒤" */
export function dueLabel(due: Due): string {
  const n = size(due);
  if (n === 0) return "당일";
  const amount = Math.abs(n);
  const unit = typeof due !== "number" ? `${amount}개월` : amount % 7 === 0 ? `${amount / 7}주` : `${amount}일`;
  return `${unit} ${n < 0 ? "전" : "뒤"}`;
}

/** 이벤트보다 먼저 끝낼 일에만 "까지"를 붙인다. */
export const dueText = (date: string, due: Due) => koreanDay(dueDay(date, due)) + (size(due) < 0 ? "까지" : "");

/** 오늘부터 그날까지 남은 날. 지났으면 음수 */
export const daysUntil = (day: string, from: string) => Math.round((Date.parse(day) - Date.parse(from)) / 86_400_000);

/** 이 기기의 오늘. 한국 날짜가 아니라 보는 사람의 시간대를 따른다. */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** -60 → "D-60", 14 → "D+14", 0 → "당일" */
export const dday = (due: number) => (due === 0 ? "당일" : due < 0 ? `D-${-due}` : `D+${due}`);

/** "2027-03-05" → "2027년 3월 5일 (금)" */
export function koreanDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일 (${"일월화수목금토"[new Date(`${day}T00:00:00Z`).getUTCDay()]})`;
}

export type CalendarItem = { id: string; day: string; title: string; note: string };

const escape = (text: string) => text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** 캘린더 규격(RFC 5545)은 한 줄을 75바이트까지만 허용한다. 글자 중간에서 자르지 않는다. */
function fold(line: string): string {
  const out: string[] = [];
  let part = "";
  let size = 0;
  for (const char of line) {
    const bytes = new TextEncoder().encode(char).length;
    if (size + bytes > 74) {
      out.push(part);
      part = " ";
      size = 1;
    }
    part += char;
    size += bytes;
  }
  return [...out, part].join("\r\n");
}

export function calendarFile(items: CalendarItem[], url: string, now = new Date()): string {
  const compact = (day: string) => day.replaceAll("-", "");
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//dongne-setting-course//KO",
    "CALSCALE:GREGORIAN",
    ...items.flatMap((item) => [
      "BEGIN:VEVENT",
      `UID:${item.id}@dongne-setting-course`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(item.day)}`,
      `DTEND;VALUE=DATE:${compact(addDays(item.day, 1))}`,
      `SUMMARY:${escape(item.title)}`,
      `DESCRIPTION:${escape(item.note)}`,
      `URL:${url}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

// 이벤트 날짜에서 단계별 권장 날짜를 거꾸로 계산하고, 캘린더 파일을 만든다. 날짜는 "2027-03-05" 형식의 글자로만 다룬다.

export const isDay = (value: string | undefined): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && addDays(value, 0) === value;

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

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

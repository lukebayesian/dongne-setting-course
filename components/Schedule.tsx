"use client";
import { useId } from "react";
import { calendarFile, dueDay, dueLabel, dueText, isDay, today, type CalendarItem, type Due } from "@/lib/schedule";

type Step = { leaf: string; label: string; task: string; due: Due; picked?: string };
type Props = {
  id: string;
  title: string;
  dateLabel: string;
  steps: Step[];
  date: string | undefined;
  ready: boolean;
  onChange: (date: string | undefined) => void;
};

/** 이벤트 날짜에서 단계별 마감일을 거꾸로 계산해 보여 주고, 캘린더 파일로 내려받게 한다. */
export function Schedule({ id, title, dateLabel, steps, date, ready, onChange }: Props) {
  const input = useId();
  const now = today();
  const rows = date ? steps.map((s) => ({ ...s, day: dueDay(date, s.due) })).sort((a, b) => a.day.localeCompare(b.day)) : [];
  const coming = rows.filter((r) => r.day >= now);

  function download() {
    if (!date) return;
    const url = window.location.origin + window.location.pathname;
    const items: CalendarItem[] = [
      ...coming.map((r) => ({
        id: `${id.replace("/", "-")}-${r.leaf}`,
        day: r.day,
        title: `${r.label} (${title})`,
        note: `${r.task}${r.picked ? `\n고른 업체: ${r.picked}` : ""}\n${dateLabel} 기준 ${dueLabel(r.due)}. 동네 생활 세팅 코스가 권장하는 날짜입니다.`,
      })),
      { id: `${id.replace("/", "-")}-day`, day: date, title: `${dateLabel} (${title})`, note: title },
    ];
    const file = URL.createObjectURL(new Blob([calendarFile(items, url)], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = file;
    link.download = `${title}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(file), 10_000);
  }

  return (
    <section className="schedule">
      <h2>
        <label htmlFor={input}>{dateLabel}이 언제인가요?</label>
      </h2>
      <p className="hint">날짜를 넣으면 단계마다 마감일을 거꾸로 계산합니다. 이 기기에만 저장됩니다.</p>
      <div className="date">
        <input
          id={input}
          type="date"
          value={date ?? ""}
          min="2020-01-01"
          max="2099-12-31"
          disabled={!ready}
          onChange={(e) => {
            // 연도를 치는 중에는 0002년처럼 덜 채워진 값이 온다.
            if (e.target.value === "") onChange(undefined);
            else if (isDay(e.target.value) && e.target.value >= "2020-01-01") onChange(e.target.value);
          }}
        />
        {date && (
          <button type="button" className="quiet" onClick={() => onChange(undefined)}>
            날짜 지우기
          </button>
        )}
      </div>
      {date && (
        <>
          <details open>
            <summary>날짜순 일정</summary>
            <ol className="timeline">
              {rows.map((r) => (
                <li key={r.leaf} data-past={r.day < now || undefined}>
                  <b>{dueLabel(r.due)}</b>
                  <span>
                    <strong>{r.label}</strong>
                    <small>
                      {dueText(date, r.due)}
                      {r.day < now && !r.picked && ", 날짜가 지났습니다"}
                    </small>
                    {r.picked && <small>고른 업체: {r.picked}</small>}
                  </span>
                </li>
              ))}
            </ol>
          </details>
          <button type="button" className="primary second calendar" onClick={download}>
            캘린더에 넣기 (.ics)
          </button>
          <p className="hint">
            {coming.length < rows.length && `날짜가 지난 ${rows.length - coming.length}단계는 캘린더 파일에서 빠집니다. `}
            날짜 간격은 저희가 정한 권장값이고 GenRank 데이터가 아닙니다. 업체 사정에 맞춰 조정하세요.
          </p>
        </>
      )}
    </section>
  );
}

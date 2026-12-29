"use client";
import { MAX_NOTE, statesOf, type Progress as Record } from "@/lib/progress";
import type { StepDef } from "@/lib/courses";
import { koreanDay, today } from "@/lib/schedule";

type Props = { name: string; slug: string; step: StepDef | undefined; value: Record | undefined; hint?: string; onChange: (next: Record) => void };

/** 고른 업체에 문의하고 예약한 것을 적어 둔다. 누르는 즉시 이 기기에 남는다. */
export function Progress({ name, slug, step, value, hint, onChange }: Props) {
  return (
    <div className="track" role="group" aria-label={`${name} 진행 기록`}>
      {hint && <p className="how">{hint}</p>}
      {statesOf(step).map(({ state, label }) => {
        const on = value?.state === state;
        return (
          <button key={state} type="button" className="chip" aria-pressed={on} onClick={() => onChange({ slug, note: value?.note, ...(on ? {} : { state, at: today() }) })}>
            {label}
          </button>
        );
      })}
      {value?.state && value.at && <small>{koreanDay(value.at).replace(/^\d+년 /, "")}에 기록</small>}
      <input
        type="text"
        value={value?.note ?? ""}
        maxLength={MAX_NOTE}
        placeholder="메모 (예: 견적 80만 원, 1월 9일 2시 상담)"
        aria-label={`${name} 메모`}
        autoComplete="off"
        enterKeyHint="done"
        onChange={(e) => onChange({ ...value, slug, note: e.target.value })}
      />
    </div>
  );
}

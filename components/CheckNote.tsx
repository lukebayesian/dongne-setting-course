import { CHECKED_AT, checkOf, phoneQuestion, STATUS_TEXT } from "@/lib/checks";
import { monthDay } from "@/lib/genrank";

/** 업체 한 곳의 공식 안내 확인 결과와, 결과에 맞는 전화 질문 */
export function CheckNote({ slug, name, leaf, purpose }: { slug: string; name: string; leaf: string; purpose: string }) {
  const { status, sources, note, looked } = checkOf(slug, leaf);
  return (
    <div className="check" data-status={status}>
      <p>
        {purpose}: <b>{STATUS_TEXT[status]}</b>
        {sources.map((s) => (
          <a key={s.url} href={s.url} target="_blank" rel="noopener" aria-label={`${name} ${s.label} (새 창)`}>
            {s.label}
          </a>
        ))}
        {looked && <small>{monthDay(CHECKED_AT)} 확인</small>}
      </p>
      {note && <p className="note">{note}</p>}
      <details>
        <summary>전화로 물어볼 질문</summary>
        <p>{phoneQuestion(purpose, status)}</p>
      </details>
    </div>
  );
}

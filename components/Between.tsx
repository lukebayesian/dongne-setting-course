"use client";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { Between as Data, Difference } from "@/lib/between";
import { asOf, monthDay, questionUrl } from "@/lib/genrank";
import { StepArt } from "./StepArt";

/** week: 화면에 보이는 측정 주. 비교에도 같은 주의 숫자만 쓴다. */
type Props = { course: string; region: string; week: string; groups: { sido: string; regions: { slug: string; label: string }[] }[] };

/** 지금 사는 동네. 다른 코스에서도 다시 고르지 않게 이 기기에 남긴다. */
const KEY = "neighborhood-from:v1";
const SHOWN = 2;

/** 지금 사는 동네를 고르면, 새 동네에서 무엇이 달라지는지 단계마다 문장으로 알려 준다. */
export function Between({ course, region, week, groups }: Props) {
  const field = useId();
  const [from, setFrom] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      const before = localStorage.getItem(KEY);
      if (before && before !== region && groups.some((g) => g.regions.some((r) => r.slug === before))) setFrom(before);
    } catch {
      // 저장 공간이 막혀 있으면 매번 고른다.
    }
  }, [region, groups]);

  useEffect(() => {
    setData(null);
    setFailed(false);
    if (!from) return;
    const stop = new AbortController();
    fetch(`/api/between?${new URLSearchParams({ course, from, to: region, week })}`, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setData)
      .catch(() => !stop.signal.aborted && setFailed(true));
    return () => stop.abort();
  }, [course, from, region, week]);

  function choose(slug: string) {
    setFrom(slug);
    try {
      if (slug) localStorage.setItem(KEY, slug);
      else localStorage.removeItem(KEY);
    } catch {
      // 이 화면에서만 쓴다.
    }
  }

  return (
    <section className="between">
      <h2>
        <label htmlFor={field}>지금 사는 동네와 무엇이 다를까요?</label>
      </h2>
      <select id={field} value={from} onChange={(e) => choose(e.target.value)}>
        <option value="">지금 사는 동네 고르기</option>
        {groups.map((g) => (
          <optgroup key={g.sido} label={g.sido}>
            {g.regions.map((r) => (
              <option key={r.slug} value={r.slug} disabled={r.slug === region}>
                {r.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <div aria-live="polite">
        {failed && <p className="hint">두 동네를 비교하지 못했습니다. 잠시 뒤 다시 골라 주세요.</p>}
        {data && data.rows.length === 0 && data.unread.length === 0 && <p className="hint">두 동네에 함께 데이터가 있는 단계가 없습니다.</p>}
        {data && data.rows.length > 0 && (
          <>
            <ul>
              {data.rows.slice(0, SHOWN).map((r) => (
                <Row key={r.leaf} row={r} data={data} />
              ))}
            </ul>
            {data.rows.length > SHOWN && (
              <details key={from}>
                <summary>나머지 {data.rows.length - SHOWN}단계 보기</summary>
                <ul>
                  {data.rows.slice(SHOWN).map((r) => (
                    <Row key={r.leaf} row={r} data={data} />
                  ))}
                </ul>
              </details>
            )}
            <p className="hint">
              두 동네에 같은 주에 같은 질문을 한 결과입니다. {asOf(data.week)}. 출처: GenRank.com
              {data.missing.length > 0 && `. ${data.missing.join(", ")} 단계는 한쪽 동네에 데이터가 없어 비교하지 못했습니다.`}
            </p>
          </>
        )}
        {data && data.unread.length > 0 && (
          <p className="hint">
            {data.rows.length > 0 ? `${data.unread.join(", ")} 단계는 ` : ""}
            {data.from.name}의 {monthDay(data.week)} 측정을 아직 읽지 않아 비교하지 못했어요.{" "}
            {data.open && (
              <>
                <Link href={data.open} prefetch={false}>
                  {data.from.name} 코스 열기
                </Link>
                를 누르고 돌아오면 비교할 수 있어요.
              </>
            )}
          </p>
        )}
      </div>
    </section>
  );
}

function Row({ row, data }: { row: Difference; data: Data }) {
  return (
    <li>
      <h3>{row.title}</h3>
      <StepArt leaf={row.leaf} />
      <p>{row.detail}</p>
      <small className="cites">
        {[data.from, data.to].map((side) => (
          <a key={side.slug} href={questionUrl(row.leaf, side.slug)} target="_blank" rel="noopener">
            {side.name} 질문 보기
          </a>
        ))}
      </small>
    </li>
  );
}

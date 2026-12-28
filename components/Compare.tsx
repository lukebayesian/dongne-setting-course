"use client";
import Link from "next/link";
import { useId, useRef } from "react";
import { dot, questionUrl, type Business } from "@/lib/genrank";
import { placePath } from "@/lib/share";

type Props = {
  regionSlug: string;
  step: { leaf: string; label: string; week: string; asked: number; panel: number };
  businesses: Business[];
  pickedSlug: string | undefined;
  onPick: (b: Business) => void;
};

/** 같은 단계의 업체를 나란히 본다. 측정된 숫자만 비교하고 점수는 매기지 않는다. */
export function Compare({ regionSlug, step, businesses, pickedSlug, onPick }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  if (businesses.length === 0) return null;
  if (businesses.length === 1) return <p className="hint compare-hint">한 곳 더 담으면 나란히 비교할 수 있습니다.</p>;
  return (
    <>
      <button type="button" className="primary second compare-open" onClick={() => dialog.current?.showModal()}>
        담은 {businesses.length}곳 비교하기
      </button>
      <dialog ref={dialog} className="confirm compare" aria-labelledby={heading}>
        <h2 id={heading}>{step.label} 비교</h2>
        <table>
          <thead>
            <tr>
              <td />
              {businesses.map((b) => (
                <th key={b.slug} scope="col">
                  <Link href={placePath(b.slug, step.leaf)} prefetch={false} data-keep>
                    {b.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">언급 횟수</th>
              {businesses.map((b) => (
                <td key={b.slug}>
                  <strong>{b.mentions}번</strong>
                  <small>{step.asked}번 중</small>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">언급한 AI</th>
              {businesses.map((b) => (
                <td key={b.slug}>
                  <strong>{b.aiCount}곳</strong>
                  <small>{step.panel}곳 중</small>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">측정 주</th>
              {businesses.map((b) => (
                <td key={b.slug} className="week">
                  {dot(step.week)}
                </td>
              ))}
            </tr>
            <tr>
              <td />
              {businesses.map((b) => (
                <td key={b.slug}>
                  {b.slug === pickedSlug ? (
                    <span className="badge">고른 곳</span>
                  ) : (
                    <button
                      type="button"
                      className="chip"
                      aria-label={`${b.name} 고르기`}
                      onClick={() => {
                        dialog.current?.close();
                        onPick(b);
                      }}
                    >
                      고르기
                    </button>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <p>언급 횟수는 AI 답변에 이름이 나온 횟수이고, 품질이나 만족도를 뜻하지 않습니다.</p>
        <p>
          <a href={questionUrl(step.leaf, regionSlug)} target="_blank" rel="noopener">
            출처: GenRank.com
          </a>
        </p>
        <button type="button" className="primary second" onClick={() => dialog.current?.close()}>
          닫기
        </button>
      </dialog>
    </>
  );
}

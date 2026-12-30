"use client";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { monthDay, questionUrl, type Business } from "@/lib/genrank";
import { placePath } from "@/lib/share";
import { needsShootCheck, shootPage } from "@/lib/wedding-shoot";
import { GenRankLink } from "./GenRankLink";

type Props = {
  regionSlug: string;
  courseSlug: string;
  step: { leaf: string; label: string; week: string; asked: number; panel: number };
  businesses: Business[];
  pickedSlug: string | undefined;
  onPick: (b: Business) => void;
  onRemove?: (slug: string) => void;
  /** 담지 않고 후보를 바로 비교할 때. 창만 띄우고, 닫으면 부른다. */
  onClose?: () => void;
};

/** 화면이 바뀌는 동안 창을 띄우면 이전 화면과 겹쳐 비쳐 보인다. 바뀐 뒤에 띄운다. */
async function afterTransition() {
  await new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next)));
  const moving = document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith("::view-transition"));
  await Promise.race([Promise.allSettled(moving.map((a) => a.finished)), new Promise((next) => setTimeout(next, 1000))]);
}

/** 같은 단계의 업체를 나란히 본다. 측정된 숫자만 비교하고 점수는 매기지 않는다. */
export function Compare({ regionSlug, courseSlug, step, businesses, pickedSlug, onPick, onRemove, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const direct = !!onClose;
  useEffect(() => {
    if (!direct) return;
    let left = false;
    afterTransition().then(() => {
      if (left || !dialog.current || dialog.current.open) return;
      dialog.current.showModal();
      // 누르지 않은 첫 링크에 초점 테두리가 생기지 않게 제목부터 읽게 한다.
      document.getElementById(heading)?.focus();
    });
    return () => {
      left = true;
    };
  }, [direct, heading]);
  if (businesses.length === 0) return null;
  const pages = businesses.map((b) => shootPage(b.slug));
  return (
    <div className={direct ? undefined : "basket"} role="group" aria-label={direct ? `${step.label} 후보 비교` : `${step.label} 비교에 담은 업체`}>
      {!direct && (
        <>
      <ul>
        {businesses.map((b) => (
          <li key={b.slug}>
            <button type="button" aria-label={`${b.name}, 비교에서 빼기`} onClick={() => onRemove?.(b.slug)}>
              {b.name} <i aria-hidden="true">×</i>
            </button>
          </li>
        ))}
      </ul>
      {businesses.length === 1 && <p className="hint">한 곳만 더 담으면 비교할 수 있어요.</p>}
      <button type="button" className="primary compare-open" disabled={businesses.length < 2} onClick={() => dialog.current?.showModal()}>
        담은 {businesses.length}곳 비교하기
      </button>
        </>
      )}
      <dialog ref={dialog} className="confirm compare" onClose={onClose} aria-labelledby={heading}>
        <h2 id={heading} tabIndex={-1}>{step.label} 비교</h2>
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
              <th scope="row">언급한 AI 서비스</th>
              {businesses.map((b) => (
                <td key={b.slug}>
                  <strong>{b.aiCount}종</strong>
                  <small>{step.panel}종 중</small>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">기준일</th>
              {businesses.map((b) => (
                <td key={b.slug} className="week">
                  {monthDay(step.week)}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">측정 결과</th>
              {businesses.map((b) => (
                <td key={b.slug}>
                  <GenRankLink slug={b.slug} name={b.name} small text="보기" />
                </td>
              ))}
            </tr>
            {needsShootCheck(courseSlug, step.leaf) && (
              <tr>
                <th scope="row">웨딩 촬영</th>
                {pages.some(Boolean) ? (
                  businesses.map((b, i) => (
                    <td key={b.slug}>
                      {pages[i] ? (
                        <a href={pages[i]} target="_blank" rel="noopener" aria-label={`${b.name} 웨딩 촬영 공식 안내 (새 창)`}>
                          가능
                        </a>
                      ) : (
                        <small>미확인, 전화로 먼저 확인</small>
                      )}
                    </td>
                  ))
                ) : (
                  <td colSpan={businesses.length}>웨딩 촬영 여부 미확인, 전화로 먼저 확인</td>
                )}
              </tr>
            )}
            <tr>
              <td />
              {businesses.map((b) => (
                <td key={b.slug}>
                  {b.slug === pickedSlug ? (
                    <span className="chosen">선택됨</span>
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
        <p>AI 답변에 이름이 나온 횟수예요. 품질이나 만족도가 아니에요.</p>
        <p>
          <a href={questionUrl(step.leaf, regionSlug)} target="_blank" rel="noopener">
            출처: GenRank.com
          </a>
        </p>
        <button type="button" className="primary second" onClick={() => dialog.current?.close()}>
          닫기
        </button>
      </dialog>
    </div>
  );
}

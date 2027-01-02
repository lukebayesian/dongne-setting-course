"use client";
import { useEffect, useState } from "react";
import { askText } from "@/lib/ask";
import { checkOf, purposeOf } from "@/lib/checks";
import { evidence, type Business } from "@/lib/genrank";
import { nextAction, type State } from "@/lib/progress";
import { findStep } from "@/lib/courses";
import { daysUntil, dueDay, dueLabel, dueText, today, type Due } from "@/lib/schedule";
import { kakaoMapUrl, mapQuery, naverMapUrl } from "@/lib/share";
import { Pen } from "./Pen";
import { copyText } from "./send";

type Props = {
  regionName: string;
  courseSlug: string;
  step: { leaf: string; label: string; due: Due; businesses: Business[] };
  /** 이미 고른 업체. 없으면 가장 많이 언급된 후보부터 물어보게 한다. */
  picked?: { slug: string; name: string };
  state?: State;
  date?: string;
  ready: boolean;
  onPick: (b: Business) => void;
  onRecord: (state: State, message: string) => void;
  onOthers: () => void;
};

const COPIED = "문의 질문을 복사했어요. 문자나 채팅에 붙여 넣으세요.";

/** 결과 화면 맨 위의 지금 할 일 하나. 마감이 가장 이른 남은 단계이고, 전화와 지도와 질문을 바로 쓴다. */
export function NowCard({ regionName, courseSlug, step, picked, state, date, ready, onPick, onRecord, onOthers }: Props) {
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const top = step.businesses[0];
  const place = picked ?? top;
  const shown = step.businesses.find((b) => b.slug === place.slug);
  const action = picked && nextAction(findStep(courseSlug, step.leaf), picked.name, state);
  const purpose = purposeOf(courseSlug, step.leaf);
  const question = askText(place.name, step.leaf, purpose ? { purpose, status: checkOf(place.slug, step.leaf).status } : undefined);
  const query = mapQuery(regionName, place.name);
  const left = date && daysUntil(dueDay(date, step.due), today());
  const others = step.businesses.length - 1;

  return (
    <section className="now" aria-label="지금 할 일">
      <h2>
        <Pen>지금</Pen> 할 일
      </h2>
      <p className="what">{action ? action.text : `${place.name}부터 물어보세요`}</p>
      <p className="until">
        {date ? dueText(date, step.due) : `${dueLabel(step.due)}에 챙길 일이에요`}
        {typeof left === "number" && <b data-late={left < 0 || undefined}>{left < 0 ? `${-left}일 지남` : left === 0 ? "오늘" : `${left}일 남음`}</b>}
      </p>
      <small>
        {step.label} 단계{shown && `, ${evidence(shown)}`}
      </small>
      <a className="primary" href={naverMapUrl(query)} target="_blank" rel="noopener" aria-label={`${place.name} 전화번호를 네이버지도에서 찾기 (새 창)`}>
        전화번호 찾기
      </a>
      <div className="row">
        <a className="chip" href={kakaoMapUrl(query)} target="_blank" rel="noopener" aria-label={`${place.name} 카카오맵에서 보기 (새 창)`}>
          지도 보기
        </a>
        {question && (
          <button type="button" className="chip" aria-label={`${place.name}에 물어볼 질문 복사`} onClick={async () => setNotice(await copyText(question, COPIED))}>
            {notice === COPIED ? "복사 완료" : "질문 복사"}
          </button>
        )}
        <button
          type="button"
          className="chip"
          disabled={!ready}
          aria-label={action ? `${place.name}, ${action.label}` : `${place.name} 고르기`}
          onClick={() => (action ? onRecord(action.state, `${place.name}, "${action.label}"로 적었어요.`) : onPick(top))}
        >
          {action ? action.label : "여기로 고르기"}
        </button>
      </div>
      <p role="status" className="hint">
        {notice}
      </p>
      <div className="more">
        {question && (
          <details>
            <summary>물어볼 질문 보기</summary>
            <p className="ask">{question}</p>
          </details>
        )}
        {others > 0 && (
          <button type="button" className="quiet" onClick={onOthers}>
            다른 후보 {others}곳 보기
          </button>
        )}
      </div>
    </section>
  );
}

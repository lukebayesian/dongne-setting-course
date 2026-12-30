import { monthDay, questionUrl, type Business, type LeafData } from "@/lib/genrank";
import { Pen } from "./Pen";

type Props = { leaf: string; label: string; region: string; data: LeafData; business: Business; pen?: boolean };

/** 업체 화면에서 단계 하나의 언급 기록 */
export function Record({ leaf, label, region, data, business, pen }: Props) {
  return (
    <section className="record">
      <h2>{label} 단계의 언급 기록</h2>
      <dl>
        <div>
          <dt>언급 횟수</dt>
          <dd>
            {pen ? <Pen>{business.mentions}번</Pen> : `${business.mentions}번`} <small>질문 {data.asked}번 중</small>
          </dd>
        </div>
        <div>
          <dt>언급한 AI 서비스</dt>
          <dd>
            {business.aiCount}종 <small>{data.panel}종 중</small>
          </dd>
        </div>
        <div>
          <dt>기준일</dt>
          <dd>{monthDay(data.week)}</dd>
        </div>
      </dl>
      <p>
        AI에게 “{data.question}”라고 물었어요.{" "}
        <a href={questionUrl(leaf, region)} target="_blank" rel="noopener">
          GenRank.com에서 질문 보기
        </a>
      </p>
    </section>
  );
}

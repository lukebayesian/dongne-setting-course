import Link from "next/link";
import type { ReactNode } from "react";
import type { Contrast as Data, Side, Tally } from "@/lib/facts";
import { asOf, businessUrl, questionUrl } from "@/lib/genrank";
import { LoadingNote } from "./Loading";
import { Pen } from "./Pen";

type Props = {
  data: Data;
  /** 같은 질문을 한 모든 동네를 센 결과. 기준일이 같을 때만 있다. */
  tally: Tally | null;
  /** 답이 모인 동네의 업체 화면 */
  check: string;
  /** 답이 갈린 동네에서 후보를 나란히 비교하는 주소 */
  compare: { href: string; count: number } | null;
  /** 이번 측정을 기다리는 동안 저장본을 먼저 보여 준다. */
  loading?: boolean;
  /** 숫자 바로 아래에 둘 시작 버튼 */
  children: ReactNode;
};

/** 처음 온 사람이 보는 첫 화면. 같은 질문에 동네마다 답이 얼마나 갈리는지 한 줄로 말하고, 두 동네의 사례를 바로 할 일로 잇는다. */
export function Contrast({ data, tally, check, compare, loading, children }: Props) {
  const { high, low, usual, topic } = data;
  return (
    <section id="contrast" className="headline">
      <h1>
        {tally ? (
          <>
            {tally.regions}개 동네 중{" "}
            <span className="nowrap">
              <Pen>{tally.split}곳</Pen>은
            </span>{" "}
            AI 답이 갈렸어요
          </>
        ) : (
          "같은 질문인데, 동네마다 AI 답이 달라요"
        )}
      </h1>
      <p className="rule">
        “{topic} 추천해 줘”를 동네마다 {high.asked}번 물었어요.
        {tally && " 가장 많이 나온 곳도 절반이 안 되면 갈린 거예요."}
      </p>
      <ul className="duo">
        <Row side={high} text="같은 곳이 나왔어요">
          <Link className="chip" href={check} prefetch={false} aria-label={`${high.place}에서 가장 많이 나온 ${high.top.name} 확인하기`}>
            업체 확인하기
          </Link>
        </Row>
        <Row side={low} text={`많아야 ${low.top.mentions}번, 답이 갈렸어요`} pen={!tally}>
          {compare && (
            <Link className="chip" href={compare.href} prefetch={false} aria-label={`${low.place} 후보 ${compare.count}곳 비교하기`}>
              {compare.count}곳 비교하기
            </Link>
          )}
        </Row>
      </ul>
      <p className="as-of">
        <span>{asOf(high.week)}</span>
        <a href={questionUrl(data.leaf, high.region)} target="_blank" rel="noopener">
          출처: GenRank.com
        </a>
        <span>언급률은 품질이 아니에요.</span>
      </p>
      {loading && <LoadingNote>저장해 둔 결과예요. 새 측정을 불러오고 있어요.</LoadingNote>}
      {children}
      <details>
        <summary>숫자의 근거 보기</summary>
        <small className="evidence">
          가장 많이 나온 업체가 {high.asked}번 중 몇 번 나왔는지 센 숫자예요.
          {usual && ` 다른 지역 ${usual.regions}곳의 중간값은 ${usual.mentions}번이에요.`}
          {[high, low].map((s) => (
            <span key={s.region}>
              <a href={businessUrl(s.top.slug)} target="_blank" rel="noopener">
                GenRank.com에서 {s.top.name} 보기
              </a>
              <a href={questionUrl(data.leaf, s.region)} target="_blank" rel="noopener">
                GenRank.com에서 “{s.question}” 확인
              </a>
            </span>
          ))}
        </small>
      </details>
    </section>
  );
}

function Row({ side, text, pen, children }: { side: Side; text: string; pen?: boolean; children: ReactNode }) {
  const count = <b>{side.top.mentions}</b>;
  return (
    <li>
      <strong>{side.place}</strong>
      <span className="count">
        {pen ? <Pen>{count}</Pen> : count}/{side.asked}번
      </span>
      {children}
      <span className="said">{text}</span>
    </li>
  );
}

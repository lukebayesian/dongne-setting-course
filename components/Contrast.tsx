import Link from "next/link";
import type { ReactNode } from "react";
import { CHECKED_AT, checkOf, purposeOf } from "@/lib/checks";
import type { Contrast as Data, Side } from "@/lib/facts";
import { asOf, businessUrl, monthDay, nextWeek, questionUrl } from "@/lib/genrank";
import { LoadingNote } from "./Loading";

type Props = {
  data: Data;
  /** 답이 모인 동네의 업체 화면 */
  check: string;
  /** 답이 갈린 동네에서 후보를 나란히 비교하는 주소 */
  compare: { href: string; count: number } | null;
  /** 위의 전국 집계에 이미 적은 기준일의 주. 같으면 날짜와 출처를 다시 적지 않는다. */
  shownWeek?: string;
  /** 이번 측정을 기다리는 동안 저장본을 먼저 보여 준다. */
  loading?: boolean;
  /** 숫자 바로 아래에 둘 시작 버튼 */
  children: ReactNode;
};

/** 전국 집계 아래에 두는 두 동네의 사례. 답이 모인 곳과 갈린 곳을 바로 할 일로 잇는다. */
export function Contrast({ data, check, compare, shownWeek, loading, children }: Props) {
  const { high, low, usual, topic } = data;
  const purpose = purposeOf("wedding", data.leaf);
  return (
    <section id="contrast" className="headline">
      {/* 저장한 사람에게는 위의 집계 설명을 접으므로, 무엇을 물었는지 여기에 적는다. */}
      <p className="topic">“{data.topic} 추천해 줘”를 {high.asked}번 물었어요.</p>
      <ul className="duo">
        <Row side={high} text="같은 곳이 나왔어요">
          <Link className="chip" href={check} prefetch={false} aria-label={`${high.place}에서 가장 많이 나온 ${high.top.name} 확인하기`}>
            업체 확인하기
          </Link>
        </Row>
        <Row side={low} text={`많아야 ${low.top.mentions}번, 답이 갈렸어요`}>
          {compare && (
            <Link className="chip" href={compare.href} prefetch={false} aria-label={`${low.place} 후보 ${compare.count}곳 비교하기`}>
              {compare.count}곳 비교하기
            </Link>
          )}
        </Row>
      </ul>
      {purpose && <Checked side={high} leaf={data.leaf} purpose={purpose} />}
      <p className="as-of">
        {high.week !== shownWeek && (
          <>
            <span>{asOf(high.week)}</span>
            <a href={questionUrl(data.leaf, high.region)} target="_blank" rel="noopener">
              출처: GenRank.com
            </a>
          </>
        )}
        {!purpose && <span>언급률은 품질이 아니에요.</span>}
      </p>
      {loading && <LoadingNote>저장해 둔 결과예요. 새 측정을 불러오고 있어요.</LoadingNote>}
      {children}
      <p className="next-week">다음 측정은 {monthDay(nextWeek())}(일)에 시작해요.</p>
      <details>
        <summary>숫자의 근거 보기</summary>
        <small className="evidence">
          가장 많이 나온 업체가 {high.asked}번 중 몇 번 나왔는지 센 숫자예요. 언급률은 품질이 아니에요.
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

const SAID = {
  confirmed: (purpose: string) => `공식 안내에서 ${purpose}을 확인했어요`,
  not_found: (purpose: string) => `공식 안내에서 ${purpose}은 확인되지 않았어요`,
  unchecked: (purpose: string) => `${purpose}은 아직 미확인이에요`,
};

/** 답이 모인 동네의 1위 업체가 그 일을 하는지, 공식 안내로 확인한 결과 */
function Checked({ side, leaf, purpose }: { side: Side; leaf: string; purpose: string }) {
  const { status, sources, looked } = checkOf(side.top.slug, leaf);
  return (
    <p className="verdict">
      AI가 {side.asked}번 중 {side.top.mentions}번 추천한 {side.place} 사진관, {SAID[status](purpose)}.{" "}
      <small>
        {sources[0] && (
          <a href={sources[0].url} target="_blank" rel="noopener">
            {sources[0].label}
          </a>
        )}
        {looked && ` ${monthDay(CHECKED_AT)} 확인`}
      </small>
    </p>
  );
}

function Row({ side, text, children }: { side: Side; text: string; children: ReactNode }) {
  return (
    <li>
      <strong>{side.place}</strong>
      <span className="count">
        <b>{side.top.mentions}</b>/{side.asked}번
      </span>
      {children}
      <span className="said">{text}</span>
    </li>
  );
}

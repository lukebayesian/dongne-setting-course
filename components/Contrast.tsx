import Link from "next/link";
import type { ReactNode } from "react";
import type { Contrast as Data, Side } from "@/lib/facts";
import { asOf, businessUrl, questionUrl } from "@/lib/genrank";
import { WeekTag } from "./GenRankLink";
import { LiveCard, PopNumber } from "./LiveCard";
import { LoadingNote } from "./Loading";

type Props = {
  data: Data;
  /** 답이 모인 동네의 업체 화면 */
  check: string;
  /** 답이 갈린 동네에서 후보를 나란히 비교하는 주소 */
  compare: { href: string; count: number } | null;
  /** 이번 측정을 기다리는 동안 저장본을 먼저 보여 준다. */
  loading?: boolean;
};

/** 같은 질문에 답이 가장 다르게 나온 두 동네를 큰 숫자로 보여 주고, 동네마다 바로 할 일로 잇는다. */
export function Contrast({ data, check, compare, loading }: Props) {
  const { high, low, usual } = data;
  return (
    <LiveCard id="contrast" className="headline beam">
      <h2>{data.title}</h2>
      <ul className="duo">
        <Tile side={high} text="같은 곳이 나왔어요">
          <Link href={check} prefetch={false} aria-label={`${high.place}에서 가장 많이 나온 ${high.top.name} 확인하기`}>
            업체 확인하기
          </Link>
        </Tile>
        <Tile side={low} text="가장 많이 나온 곳이에요">
          {compare && (
            <Link href={compare.href} prefetch={false} aria-label={`${low.place} 후보 ${compare.count}곳 비교하기`}>
              {compare.count}곳 비교하기
            </Link>
          )}
        </Tile>
      </ul>
      <p className="as-of">
        <WeekTag week={high.week} />
        <a href={questionUrl(data.leaf, high.region)} target="_blank" rel="noopener">
          출처: GenRank.com
        </a>
      </p>
      <p className="why">{low.place}처럼 답이 갈리면 한 곳만 믿지 말고 비교해야 해요.</p>
      {loading && <LoadingNote>저장된 결과를 먼저 보여 드려요. 새 측정을 불러오는 중입니다.</LoadingNote>}
      <details>
        <summary>숫자의 근거 보기</summary>
        <small className="evidence">
          {asOf(high.week)}, 동네마다 {high.asked}번 물었을 때 가장 많이 언급된 업체의 횟수예요.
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
    </LiveCard>
  );
}

/** 막대의 전체 길이는 물은 횟수다. */
function Tile({ side, text, children }: { side: Side; text: string; children: ReactNode }) {
  return (
    <li>
      <strong>{side.place}</strong>
      <PopNumber value={side.top.mentions} unit="번" />
      <i aria-hidden="true">
        <i style={{ width: `${(side.top.mentions / side.asked) * 100}%` }} />
      </i>
      <span>{text}</span>
      {children}
    </li>
  );
}

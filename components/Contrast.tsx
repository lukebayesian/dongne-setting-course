import Link from "next/link";
import type { Contrast as Data, Side } from "@/lib/facts";
import { asOf, businessUrl, questionUrl } from "@/lib/genrank";
import { LiveCard, PopNumber } from "./LiveCard";
import { LoadingNote } from "./Loading";

type Props = { data: Data; course: { href: string; title: string } | null; /** 이번 측정을 기다리는 동안 저장본을 먼저 보여 준다. */ loading?: boolean };

/** 같은 질문에 답이 가장 다르게 나온 두 동네를 큰 숫자로 보여 준다. */
export function Contrast({ data, course, loading }: Props) {
  const { high, low, usual } = data;
  return (
    <LiveCard id="contrast" className="headline beam">
      <h2>{data.title}</h2>
      <ul className="duo">
        <Tile side={high} text="같은 곳이 나왔어요" />
        <Tile side={low} text="가장 많이 나온 곳이에요" />
      </ul>
      <p className="why">
        <strong>왜 중요할까요?</strong> {low.place}처럼 답이 갈리는 동네에서는 AI가 말한 한 곳만 믿지 말고 여러 곳을 비교해야 해요.
      </p>
      {loading && <LoadingNote>저장된 결과를 먼저 보여 드려요. 새 측정을 불러오는 중입니다.</LoadingNote>}
      <small className="evidence">
        {asOf(high.week)}, 동네마다 {high.asked}번 물었을 때 가장 많이 언급된 업체의 횟수예요.
        {usual && ` 다른 지역 ${usual.regions}곳의 중간값은 ${usual.mentions}번이에요.`}
        {[high, low].map((s) => (
          <a key={s.region} href={questionUrl(data.leaf, s.region)} target="_blank" rel="noopener">
            GenRank.com에서 “{s.question}” 확인
          </a>
        ))}
      </small>
      {course && (
        <Link href={course.href} prefetch={false}>
          {course.title} 보기
        </Link>
      )}
    </LiveCard>
  );
}

/** 막대의 전체 길이는 물은 횟수다. */
function Tile({ side, text }: { side: Side; text: string }) {
  return (
    <li>
      <strong>{side.place}</strong>
      <PopNumber value={side.top.mentions} unit="번" />
      <i aria-hidden="true">
        <i style={{ width: `${(side.top.mentions / side.asked) * 100}%` }} />
      </i>
      <span>{text}</span>
      <a href={businessUrl(side.top.slug)} target="_blank" rel="noopener" aria-label={`${side.top.name}, GenRank.com 업체 페이지 (새 창)`}>
        {side.top.name}
      </a>
    </li>
  );
}

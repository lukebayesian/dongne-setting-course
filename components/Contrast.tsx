import Link from "next/link";
import type { Contrast as Data, Side } from "@/lib/facts";
import { asOf, businessUrl, questionUrl } from "@/lib/genrank";
import { PopNumber, LiveCard } from "./LiveCard";

type Props = { data: Data; course: { href: string; title: string } | null };

/** 같은 질문에 답이 가장 다르게 나온 두 동네를 막대로 보여 준다. */
export function Contrast({ data, course }: Props) {
  const { high, low, usual } = data;
  return (
    <LiveCard id="contrast" className="headline beam">
      <h2>같은 질문, 다른 동네</h2>
      <p className="surprise">
        {data.title.map((line, i) => (
          <span key={line}>{i === 0 ? line : line.split(/(\d+번)/).map((part, j) => (j % 2 ? <b key={j}>{part}</b> : part))} </span>
        ))}
      </p>
      <p>
        질문은 같고 동네 이름만 달라요. {high.place}에서는 AI들이 대체로 같은 곳을 말해요. {low.place}에서는 AI마다 다른 곳을 말해요.
      </p>
      <ul className="bars">
        <Bar side={high} />
        {usual && (
          <li data-usual>
            <span>다른 지역 {usual.regions}곳의 중간값</span>
            <PopNumber value={usual.mentions} unit="번" />
            <i aria-hidden="true" style={{ width: `${(usual.mentions / high.asked) * 100}%` }} />
          </li>
        )}
        <Bar side={low} />
      </ul>
      <small className="evidence">
        근거: 가장 많이 언급된 업체의 횟수 / AI에게 물은 {high.asked}번 · {asOf(high.week)}
        {usual && usual.week !== high.week && ` · 중간값은 ${asOf(usual.week)}`}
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

function Bar({ side }: { side: Side }) {
  return (
    <li>
      <span>
        <strong>{side.place}</strong>{" "}
        <a href={businessUrl(side.top.slug)} target="_blank" rel="noopener" aria-label={`${side.top.name}, GenRank.com 업체 페이지`}>
          {side.top.name}
        </a>
      </span>
      <PopNumber value={side.top.mentions} unit="번" />
      <i aria-hidden="true" style={{ width: `${(side.top.mentions / side.asked) * 100}%` }} />
    </li>
  );
}

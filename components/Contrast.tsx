import Link from "next/link";
import type { Contrast as Data, Side } from "@/lib/facts";
import { businessUrl, dot, questionUrl } from "@/lib/genrank";
import { CountUp, LiveCard } from "./LiveCard";

type Props = { data: Data; course: { href: string; title: string } | null };

/** 홈 제목에 올린 비교의 근거. 같은 질문에 답이 가장 다르게 나온 두 동네를 막대로 보여 준다. */
export function Contrast({ data, course }: Props) {
  const { high, low, usual } = data;
  return (
    <LiveCard id="contrast" className="headline">
      <h2>같은 질문, 다른 동네</h2>
      <p>
        질문은 같고 동네 이름만 달라요. {high.place}에서는 AI들이 대체로 같은 곳을 말해요. {low.place}에서는 AI마다 다른 곳을 말해요.
      </p>
      <ul className="bars">
        <Bar side={high} />
        {usual && (
          <li data-usual>
            <span>다른 지역 {usual.regions}곳의 중간값</span>
            <CountUp to={usual.mentions} unit="번" />
            <i aria-hidden="true" style={{ width: `${(usual.mentions / high.asked) * 100}%` }} />
          </li>
        )}
        <Bar side={low} />
      </ul>
      <small className="evidence">
        근거: 가장 많이 언급된 업체의 횟수 / AI에게 물은 {high.asked}번 · 측정 주 {dot(high.week)}
        {usual && usual.week !== high.week && ` · 중간값은 ${dot(usual.week)} 주`}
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

/** 홈의 제목. 가장 크게 갈린 두 동네의 숫자를 그대로 쓴다. */
export function ContrastTitle({ data }: { data: Data }) {
  return (
    <>
      <h1 className="surprise">
        {data.title.map((line, i) => (
          <span key={line}>{i === 0 ? line : line.split(/(\d+번)/).map((part, j) => (j % 2 ? <b key={j}>{part}</b> : part))} </span>
        ))}
      </h1>
      <p className="lead">동네가 바뀌면 답도 바뀝니다. 이사, 결혼, 출산, 반려동물에 필요한 곳을 할 일 순서대로 골라 보세요.</p>
      <p className="cited">
        측정 주 {dot(data.high.week)}, 출처: GenRank.com <a href="#contrast">근거 보기</a>
      </p>
    </>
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
      <CountUp to={side.top.mentions} unit="번" />
      <i aria-hidden="true" style={{ width: `${(side.top.mentions / side.asked) * 100}%` }} />
    </li>
  );
}

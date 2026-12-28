import Link from "next/link";
import type { Contrast as Data, Side } from "@/lib/facts";
import { businessUrl, dot, questionUrl } from "@/lib/genrank";

type Props = { data: Data; course: { href: string; title: string } | null };

/** 홈의 대표 사실. 같은 질문에 답이 가장 다르게 나온 두 동네를 나란히 보여 준다. */
export function Contrast({ data, course }: Props) {
  const { title, high, low, usual } = data;
  return (
    <section className="headline" aria-label="이 동네에서만 보이는 것">
      <small>이 동네에서만 보이는 것</small>
      <h2>
        {title.map((line) => (
          <span key={line}>{line} </span>
        ))}
      </h2>
      <p>질문은 같고 동네 이름만 다릅니다. AI의 답이 한 곳으로 모이는 동네가 있고, 갈리는 동네가 있습니다.</p>
      <ul className="bars">
        <Bar side={high} />
        {usual && (
          <li data-usual>
            <span>다른 지역 {usual.regions}곳의 중간값</span>
            <b>{usual.mentions}번</b>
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
    </section>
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
      <b>{side.top.mentions}번</b>
      <i aria-hidden="true" style={{ width: `${(side.top.mentions / side.asked) * 100}%` }} />
    </li>
  );
}

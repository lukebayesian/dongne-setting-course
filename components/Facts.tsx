import type { Fact } from "@/lib/facts";
import { questionUrl } from "@/lib/genrank";

/** 사실의 근거 숫자와, 그 숫자가 나온 GenRank.com 질문 페이지 */
export function Basis({ fact, region }: { fact: Fact; region: string }) {
  return (
    <small className="evidence">
      근거: {fact.basis}
      {fact.links.map((l) => (
        <a key={l.leaf} href={questionUrl(l.leaf, region)} target="_blank" rel="noopener">
          GenRank.com에서 {l.label} 확인
        </a>
      ))}
    </small>
  );
}

export function Facts({ facts, region }: { facts: Fact[]; region: string }) {
  if (facts.length === 0) return null;
  return (
    <section className="facts">
      <h2>이 동네에서만 보이는 것</h2>
      <ul>
        {facts.map((f) => (
          <li key={f.title}>
            <h3>{f.title}</h3>
            <p>{f.detail}</p>
            <Basis fact={f} region={region} />
          </li>
        ))}
      </ul>
    </section>
  );
}

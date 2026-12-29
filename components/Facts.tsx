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

/** 가장 두드러진 사실 한 문장만 먼저 보이고, 설명과 근거는 접어 둔다. */
export function Facts({ facts, region }: { facts: Fact[]; region: string }) {
  if (facts.length === 0) return null;
  return (
    <section className="facts">
      <h2>이 동네에서만 보이는 것</h2>
      <p className="first">{facts[0].title}</p>
      <details>
        <summary>근거와 {facts.length > 1 ? `사실 ${facts.length - 1}개 더` : "설명"} 보기</summary>
      <ul>
        {facts.map((f, i) => (
          <li key={f.title}>
            {i > 0 && <h3>{f.title}</h3>}
            <p>{f.detail}</p>
            <Basis fact={f} region={region} />
          </li>
        ))}
      </ul>
      </details>
    </section>
  );
}

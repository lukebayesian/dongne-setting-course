import type { Fact } from "@/lib/facts";
import { questionUrl } from "@/lib/genrank";

const SHOWN = 2;

function Item({ fact, region }: { fact: Fact; region: string }) {
  return (
    <li>
      <h3>{fact.title}</h3>
      <p>{fact.detail}</p>
      <small>
        근거: {fact.basis}{" "}
        <a href={questionUrl(fact.leaf, region)} target="_blank" rel="noopener" aria-label={`${fact.title}, GenRank.com에서 확인`}>
          GenRank.com에서 확인
        </a>
      </small>
    </li>
  );
}

export function Facts({ facts, region }: { facts: Fact[]; region: string }) {
  if (facts.length === 0) return null;
  const rest = facts.slice(SHOWN);
  return (
    <section className="facts">
      <h2>이 동네에서만 보이는 것</h2>
      <ul>
        {facts.slice(0, SHOWN).map((f) => (
          <Item key={f.title} fact={f} region={region} />
        ))}
      </ul>
      {rest.length > 0 && (
        <details>
          <summary>{rest.length}가지 더 보기</summary>
          <ul>
            {rest.map((f) => (
              <Item key={f.title} fact={f} region={region} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

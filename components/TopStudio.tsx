import { asOf, businessUrl, questionUrl } from "@/lib/genrank";
import type { TallyRow } from "@/lib/tally";
import { CheckNote } from "./CheckNote";

const CRITERIA = "https://github.com/lukebayesian/dongne-setting-course/blob/dev/docs/checks.md";
const LEAF = "services-events-photography";

/** 고른 동네에서 가장 많이 나온 사진관과, 웨딩 촬영을 하는지 확인한 결과 */
export function TopStudio({ label, row }: { label: string; row?: TallyRow }) {
  if (!row) return <p className="hint">{label}은 동네 1위 사진관을 아직 확인하지 않았어요.</p>;
  return (
    <section className="studio" aria-label={`${label} 1위 사진관`}>
      <h2>{row.top}</h2>
      <p>
        {label}에서 “사진관 추천해 줘”를 {row.asked}번 물어 {row.mentions}번 나왔어요.
      </p>
      <CheckNote slug={row.topSlug} name={row.top} leaf={LEAF} purpose="웨딩 촬영" />
      <p className="as-of">
        <span>{asOf(row.week)}</span>
        <a href={businessUrl(row.topSlug)} target="_blank" rel="noopener">
          GenRank.com에서 보기
        </a>
        <a href={questionUrl(LEAF, row.slug)} target="_blank" rel="noopener">
          출처: GenRank.com
        </a>
        <a href={CRITERIA} target="_blank" rel="noopener">
          확인 기준
        </a>
      </p>
    </section>
  );
}

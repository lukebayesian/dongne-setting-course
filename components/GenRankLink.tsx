import { asOf, businessUrl, questionUrl } from "@/lib/genrank";

/** 업체의 측정 결과를 확인하는 GenRank.com 업체 페이지. 업체가 나오는 화면마다 같은 말과 모양으로 붙인다. */
export function GenRankLink({ slug, name, small, text = "GenRank.com에서 보기" }: { slug: string; name: string; small?: boolean; text?: string }) {
  return (
    <a className={small ? "genrank small" : "genrank"} href={businessUrl(slug)} target="_blank" rel="noopener" aria-label={`${name}, GenRank.com에서 보기 (새 창)`}>
      {text} <span aria-hidden="true">↗</span>
    </a>
  );
}

/** "12월 27일 기준". 업체마다 되풀이하지 않고 업체 묶음마다 한 번만 붙인다. */
export const WeekTag = ({ week }: { week: string }) => <span className="week-tag">{asOf(week)}</span>;

/** 업체 묶음의 머리. 기준일과 출처를 한 번만 적는다. */
export const GroupHead = ({ leaf, region, week }: { leaf: string; region: string; week: string }) => (
  <p className="as-of">
    <WeekTag week={week} />
    <a href={questionUrl(leaf, region)} target="_blank" rel="noopener">
      출처: GenRank.com
    </a>
  </p>
);

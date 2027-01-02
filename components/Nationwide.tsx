import { asOf, monthDay, questionUrl } from "@/lib/genrank";
import type { Nationwide as Data } from "@/lib/tally";
import { Pen } from "./Pen";

const CRITERIA = "https://github.com/lukebayesian/dongne-setting-course/blob/dev/docs/tally.md";

/** 첫 화면의 동네 고르기 아래. 저장해 둔 모든 동네를 센 한 줄이다. */
export function Nationwide({ data }: { data: Data }) {
  const { regions, split, asked, fromWeek, toWeek } = data;
  const example = data.rows.find((r) => !r.wide && r.split)?.slug;
  return (
    <section className="nationwide" aria-label="전국 집계">
      <h2>
        {regions}개 동네 중{" "}
        <span className="nowrap">
          <Pen>{split}곳</Pen>은
        </span>{" "}
        AI 답이 갈렸어요
      </h2>
      <p className="rule">사진관을 {asked}번 물어, 1위도 절반이 안 되면 갈린 거예요.</p>
      <p className="as-of">
        <span>{fromWeek === toWeek ? asOf(toWeek) : `${monthDay(fromWeek)}~${monthDay(toWeek)} 측정`}</span>
        <a href={CRITERIA} target="_blank" rel="noopener">
          판정 기준
        </a>
        {example && (
          <a href={questionUrl(data.question, example)} target="_blank" rel="noopener">
            출처: GenRank.com
          </a>
        )}
      </p>
    </section>
  );
}

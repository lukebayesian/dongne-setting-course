import { GenRankLink } from "./GenRankLink";
import { LoadingNote } from "./Loading";
import { StepArt } from "./StepArt";
import { SourceNote } from "./SourceNote";

export type PreviewCourse = {
  slug: string;
  name: string;
  /** 코스의 단계(leaf) */
  steps: string[];
  preview: { leaf: string; label: string; question: string; url: string; candidates: { name: string; slug: string; evidence: string }[] }[];
  week: string;
  fromWeek: string;
  toWeek: string;
};

/** 홈의 예시. 고른 동네의 코스에서 첫 단계를 미리 보여 준다. loading: 이번 측정을 기다리는 동안 저장본을 먼저 보여 준다. */
export function Preview({ region, course, loading }: { region: { slug: string; label: string }; course: PreviewCourse; loading?: boolean }) {
  return (
    <>
      <h2>
        예시: {region.label} {course.name} 코스
      </h2>
      <p className="hint">
        전체 {course.steps.length}단계 중 첫 단계입니다. AI에게{" "}
        <a href={course.preview[0].url} target="_blank" rel="noopener">
          “{course.preview[0].question}”
        </a>
        라고 물은 결과이고, 코스를 열면 나머지 단계도 볼 수 있습니다.
      </p>
      {loading && <LoadingNote>저장된 결과를 먼저 보여 드려요. 새 측정을 불러오는 중입니다.</LoadingNote>}
      <SourceNote region={region.slug} week={course.week} fromWeek={course.fromWeek} toWeek={course.toWeek} />
      <div className="preview">
        <ol>
          {course.preview.map((step, i) => (
            <li key={step.label}>
              <span className="step-label">
                {i + 1}단계 <i aria-hidden="true" /> {step.label}
              </span>
              <StepArt leaf={step.leaf} />
              <ul>
                {step.candidates.map((b) => (
                  <li key={b.name}>
                    <strong>{b.name}</strong>
                    <small>{b.evidence}</small>
                    <GenRankLink slug={b.slug} name={b.name} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

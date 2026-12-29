import { asOf } from "@/lib/genrank";
import { Bones, LoadingNote } from "./Loading";
import { StepArt } from "./StepArt";
import { SourceNote } from "./SourceNote";

export type PreviewCourse = {
  slug: string;
  name: string;
  /** 코스의 단계(leaf) */
  steps: string[];
  preview: { leaf: string; label: string; question: string; url: string; candidates: { name: string; url: string; evidence: string }[] }[];
  week: string;
  fromWeek: string;
  toWeek: string;
};

/** 홈의 예시. 고른 동네의 코스에서 첫 단계를 미리 보여 준다. */
export function Preview({ region, course }: { region: { slug: string; label: string }; course: PreviewCourse }) {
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
                    <small className="cite">
                      {asOf(course.week)}{" "}
                      <a href={b.url} target="_blank" rel="noopener" aria-label={`${b.name}, GenRank.com 업체 페이지`}>
                        출처: GenRank.com
                      </a>
                    </small>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
      <SourceNote region={region.slug} week={course.week} fromWeek={course.fromWeek} toWeek={course.toWeek} />
    </>
  );
}

export function PreviewLoading({ region, course }: { region: { label: string }; course: { name: string } }) {
  return (
    <>
      <h2>
        예시: {region.label} {course.name} 코스
      </h2>
      <LoadingNote>이번 측정을 불러오는 중입니다.</LoadingNote>
      <div className="preview">
        <Bones lines={6} />
      </div>
    </>
  );
}

"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { businessUrl, evidence, leafUrl, type Business } from "@/lib/genrank";
import { useSavedCourses, type SavedCourse } from "@/lib/saved";
import { BackIcon, ShareIcon } from "./Icons";

type Step = { leaf: string; label: string; task: string; question: string; businesses: Business[] };
type Props = {
  regionSlug: string;
  regionName: string;
  courseSlug: string;
  courseName: string;
  intro: string;
  steps: Step[];
  /** 출처와 다른 코스 링크 */
  children: ReactNode;
};

export function CourseChecklist({ regionSlug, regionName, courseSlug, courseName, intro, steps, children }: Props) {
  const id = `${regionSlug}/${courseSlug}`;
  const { ready, courses, update } = useSavedCourses();
  const [notice, setNotice] = useState("");

  const leaves = steps.map((s) => s.leaf);
  const entry = courses[id];
  // 매주 데이터가 바뀌면 단계도 달라질 수 있어, 지금 코스에 있는 단계만 센다.
  const done = leaves.filter((leaf) => entry?.done.includes(leaf));
  const saved = entry?.saved === true;
  const picks = entry?.picks ?? {};

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  function write(change: Partial<SavedCourse>, message = "") {
    const persisted = update(id, { regionName, courseName, steps: leaves, done, saved, picks, ...change });
    setNotice(persisted ? message : "이 브라우저에는 저장할 수 없어, 화면을 닫으면 사라집니다.");
  }

  /** 고른 곳을 다시 누르면 선택을 푼다. */
  function pick(step: Step, b: Business) {
    const { [step.leaf]: before, ...rest } = picks;
    write({
      picks: before?.slug === b.slug ? rest : { ...rest, [step.leaf]: { slug: b.slug, name: b.name, label: step.label } },
    });
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${regionName} ${courseName} 코스`, url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice("주소를 복사했습니다.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNotice("공유하지 못했습니다. 주소창의 주소를 복사해 주세요.");
    }
  }

  return (
    <>
      <header className="topbar">
        <Link href="/" aria-label="홈으로">
          <BackIcon />
        </Link>
        <span>
          {regionName} · {courseName} 코스
        </span>
        <button type="button" onClick={share} aria-label="이 코스 공유하기">
          <ShareIcon />
        </button>
      </header>

      <main className="course">
        <section className="summary">
          <h1>
            {regionName} {courseName} 세팅 코스
          </h1>
          <p>
            {intro}, {steps.length}단계
          </p>
          <p className="progress-text">
            진행 상황: {done.length} / {steps.length} 단계 완료
          </p>
          <progress max={steps.length} value={done.length} aria-label="진행 상황" />
        </section>

        <p className="basis">
          단계마다 최근 4주 동안 AI 답변에 많이 언급된 업체를 후보로 보여 줍니다. 품질이나 만족도 순위가 아니니, 마음에 드는 곳을 골라 두세요.
        </p>

        <ol className="timeline">
          {steps.map((step, i) => {
            const picked = picks[step.leaf];
            const gone = picked && !step.businesses.some((b) => b.slug === picked.slug);
            const checked = done.includes(step.leaf);
            return (
              <li key={step.leaf} data-done={checked || undefined}>
                <input
                  type="checkbox"
                  id={step.leaf}
                  checked={checked}
                  disabled={!ready}
                  onChange={() =>
                    write({ done: checked ? done.filter((leaf) => leaf !== step.leaf) : [...done, step.leaf] })
                  }
                />
                <div>
                  <h2>
                    <label htmlFor={step.leaf}>
                      <b>{String(i + 1).padStart(2, "0")}</b> {step.label}
                    </label>
                    {checked && <span className="badge">완료</span>}
                  </h2>
                  <p className="task">{step.task}</p>
                  <ul className="candidates" aria-label={`${step.label} 후보`}>
                    {step.businesses.map((b) => (
                      <li key={b.slug}>
                        <button type="button" disabled={!ready} aria-pressed={picked?.slug === b.slug} onClick={() => pick(step, b)}>
                          <strong>{b.name}</strong>
                          <small>{evidence(b)}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {gone && <p className="hint">전에 고른 곳({picked.name})이 이번 주 후보에는 없습니다.</p>}
                  <details>
                    <summary>업체 정보 보기</summary>
                    <div className="more">
                      <ul>
                        {step.businesses.map((b) => (
                          <li key={b.slug}>
                            <a href={businessUrl(b.slug)} target="_blank" rel="noopener">
                              {b.name} · GenRank에서 자세히 보기
                            </a>
                          </li>
                        ))}
                      </ul>
                      <p className="asked">
                        AI에게 한 질문: “{step.question}”{" "}
                        <a href={leafUrl(step.leaf, regionSlug)} target="_blank" rel="noopener">
                          GenRank에서 보기
                        </a>
                      </p>
                    </div>
                  </details>
                </div>
              </li>
            );
          })}
        </ol>

        {children}
      </main>

      <div className="savebar">
        <p role="status">{notice}</p>
        <button
          type="button"
          className="primary"
          disabled={!ready}
          aria-pressed={saved}
          onClick={() => write({ saved: !saved }, saved ? "저장을 취소했습니다." : "내 코스에 저장했습니다.")}
        >
          {saved ? "저장됨" : "코스 저장하기"}
        </button>
      </div>
    </>
  );
}

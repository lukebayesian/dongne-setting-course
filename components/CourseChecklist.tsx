"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { businessUrl, evidence, type Business } from "@/lib/genrank";
import { useSavedCourses, type Picks, type SavedCourse } from "@/lib/saved";
import { courseText } from "@/lib/share";
import { EventPhoto } from "./EventPhoto";
import { BackIcon, ShareIcon } from "./Icons";
import { LeaveGuard } from "./LeaveGuard";
import { MapLinks } from "./MapLinks";
import { sendCourse } from "./send";
import { TabBar } from "./TabBar";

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
  const { ready, courses, update, remove } = useSavedCourses();
  const [notice, setNotice] = useState("");
  // undefined: 아직 손대지 않아 첫 번째 안 고른 단계를 연다. null: 모두 접혀 있다.
  const [opened, setOpened] = useState<string | null | undefined>();
  const [showAll, setShowAll] = useState(false);
  const moveTo = useRef<string | null>(null);
  const justSaved = useRef(false);

  const title = `${regionName} ${courseName} 코스`;
  const leaves = steps.map((s) => s.leaf);
  const labels = Object.fromEntries(steps.map((s) => [s.leaf, s.label]));
  const entry = courses[id];
  // 매주 데이터가 바뀌면 단계도 달라질 수 있어, 지금 코스에 있는 단계만 센다.
  const picks = entry?.picks ?? {};
  const count = leaves.filter((leaf) => picks[leaf]).length;
  const saved = entry?.saved === true;
  const savedPicks = saved ? (entry.savedPicks ?? picks) : {};
  const dirty = leaves.some((leaf) => picks[leaf]?.slug !== savedPicks[leaf]?.slug);
  const upToDate = saved && !dirty;
  const open = opened === undefined ? (leaves.find((leaf) => !picks[leaf]) ?? null) : opened;

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  // 검색 결과 등에서 #단계 주소로 들어오면 그 단계를 연다.
  useEffect(() => {
    const leaf = decodeURIComponent(window.location.hash.slice(1));
    if (steps.some((s) => s.leaf === leaf)) setOpened(leaf);
  }, [steps]);

  // 고른 버튼이 접혀 사라지므로, 카드가 바뀐 뒤 다음에 볼 카드로 초점과 화면을 옮긴다.
  useEffect(() => {
    if (!moveTo.current) return;
    const card = document.getElementById(moveTo.current);
    moveTo.current = null;
    card?.querySelector("button")?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: "nearest" });
  });

  // 저장 버튼이 사라지고 그 자리에 생기는 링크로 초점을 옮긴다.
  useEffect(() => {
    if (!justSaved.current) return;
    justSaved.current = false;
    document.getElementById("go-my")?.focus({ preventScroll: true });
  });

  function write(change: Partial<SavedCourse>, message = "") {
    const persisted = update(id, { regionName, courseName, steps: leaves, labels, picks, savedPicks, saved, savedAt: entry?.savedAt, ...change });
    setNotice(persisted ? message : "이 브라우저에는 저장할 수 없어, 화면을 닫으면 사라집니다.");
  }

  function save() {
    write({ saved: true, savedPicks: picks, savedAt: Date.now() }, `고른 업체 ${count}곳을 내 코스에 저장했습니다.`);
  }

  /** 마지막으로 저장한 상태로 되돌린다. 저장한 적이 없으면 모두 지운다. */
  function discard() {
    if (saved) write({ picks: savedPicks });
    else remove(id);
  }

  function toggle(leaf: string) {
    setShowAll(false);
    setOpened(open === leaf ? null : leaf);
  }

  /** 처음 고르면 카드를 접고 다음 안 고른 단계를 연다. 다른 곳으로 바꾸면 그대로 펼쳐 둔다. 고른 곳을 다시 누르면 선택을 푼다. */
  function pick(step: Step, b: Business) {
    const { [step.leaf]: before, ...rest } = picks;
    if (before?.slug === b.slug) {
      setOpened(step.leaf);
      write({ picks: rest });
      return;
    }
    const next: Picks = { ...rest, [step.leaf]: { slug: b.slug, name: b.name, label: step.label } };
    write({ picks: next });
    if (before) {
      setShowAll(false);
      setOpened(step.leaf);
      return;
    }
    const at = leaves.indexOf(step.leaf);
    const target = [...leaves.slice(at + 1), ...leaves.slice(0, at)].find((leaf) => !next[leaf]) ?? null;
    setShowAll(false);
    setOpened(target);
    moveTo.current = target ?? step.leaf;
  }

  async function share(text?: string) {
    setNotice(await sendCourse({ title, url: window.location.origin + window.location.pathname, text }));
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
        <button type="button" onClick={() => share()} aria-label="이 코스 공유하기">
          <ShareIcon />
        </button>
        <div className="progress">
          <p>
            {steps.length}단계 중 {count}단계 선택
          </p>
          <progress max={steps.length} value={count} aria-label="업체를 고른 단계" />
        </div>
      </header>

      <main className="course">
        <section className="summary">
          <div>
            <h1>
              {regionName} {courseName} 세팅 코스
            </h1>
            <p>
              {intro}, {steps.length}단계
            </p>
          </div>
          <div className="photo">
            <EventPhoto course={courseSlug} square />
          </div>
        </section>

        <p className="basis">
          단계마다 최근 4주 동안 AI 답변에 많이 언급된 업체를 후보로 보여 줍니다. 품질이나 만족도 순위가 아니니, 마음에 드는 곳을 골라 두세요.
        </p>

        <ol className="steps">
          {steps.map((step, i) => {
            const picked = picks[step.leaf];
            const gone = picked && !step.businesses.some((b) => b.slug === picked.slug);
            const isOpen = open === step.leaf;
            const onlyPicked = picked && !gone && !showAll;
            const current = step.businesses.find((b) => b.slug === picked?.slug);
            const most = Math.max(...step.businesses.map((b) => b.mentions));
            return (
              <li key={step.leaf} id={step.leaf} className="step" data-picked={picked ? true : undefined}>
                <h2>
                  <button type="button" aria-expanded={isOpen} aria-controls={`${step.leaf}-body`} onClick={() => toggle(step.leaf)}>
                    <span>
                      <b>{String(i + 1).padStart(2, "0")}</b> {step.label}
                    </span>
                    {picked && <span className="badge">선택 완료</span>}
                    {picked && !isOpen && <span className="picked">{picked.name}</span>}
                  </button>
                </h2>
                <div id={`${step.leaf}-body`} className="step-body" hidden={!isOpen}>
                  <p className="task">{step.task}</p>
                  <ul className="candidates" aria-label={`${step.label} 후보`}>
                    {step.businesses.map((b) => (
                      <li key={b.slug} hidden={onlyPicked && b.slug !== picked.slug} data-picked={picked?.slug === b.slug || undefined}>
                        <button type="button" disabled={!ready} aria-pressed={picked?.slug === b.slug} onClick={() => pick(step, b)}>
                          <strong>{b.name}</strong>
                          {b.mentions === most && <span className="most">AI 최다 언급</span>}
                          <small>{evidence(b)}</small>
                        </button>
                        <MapLinks regionName={regionName} name={b.name} />
                      </li>
                    ))}
                  </ul>
                  {gone && <p className="hint">전에 고른 곳({picked.name})이 이번 주 후보에는 없습니다.</p>}
                  {picked && !gone && step.businesses.length > 1 && (
                    <button type="button" className="quiet" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
                      {showAll ? "다른 후보 접기" : "다른 후보 보기"}
                    </button>
                  )}
                  {picked && (
                    <details>
                      <summary>업체 정보 보기</summary>
                      <div className="more">
                        <p>
                          <strong>{picked.name}</strong>
                        </p>
                        {current && <p>{evidence(current)}</p>}
                        <p>
                          <a href={businessUrl(picked.slug)} target="_blank" rel="noopener">
                            GenRank에서 자세히 보기
                          </a>
                        </p>
                        <p className="asked">AI에게 한 질문: “{step.question}”</p>
                        <p className="asked">전화번호와 위치는 네이버지도나 카카오맵에서 확인해 주세요.</p>
                      </div>
                    </details>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {children}
      </main>

      <div className="savebar">
        <p role="status">{notice}</p>
        {count > 0 && upToDate ? (
          <div className="pair">
            <Link id="go-my" className="primary" href="/my">
              내 코스 보기
            </Link>
            <button
              type="button"
              className="primary second"
              onClick={() => share(courseText(title, leaves.flatMap((leaf) => (picks[leaf] ? [picks[leaf]] : []))))}
            >
              공유하기
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="primary"
            disabled={!ready || count === 0}
            onClick={() => {
              justSaved.current = true;
              save();
            }}
          >
            {count === 0 ? "업체를 고르면 저장할 수 있습니다" : `고른 업체 ${count}곳 저장하기`}
          </button>
        )}
      </div>
      <TabBar />
      <LeaveGuard dirty={dirty} count={count} onSave={save} onDiscard={discard} />
    </>
  );
}

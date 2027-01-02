"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { findChanges, type Seen } from "@/lib/changes";
import type { Standout } from "@/lib/facts";
import { evidence, monthDay, NEW_WEEK, type Business } from "@/lib/genrank";
import { nextAction, progressOf, stateLabel } from "@/lib/progress";
import { NOT_KEPT, useSavedCourses, type Picks, type SavedCourse } from "@/lib/saved";
import { findStep } from "@/lib/courses";
import { dueDay, dueLabel, dueText, isDay, today, type Due } from "@/lib/schedule";
import { courseText, placePath, readHash } from "@/lib/share";
import { MAX_COMPARE, type Shared } from "@/lib/together";
import { EventPhoto } from "./EventPhoto";
import { Guides } from "./Guides";
import { Celebrate } from "./Celebrate";
import { GenRankLink, GroupHead } from "./GenRankLink";
import { BackIcon, CheckIcon, ShareIcon } from "./Icons";
import { Compare } from "./Compare";
import { CheckNote } from "./CheckNote";
import { purposeOf } from "@/lib/checks";
import { LeaveGuard } from "./LeaveGuard";
import { MapLinks } from "./MapLinks";
import { buzz } from "./motion";
import { Page, Shared as SharedPhoto } from "./Page";
import { NowCard } from "./NowCard";
import { Pending } from "./Pending";
import { Reward } from "./Reward";
import { Schedule } from "./Schedule";
import { sendCourse } from "./send";
import { StepArt } from "./StepArt";
import { TabBar } from "./TabBar";
import { Received, TogetherButton } from "./Together";
import { track } from "./track";

type Step = {
  leaf: string;
  label: string;
  task: string;
  due: Due;
  week: string;
  asked: number;
  panel: number;
  question: string;
  businesses: Business[];
  /** 저장본에 있는 이전 측정의 후보 */
  previous: Seen | null;
};
type Props = {
  regionSlug: string;
  regionName: string;
  courseSlug: string;
  courseName: string;
  intro: string;
  dateLabel: string;
  standout?: Standout;
  /** 네이버 지도 키가 있어 거리를 계산할 수 있는지 */
  canMeasure: boolean;
  steps: Step[];
  /** 측정 상태와 이 동네에서만 보이는 것 */
  top: ReactNode;
  /** 출처와 다른 코스 링크 */
  children: ReactNode;
};

export function CourseChecklist({ regionSlug, regionName, courseSlug, courseName, intro, dateLabel, standout, canMeasure, steps, top, children }: Props) {
  const id = `${regionSlug}/${courseSlug}`;
  const { ready, courses, unkept, update, remove } = useSavedCourses();
  const [notice, setNotice] = useState("");
  // undefined: 아직 손대지 않아 첫 번째 안 고른 단계를 연다. null: 모두 접혀 있다.
  const [opened, setOpened] = useState<string | null | undefined>();
  const [showAll, setShowAll] = useState(false);
  const [party, setParty] = useState(false);
  /** 홈의 "비교하기"로 들어와 후보를 바로 비교하는 단계 */
  const [comparing, setComparing] = useState<string | null>(null);
  const moveTo = useRef<string | null>(null);
  const justSaved = useRef(false);
  const chosen = useRef<string | null>(null);

  const title = `${regionName} ${courseName} 코스`;
  const leaves = steps.map((s) => s.leaf);
  const labels = Object.fromEntries(steps.map((s) => [s.leaf, s.label]));
  const entry = courses[id];
  // 매주 데이터가 바뀌면 단계도 달라질 수 있어, 지금 코스에 있는 단계만 센다.
  const picks = entry?.picks ?? {};
  /** 비교에 담은 업체. 단계마다 최대 3곳 */
  const basket = entry?.compare ?? {};
  const count = leaves.filter((leaf) => picks[leaf]).length;
  const saved = entry?.saved === true;
  const savedPicks = saved ? (entry.savedPicks ?? picks) : {};
  const dirty = leaves.some((leaf) => picks[leaf]?.slug !== savedPicks[leaf]?.slug);
  const upToDate = saved && !dirty;
  const date = isDay(entry?.date) ? entry.date : undefined;
  const changes = saved && entry.seen ? findChanges(steps, entry.seen) : null;
  const isNew = (leaf: string, slug: string) => changes?.added.some((a) => a.leaf === leaf && a.slug === slug);
  const stateOf = (leaf: string) => progressOf(entry?.progress, leaf, picks[leaf]?.slug)?.state;
  /** 지금 할 일이 남은 첫 단계. 단계는 마감이 이른 순서다. */
  const now = steps.find((s) => (picks[s.leaf] ? nextAction(findStep(courseSlug, s.leaf), picks[s.leaf].name, stateOf(s.leaf)) : s.businesses.length > 0));
  const open = opened === undefined ? (leaves.find((leaf) => !picks[leaf]) ?? null) : opened;

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => track("course_open", id), [id]);

  useEffect(() => {
    if (!party) return;
    const timer = setTimeout(() => setParty(false), 3600);
    return () => clearTimeout(timer);
  }, [party]);

  // 검색 결과 등에서 #단계 주소로 들어오면 그 단계를 연다.
  useEffect(() => {
    const { leaf, compare } = readHash(decodeURIComponent(window.location.hash));
    const step = steps.find((s) => s.leaf === leaf);
    if (!step) return;
    setOpened(leaf);
    if (!compare) return;
    // 새로 고칠 때 비교 창이 다시 뜨지 않게 주소에는 단계만 남긴다.
    window.history.replaceState(window.history.state, "", `#${leaf}`);
    if (step.businesses.length > 1) setComparing(leaf);
  }, [steps]);

  // 고른 버튼이 접혀 사라지므로, 카드가 바뀐 뒤 다음에 볼 카드로 초점과 화면을 옮긴다.
  useEffect(() => {
    if (!moveTo.current) return;
    const card = document.getElementById(moveTo.current);
    moveTo.current = null;
    card?.querySelector("button")?.focus({ preventScroll: true });
    // 카드가 화면보다 길면 nearest는 아래쪽을 맞춰 제목을 가린다. 늘 제목부터 보이게 한다.
    card?.scrollIntoView({ block: "start" });
  });

  // 누른 고르기 버튼이 선택됨 표시로 바뀌므로 그 표시로 초점을 옮긴다.
  useEffect(() => {
    if (!chosen.current) return;
    document.getElementById(`${chosen.current}-chosen`)?.focus({ preventScroll: true });
    chosen.current = null;
  });

  // 저장 버튼이 사라지고 그 자리에 생기는 링크로 초점을 옮긴다.
  useEffect(() => {
    if (!justSaved.current) return;
    justSaved.current = false;
    document.getElementById("go-my")?.focus({ preventScroll: true });
  });

  function write(change: Partial<SavedCourse>, message = "") {
    const persisted = update(id, { regionName, courseName, steps: leaves, labels, picks, savedPicks, saved, savedAt: entry?.savedAt, date, compare: basket, seen: entry?.seen, standout: entry?.standout, progress: entry?.progress, addresses: entry?.addresses, ...change });
    setNotice(persisted ? message : NOT_KEPT);
  }

  const seenNow = () => Object.fromEntries(steps.map((s) => [s.leaf, { week: s.week, slugs: s.businesses.map((b) => b.slug) }]));

  // 홈에서 날짜만 저장하고 오면 후보 기록이 없다. 다음 측정과 견줄 수 있게 지금 후보를 적어 둔다.
  useEffect(() => {
    if (saved && entry && !entry.seen) update(id, { ...entry, seen: seenNow(), standout });
  });

  function save() {
    write({ saved: true, savedPicks: picks, savedAt: Date.now(), seen: seenNow(), standout }, count > 0 ? `고른 업체 ${count}곳을 저장했어요.` : "날짜와 할 일을 저장했어요. 업체는 나중에 골라도 돼요.");
  }

  /** 마지막으로 저장한 상태로 되돌린다. 저장한 적이 없으면 모두 지운다. */
  function discard() {
    if (saved) write({ picks: savedPicks });
    else if (date) write({ picks: {}, compare: {} });
    else remove(id);
  }

  function toggle(leaf: string) {
    setShowAll(false);
    setOpened(open === leaf ? null : leaf);
  }

  function putInBasket(leaf: string, slug: string) {
    // 이번 후보에 없는 업체가 자리를 차지하지 않게 뺀다.
    const shown = steps.find((s) => s.leaf === leaf)?.businesses ?? [];
    const now = (basket[leaf] ?? []).filter((s) => shown.some((b) => b.slug === s));
    write({ compare: { ...basket, [leaf]: now.includes(slug) ? now.filter((s) => s !== slug) : [...now, slug].slice(0, MAX_COMPARE) } });
  }

  /** 비교 창을 닫으면 그 단계의 카드를 보여 준다. 창에서 업체를 골랐으면 고르기가 정한 다음 단계로 간다. */
  function closeCompare(leaf: string) {
    setComparing(null);
    moveTo.current ??= leaf;
  }

  /** 고른 업체는 그대로 두고 후보를 모두 펼친다. */
  function repick(leaf: string) {
    setOpened(leaf);
    setShowAll(true);
    moveTo.current = leaf;
  }

  function unpick(leaf: string) {
    const { [leaf]: _removed, ...rest } = picks;
    setShowAll(false);
    setOpened(leaf);
    write({ picks: rest });
    moveTo.current = leaf;
  }

  /** 처음 고르면 카드를 접고 다음 안 고른 단계를 연다. 다른 곳으로 바꾸면 그대로 펼쳐 둔다. stay: 맨 위의 지금 할 일에서 고르면 화면을 옮기지 않는다. */
  function pick(step: Step, b: Business, stay = false) {
    const { [step.leaf]: before, ...rest } = picks;
    if (before?.slug === b.slug) return;
    const next: Picks = { ...rest, [step.leaf]: { slug: b.slug, name: b.name, label: step.label } };
    write({ picks: next });
    track("place_pick", id, { step: step.leaf });
    const finished = !before && leaves.every((leaf) => next[leaf]);
    buzz(finished ? [20, 60, 40] : 12);
    if (finished) setParty(true);
    if (before) {
      setShowAll(false);
      setOpened(step.leaf);
      chosen.current = step.leaf;
      return;
    }
    const at = leaves.indexOf(step.leaf);
    const target = [...leaves.slice(at + 1), ...leaves.slice(0, at)].find((leaf) => !next[leaf]) ?? null;
    setShowAll(false);
    setOpened(target);
    if (!stay) moveTo.current = target ?? "reward";
  }

  async function share() {
    track("share_click", id, { kind: "link" });
    setNotice(await sendCourse({ title, url: window.location.origin + window.location.pathname }));
  }

  /** 함께 준비하기 링크의 상태를 그대로 되살린다. 업체 이름은 지금 후보에 있으면 측정 데이터의 이름을 쓴다. */
  function restore(shared: Shared) {
    const next: Picks = {};
    const compare: Record<string, string[]> = {};
    for (const s of steps) {
      const got = shared.picks[s.leaf];
      if (got) next[s.leaf] = { slug: got.slug, name: s.businesses.find((b) => b.slug === got.slug)?.name ?? got.name, label: s.label };
      if (shared.compare[s.leaf]?.length) compare[s.leaf] = shared.compare[s.leaf];
    }
    const n = Object.keys(next).length;
    const lost = Object.keys(shared.picks).length - n;
    setShowAll(false);
    // 비교에 담은 업체가 있으면 그 단계를 열어 바로 보이게 한다.
    setOpened(leaves.find((leaf) => compare[leaf]));
    write(
      { picks: next, savedPicks: next, compare, date: shared.date, saved: n > 0 || !!shared.date, savedAt: Date.now(), seen: seenNow(), standout },
      (n > 0 ? `공유받은 코스를 저장했어요. 고른 업체는 ${n}곳이에요.` : "공유받은 코스를 열었어요.") + (lost > 0 ? ` 지금 코스에 없는 ${lost}단계는 빠졌어요.` : ""),
    );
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
            {steps.length}단계 중 {count}단계 골랐어요
          </p>
          <progress max={steps.length} value={count} aria-label="업체를 고른 단계" />
        </div>
      </header>

      <Page>
      <main className="course">
        <div className="side">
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
            <SharedPhoto name={`photo-${courseSlug}`}>
              <EventPhoto course={courseSlug} square />
            </SharedPhoto>
          </div>
        </section>

        {now && (
          <NowCard
            key={now.leaf}
            regionName={regionName}
            courseSlug={courseSlug}
            step={now}
            picked={picks[now.leaf]}
            state={stateOf(now.leaf)}
            date={date}
            ready={ready}
            onPick={(b) => pick(now, b, true)}
            onRecord={(state, message) => write({ progress: { ...entry?.progress, [now.leaf]: { slug: picks[now.leaf].slug, note: progressOf(entry?.progress, now.leaf, picks[now.leaf].slug)?.note, state, at: today() } } }, message)}
            onOthers={() => repick(now.leaf)}
          />
        )}

        {top}

        {changes && (
          <section className="changes" aria-label="새로 들어온 업체">
            <h2>저장한 뒤 새로 들어온 업체</h2>
            {changes.added.length > 0 ? (
              <ul>
                {changes.added.map((a) => (
                  <li key={`${a.leaf}/${a.slug}`}>
                    <small>{a.label}</small> <strong>{a.name}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              changes.compared > 0 && <p>새로 들어온 업체가 없어요.</p>
            )}
            <p className="hint">
              {changes.compared > 0
                ? `${steps.length}단계 중 ${changes.compared}단계를 ${monthDay(changes.since!)} 후보와 비교했어요.`
                : changes.same > 0
                  ? `저장할 때와 같은 측정이에요. ${NEW_WEEK}`
                  : "비교할 이전 측정이 없어요. 다시 저장하면 다음 측정부터 비교해요."}
            </p>
          </section>
        )}

        <Schedule
          id={id}
          title={title}
          dateLabel={dateLabel}
          steps={steps.map((s) => ({ ...s, picked: picks[s.leaf]?.name }))}
          date={date}
          ready={ready}
          onChange={(next) => write({ date: next })}
        />
        </div>

        <div>
        <p className="basis">
          최근 4주 동안 AI가 자주 말한 업체예요. 품질이나 만족도 순위가 아니에요.
        </p>

        {count === steps.length && (
          <Reward
            id={id}
            title={title}
            regionName={regionName}
            dateLabel={dateLabel}
            date={date}
            rows={steps.map((s) => ({ leaf: s.leaf, label: s.label, slug: picks[s.leaf].slug, name: picks[s.leaf].name, week: s.businesses.some((b) => b.slug === picks[s.leaf].slug) ? s.week : undefined, due: s.due, day: date && dueDay(date, s.due) }))}
            shared={{ picks, date, compare: basket }}
            standout={standout}
            canMeasure={canMeasure}
            addresses={Object.fromEntries(leaves.flatMap((leaf) => (entry?.addresses?.[leaf] && entry.addresses[leaf].slug === picks[leaf].slug ? [[leaf, entry.addresses[leaf].address]] : [])))}
            onAddress={(leaf, address) => write({ addresses: { ...entry?.addresses, [leaf]: { slug: picks[leaf].slug, address } } })}
          />
        )}

        <ol className="steps">
          {steps.map((step, i) => {
            const picked = picks[step.leaf];
            const gone = picked && !step.businesses.some((b) => b.slug === picked.slug);
            const isOpen = open === step.leaf;
            const onlyPicked = picked && !gone && !showAll;
            // 답이 갈려 언급이 적은 단계에서는 "최다"라고 부르지 않는다.
            const most = Math.max(...step.businesses.map((b) => b.mentions), step.asked / 2);
            return (
              <li key={step.leaf} id={step.leaf} className="step" data-picked={picked ? true : undefined}>
                <h2>
                  <button type="button" aria-expanded={isOpen} aria-controls={`${step.leaf}-body`} onClick={() => toggle(step.leaf)}>
                    <span>
                      <b>{i + 1}</b> {step.label}
                    </span>
                    {picked && <span className="badge">{stateLabel(findStep(courseSlug, step.leaf), progressOf(entry?.progress, step.leaf, picked.slug)?.state) ?? "골랐어요"}</span>}
                    <span className="due">
                      {dueLabel(step.due)}
                      {date && `, ${dueText(date, step.due)}`}
                    </span>
                  </button>
                </h2>
                {picked && (
                  <p className="picked">
                    <span>
                      <strong>{picked.name}</strong>
                      <GenRankLink slug={picked.slug} name={picked.name} small />
                    </span>
                    {!(isOpen && showAll) && (
                      <button type="button" className="chip" aria-label={`${step.label} 다시 고르기`} onClick={() => repick(step.leaf)}>
                        다시 고르기
                      </button>
                    )}
                  </p>
                )}
                <div id={`${step.leaf}-body`} className="step-body" hidden={!isOpen}>
                  <StepArt leaf={step.leaf} />
                  <p className="task">{step.task}</p>
                  <Guides course={courseSlug} leaf={step.leaf} label={step.label} />
                  {step.businesses.length === 0 && <p className="hint">이번에는 언급된 업체가 없어요. 다른 단계를 먼저 골라 보세요.</p>}
                  {step.businesses.length > 0 && <GroupHead leaf={step.leaf} region={regionSlug} week={step.week} />}
                  <ul className="candidates" aria-label={`${step.label} 후보`}>
                    {step.businesses.map((b) => (
                      <li key={b.slug} hidden={onlyPicked && b.slug !== picked.slug} data-picked={picked?.slug === b.slug || undefined}>
                        <span className="who">
                          <strong>{b.name}</strong>
                          {b.mentions === most && <span className="most">AI 최다 언급</span>}
                          {isNew(step.leaf, b.slug) && <span className="most new">새로 들어옴</span>}
                        </span>
                        {picked?.slug === b.slug ? (
                          <span className="chosen" id={`${step.leaf}-chosen`} tabIndex={-1}>
                            <CheckIcon /> 선택됨
                          </span>
                        ) : (
                          <button type="button" disabled={!ready} aria-label={`${b.name} 고르기`} onClick={() => pick(step, b)}>
                            고르기
                          </button>
                        )}
                        <small className="proof">{evidence(b)}</small>
                        {purposeOf(courseSlug, step.leaf) && <CheckNote slug={b.slug} name={b.name} leaf={step.leaf} purpose={purposeOf(courseSlug, step.leaf)!} />}
                        <span className="extras">
                          <GenRankLink slug={b.slug} name={b.name} />
                          <Link className="chip" href={placePath(b.slug, step.leaf)} prefetch={false} data-keep aria-label={`${b.name} 업체 정보`}>
                            업체 정보
                            <Pending />
                          </Link>
                        </span>
                        <span className="tools">
                          <button type="button" className="chip" disabled={!ready} aria-pressed={basket[step.leaf]?.includes(b.slug) ?? false} aria-label={`${b.name} 비교 담기`} onClick={() => putInBasket(step.leaf, b.slug)}>
                            {basket[step.leaf]?.includes(b.slug) ? "비교에 담음" : "비교 담기"}
                          </button>
                          <MapLinks regionName={regionName} name={b.name} />
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="from">AI에게 “{step.question}”라고 물었어요.</p>
                  <Compare
                    regionSlug={regionSlug}
                    courseSlug={courseSlug}
                    step={step}
                    businesses={step.businesses.filter((b) => basket[step.leaf]?.includes(b.slug))}
                    pickedSlug={picked?.slug}
                    onPick={(b) => pick(step, b)}
                    onRemove={(slug) => putInBasket(step.leaf, slug)}
                  />
                  {comparing === step.leaf && (
                    <Compare regionSlug={regionSlug} courseSlug={courseSlug} step={step} businesses={step.businesses} pickedSlug={picked?.slug} onPick={(b) => pick(step, b)} onClose={() => closeCompare(step.leaf)} />
                  )}
                  {gone && <p className="hint">전에 고른 {picked.name}, 이번 주 후보에는 없어요.</p>}
                  {picked && (
                    <div className="after">
                      <button type="button" className="quiet" aria-label={`${picked.name} 선택 취소`} onClick={() => unpick(step.leaf)}>
                        선택 취소
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {children}
        </div>
      </main>
      </Page>

      <div role="status">{party && <Celebrate steps={steps.length} />}</div>

      <div className="savebar" hidden={count === 0 && !date && !notice}>
        <p role="status">{notice || (unkept && (count > 0 || date) ? NOT_KEPT : "")}</p>
        {(count > 0 || date) && upToDate ? (
          <div className="pair">
            <Link id="go-my" className="primary" href="/my">
              내 코스 보기
            </Link>
            <TogetherButton
              id={id}
              title={title}
              className="primary second"
              text={courseText(title, leaves.flatMap((leaf) => (picks[leaf] ? [picks[leaf]] : [])))}
              shared={{ picks, date, compare: basket }}
              onNotice={setNotice}
            />
          </div>
        ) : (
          <button
            type="button"
            className="primary"
            disabled={!ready || (count === 0 && !date)}
            onClick={() => {
              justSaved.current = true;
              save();
            }}
          >
            {count > 0 ? `고른 업체 ${count}곳 저장하기` : "날짜와 할 일 저장하기"}
          </button>
        )}
      </div>
      <TabBar />
      <Received ready={ready} mine={{ picks, date, compare: basket }} saved={saved} onApply={restore} onNotice={setNotice} />
      <LeaveGuard dirty={dirty} count={count} onSave={save} onDiscard={discard} />
    </>
  );
}

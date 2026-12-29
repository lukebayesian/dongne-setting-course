import Link from "next/link";
import type { ReactNode } from "react";
import type { Course } from "@/lib/data";
import { dueLabel } from "@/lib/schedule";
import { EventPhoto } from "./EventPhoto";
import { BackIcon } from "./Icons";
import { TabBar } from "./TabBar";

/** 화면 낭독기에도 읽히는 불러오는 중 안내 */
export function LoadingNote({ children }: { children: ReactNode }) {
  return (
    <p className="loading" role="status">
      <i aria-hidden="true" />
      {children}
    </p>
  );
}

/** 글이 들어올 자리. 화면이 밀리지 않게 줄 수만큼 자리를 잡아 둔다. */
export function Bones({ lines = 3 }: { lines?: number }) {
  return (
    <span className="bones" aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

/** 이번 측정을 기다리는 동안의 코스 화면. 단계 이름은 저장본에 있어 먼저 보여 준다. */
export function CourseLoading({ regionName, course }: { regionName: string; course: Course }) {
  return (
    <>
      <header className="topbar">
        <Link href="/" aria-label="홈으로">
          <BackIcon />
        </Link>
        <span>
          {regionName} · {course.name} 코스
        </span>
      </header>
      <main className="course" aria-busy="true">
        <div className="side">
          <section className="summary">
            <div>
              <h1>
                {regionName} {course.name} 세팅 코스
              </h1>
              <p>
                {course.intro}, {course.steps.length}단계
              </p>
            </div>
            <div className="photo">
              <EventPhoto course={course.slug} square />
            </div>
          </section>
          <LoadingNote>GenRank.com에서 이번 측정을 불러오는 중입니다. 몇 초 걸릴 수 있습니다.</LoadingNote>
        </div>
        <ol className="steps">
          {course.steps.map((s, i) => (
            <li key={s.leaf} className="step step-loading">
              <h2>
                <b>{String(i + 1).padStart(2, "0")}</b> {s.label}
              </h2>
              <span className="due">{dueLabel(s.due)}</span>
              <Bones lines={i === 0 ? 5 : 1} />
            </li>
          ))}
        </ol>
      </main>
      <TabBar />
    </>
  );
}

export function PlaceLoading({ name, regionName }: { name: string; regionName: string }) {
  return (
    <>
      <header className="topbar">
        <Link href="/" aria-label="홈으로">
          <BackIcon />
        </Link>
        <span>{regionName}</span>
      </header>
      <main className="place-page" aria-busy="true">
        <h1>{name}</h1>
        <LoadingNote>GenRank.com에서 이번 측정을 불러오는 중입니다.</LoadingNote>
        <div className="record">
          <Bones lines={5} />
        </div>
      </main>
      <TabBar />
    </>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import type { Course, Place, PlaceRecord, RegionCourses } from "@/lib/data";
import { evidence } from "@/lib/genrank";
import { dueLabel } from "@/lib/schedule";
import { EventPhoto } from "./EventPhoto";
import { GenRankLink, GroupHead } from "./GenRankLink";
import { BackIcon } from "./Icons";
import { Record } from "./Record";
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

/** 이번 측정을 기다리는 동안의 코스 화면. 저장본의 업체와 기준일, 출처를 먼저 보여 준다. 곧 바뀔 화면이라 고르기는 넣지 않는다. */
export function CourseLoading({ region, course }: { region: RegionCourses["region"]; course: Course }) {
  return (
    <>
      <header className="topbar">
        <Link href="/" aria-label="홈으로">
          <BackIcon />
        </Link>
        <span>
          {region.label} · {course.name} 코스
        </span>
      </header>
      <main className="course" aria-busy="true">
        <div className="side">
          <section className="summary">
            <div>
              <h1>
                {region.label} {course.name} 세팅 코스
              </h1>
              <p>
                {course.intro}, {course.steps.length}단계
              </p>
            </div>
            <div className="photo">
              <EventPhoto course={course.slug} square />
            </div>
          </section>
          <LoadingNote>저장된 결과를 먼저 보여 드려요. GenRank.com에서 새 측정을 불러오는 중입니다.</LoadingNote>
        </div>
        <ol className="steps">
          {course.steps.map((s, i) => (
            <li key={s.leaf} className="step step-loading">
              <h2>
                <b>{String(i + 1).padStart(2, "0")}</b> {s.label}
              </h2>
              <span className="due">{dueLabel(s.due)}</span>
              <GroupHead leaf={s.leaf} region={region.slug} week={s.data.week} />
              {i === 0 ? (
                <ul className="candidates" aria-label={`${s.label} 후보`}>
                  {s.data.businesses.map((b) => (
                    <li key={b.slug}>
                      <strong>{b.name}</strong>
                      <small className="proof">{evidence(b)}</small>
                      <span className="extras">
                        <GenRankLink slug={b.slug} name={b.name} />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{s.data.businesses.map((b) => b.name).join(", ")}</p>
              )}
            </li>
          ))}
        </ol>
      </main>
      <TabBar />
    </>
  );
}

export function PlaceLoading({ place, records }: { place: Place; records: PlaceRecord[] }) {
  return (
    <>
      <header className="topbar">
        <Link href="/" aria-label="홈으로">
          <BackIcon />
        </Link>
        <span>{place.region.label}</span>
      </header>
      <main className="place-page" aria-busy="true">
        <h1>{place.name}</h1>
        <GenRankLink slug={place.slug} name={place.name} />
        <LoadingNote>저장된 결과를 먼저 보여 드려요. 새 측정을 불러오는 중입니다.</LoadingNote>
        {records.map((r) => (
          <Record key={r.leaf} leaf={r.leaf} label={place.spots.find((s) => s.leaf === r.leaf)!.label} region={place.region.slug} data={r.data} business={r.business} />
        ))}
      </main>
      <TabBar />
    </>
  );
}

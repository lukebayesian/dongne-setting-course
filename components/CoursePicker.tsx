"use client";
import Link from "next/link";
import { Suspense, use, useState, type ReactNode } from "react";
import { EventPhoto } from "./EventPhoto";
import { onlyText, Planner } from "./Planner";
import { PinIcon } from "./Icons";
import { Shared } from "./Page";
import { Pending } from "./Pending";
import { COURSES } from "@/lib/courses";
import { josa } from "@/lib/facts";
import { nearest } from "@/lib/nearest";
import { groupBySido, searchRegions, sidoOf } from "@/lib/regions";
import { Preview, PreviewLink, type PreviewCourse } from "./Preview";
import { TopStudio } from "./TopStudio";
import type { TallyRow } from "@/lib/tally";

export type PickerRegion = {
  slug: string;
  name: string;
  fullName: string;
  label: string;
  courses: PreviewCourse[];
};

/** example: 처음 고른 동네의 예시. 이번 측정을 기다릴 수 있어 서버에서 만들어 넘긴다. */
type Props = { regions: PickerRegion[]; initialRegion: string; exampleCourse: string; example: ReactNode; /** 전국 집계와 두 동네의 사례 */ fact: ReactNode; /** 첫 화면에 보이는 측정 주 */ week: Promise<string>; /** 시·구별 1위 사진관 */ studios: TallyRow[]; /** 그중 웨딩 촬영이 확인된 곳의 수 */ confirmed: number };

/** 다른 동네의 예시는 저장본이다. 첫 화면의 다른 숫자와 기준일이 같을 때만 업체를 보여 준다. */
function OtherPreview({ region, course, week }: { region: PickerRegion; course: PreviewCourse; week: Promise<string> }) {
  const shown = use(week);
  return course.week === shown ? <Preview region={region} course={course} /> : <PreviewLink region={region} course={course} week={shown} />;
}

export function CoursePicker({ regions, initialRegion, exampleCourse, example, fact, week, studios, confirmed }: Props) {
  const [regionSlug, setRegionSlug] = useState(initialRegion);
  const [choosing, setChoosing] = useState(false);
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [found, setFound] = useState("");

  const region = regions.find((r) => r.slug === regionSlug) ?? regions[0];
  const groups = groupBySido(regions);
  const [sido, setSido] = useState(sidoOf(region));
  const course = region.courses.find((c) => c.slug === exampleCourse) ?? region.courses[0];
  const searching = query.trim() !== "";
  const shown = searching ? searchRegions(regions, query) : (groups.find((g) => g.sido === sido)?.regions ?? []);

  function choose(r: PickerRegion) {
    setRegionSlug(r.slug);
    setSido(sidoOf(r));
    setQuery("");
    setChoosing(false);
    setFound("");
  }

  /** 버튼을 눌렀을 때만 위치를 묻는다. 좌표는 이 함수 안에서만 쓰고 보내거나 남기지 않는다. */
  function locate() {
    if (!navigator.geolocation) return setFound("이 브라우저에서는 위치를 못 써요. 이름으로 찾아 주세요.");
    setLocating(true);
    setFound("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const near = nearest(regions.map((r) => r.slug), [coords.latitude, coords.longitude]);
        const hit = near && regions.find((r) => r.slug === near.slug);
        if (!hit) return setFound("가까운 동네를 못 찾았어요. 이름으로 찾아 주세요.");
        choose(hit);
        setFound(`가장 가까운 동네는 ${josa(hit.label, "이에요", "예요")}.${near.km > 30 ? ` 약 ${Math.round(near.km)}km 떨어져 있어요.` : ""} 위치는 저장하지 않았어요.`);
      },
      (error) => {
        setLocating(false);
        setFound(error.code === error.PERMISSION_DENIED ? "위치를 허용하지 않아 못 찾았어요. 이름으로 찾아 주세요." : "지금은 위치를 못 읽었어요. 이름으로 찾아 주세요.");
      },
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }

  return (
    <div className="picker">
      <h1>“사진관 추천해 줘” 1위, 웨딩 촬영도 될까요?</h1>
      {studios.length > 0 && (
        <p className="score">
          시·구 {studios.length}곳 중 확인된 곳은 <b>{confirmed}곳</b> · <a href="#studio">우리 동네</a>
        </p>
      )}
      <div>
      <section id="start" aria-label="동네 고르기">
        <div className="place">
          <PinIcon />
          <strong>{region.fullName}</strong>
          <button type="button" aria-expanded={choosing} aria-controls="region-list" onClick={() => setChoosing(!choosing)}>
            지역 변경
          </button>
        </div>
        <div className="finder">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing && searching && shown.length > 0) choose(shown[0]);
              }}
              placeholder="동네 이름 검색"
              aria-label="동네 이름 검색"
              autoComplete="off"
              enterKeyHint="search"
            />
          <button type="button" className="chip" disabled={locating} onClick={locate}>
            <PinIcon />
            {locating ? "찾는 중" : "내 위치로 찾기"}
          </button>
        </div>
        {found && <p className="found" role="status">{found}</p>}
        <div id="region-list" hidden={!choosing && !searching} className="regions">
          {regions.length > 1 && !searching && (
            <div className="sido" role="group" aria-label="시도">
              {groups.map((g) => (
                <button key={g.sido} type="button" aria-pressed={g.sido === sido} onClick={() => setSido(g.sido)}>
                  {g.sido}
                </button>
              ))}
            </div>
          )}
          {regions.length > 1 &&
            shown.map((r) => (
              <button key={r.slug} type="button" aria-pressed={r === region} onClick={() => choose(r)}>
                {r.name === r.fullName ? `${r.label} 전체` : searching ? r.label : r.name}
              </button>
            ))}
          <p role="status">{searching && shown.length === 0 && `"${query.trim()}"는 아직 없어요. 다른 이름으로 찾아 보세요.`}</p>
        </div>
      </section>

      <Planner region={region} />
      </div>

      <div>
      <div id="studio" aria-live="polite">
        <TopStudio label={region.label} row={studios.find((r) => r.slug === region.slug)} />
      </div>
      <section className="block">
        <h2>날짜는 아직 몰라요</h2>
        <p className="hint">누르면 {region.label} 코스가 바로 열려요.{region.courses.length < COURSES.length && ` ${onlyText(region)}.`}</p>
        <div className="events">
          {region.courses.map((c) => (
            <Link key={c.slug} className="event" href={`/${region.slug}/${c.slug}`} prefetch={false} aria-label={`${region.label} ${c.name} 코스`}>
              <Shared name={`photo-${c.slug}`}>
                <EventPhoto course={c.slug} />
              </Shared>
              <span>
                {c.name}
                <Pending />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="fact">{fact}</div>

      <section className="block" aria-live="polite">
        {region.slug === initialRegion ? example : <Suspense fallback={null}><OtherPreview region={region} course={course} week={week} /></Suspense>}
      </section>
      </div>
    </div>
  );
}

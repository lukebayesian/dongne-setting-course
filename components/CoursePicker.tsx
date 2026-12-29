"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { EventPhoto } from "./EventPhoto";
import { PinIcon } from "./Icons";
import { Pending } from "./Pending";
import { groupBySido, matchesRegion, sidoOf } from "@/lib/regions";
import { Preview, type PreviewCourse } from "./Preview";

export type PickerRegion = {
  slug: string;
  name: string;
  fullName: string;
  label: string;
  courses: PreviewCourse[];
};

/** example: 처음 고른 동네의 예시. 이번 측정을 기다릴 수 있어 서버에서 만들어 넘긴다. */
type Props = { regions: PickerRegion[]; initialRegion: string; exampleCourse: string; example: ReactNode };

export function CoursePicker({ regions, initialRegion, exampleCourse, example }: Props) {
  const [regionSlug, setRegionSlug] = useState(initialRegion);
  const [choosing, setChoosing] = useState(false);
  const [query, setQuery] = useState("");

  const region = regions.find((r) => r.slug === regionSlug) ?? regions[0];
  const groups = groupBySido(regions);
  const [sido, setSido] = useState(sidoOf(region));
  const course = region.courses.find((c) => c.slug === exampleCourse) ?? region.courses[0];
  const searching = query.trim() !== "";
  const shown = searching ? regions.filter((r) => matchesRegion(r, query)) : (groups.find((g) => g.sido === sido)?.regions ?? []);

  function choose(r: PickerRegion) {
    setRegionSlug(r.slug);
    setSido(sidoOf(r));
    setQuery("");
    setChoosing(false);
  }

  return (
    <div className="picker">
      <section className="block">
        <h2>동네 선택</h2>
        <p className="hint">어느 동네를 세팅할까요?</p>
        <div className="place">
          <PinIcon />
          <strong>{region.fullName}</strong>
          <button type="button" aria-expanded={choosing} aria-controls="region-list" onClick={() => setChoosing(!choosing)}>
            지역 변경
          </button>
        </div>
        <div id="region-list" hidden={!choosing} className="regions">
          {regions.length === 1 && <p>지금은 {region.label}만 볼 수 있어요. 다른 동네는 데이터를 모으는 대로 열립니다.</p>}
          {regions.length > 1 && (
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing && searching && shown.length === 1) choose(shown[0]);
              }}
              placeholder="지역 이름 검색 (예: 수원, 강남)"
              aria-label="지역 이름 검색"
              autoComplete="off"
              enterKeyHint="search"
            />
          )}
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
          <p role="status">{searching && shown.length === 0 && `"${query.trim()}"에 맞는 지역이 없습니다. 아직 코스가 없는 지역일 수 있습니다.`}</p>
        </div>
      </section>

      <section className="block">
        <h2>인생 이벤트 선택</h2>
        <p className="hint">앞둔 변화를 누르면 {region.label} 코스로 바로 이동합니다. 업체를 고른 뒤에는 문의, 예약, 마감까지 챙겨 드립니다.</p>
        <div className="events">
          {region.courses.map((c) => (
            <Link key={c.slug} className="event" href={`/${region.slug}/${c.slug}`} prefetch={false} aria-label={`${region.label} ${c.name} 코스`}>
              <EventPhoto course={c.slug} />
              <span>
                {c.name}
                <Pending />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="block" aria-live="polite">
        {region.slug === initialRegion ? example : <Preview region={region} course={course} />}
      </section>
    </div>
  );
}

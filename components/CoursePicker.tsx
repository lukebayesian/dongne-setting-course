"use client";
import Link from "next/link";
import { useState } from "react";
import { EventPhoto } from "./EventPhoto";
import { PinIcon } from "./Icons";
import { Pending } from "./Pending";
import { groupBySido, matchesRegion, sidoOf } from "@/lib/regions";
import { dot } from "@/lib/genrank";
import { SourceNote } from "./SourceNote";

export type PickerRegion = {
  slug: string;
  name: string;
  fullName: string;
  label: string;
  courses: {
    slug: string;
    name: string;
    intro: string;
    stepCount: number;
    preview: { label: string; question: string; url: string; candidates: { name: string; url: string; evidence: string }[] }[];
    week: string;
    fromWeek: string;
    toWeek: string;
  }[];
};

type Props = { regions: PickerRegion[]; initialRegion: string; exampleCourse: string };

export function CoursePicker({ regions, initialRegion, exampleCourse }: Props) {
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
        <p className="hint">앞둔 변화를 누르면 {region.label} 코스로 바로 이동합니다.</p>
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
        <h2>
          예시: {region.label} {course.name} 코스
        </h2>
        <p className="hint">
          전체 {course.stepCount}단계 중 첫 단계입니다. AI에게{" "}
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
                <ul>
                  {step.candidates.map((b) => (
                    <li key={b.name}>
                      <strong>{b.name}</strong>
                      <small>{b.evidence}</small>
                      <small className="cite">
                        측정 주 {dot(course.week)}{" "}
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
      </section>
    </div>
  );
}

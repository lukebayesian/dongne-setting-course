"use client";
import Link from "next/link";
import { useState } from "react";
import { EventDrawing, PinIcon } from "./Icons";
import { groupBySido, sidoOf } from "@/lib/regions";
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
    preview: { label: string; candidates: { name: string; evidence: string }[] }[];
    week: string;
    fromWeek: string;
    toWeek: string;
  }[];
};

type Props = { regions: PickerRegion[]; initialRegion: string; initialCourse: string };

export function CoursePicker({ regions, initialRegion, initialCourse }: Props) {
  const [regionSlug, setRegionSlug] = useState(initialRegion);
  const [courseSlug, setCourseSlug] = useState(initialCourse);
  const [choosing, setChoosing] = useState(false);

  const region = regions.find((r) => r.slug === regionSlug) ?? regions[0];
  const groups = groupBySido(regions);
  const [sido, setSido] = useState(sidoOf(region));
  const course = region.courses.find((c) => c.slug === courseSlug) ?? region.courses[0];

  return (
    <>
      <fieldset className="block">
        <legend>
          <h2>인생 이벤트 선택</h2>
        </legend>
        <p className="hint">지금 어떤 변화를 앞두고 있나요?</p>
        <div className="events">
          {region.courses.map((c) => (
            <label key={c.slug} className="event">
              <input type="radio" name="event" checked={c === course} onChange={() => setCourseSlug(c.slug)} />
              <span>{c.name}</span>
              <EventDrawing course={c.slug} />
            </label>
          ))}
        </div>
      </fieldset>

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
            <div className="sido" role="group" aria-label="시도">
              {groups.map((g) => (
                <button key={g.sido} type="button" aria-pressed={g.sido === sido} onClick={() => setSido(g.sido)}>
                  {g.sido}
                </button>
              ))}
            </div>
          )}
          {regions.length > 1 &&
            groups.find((g) => g.sido === sido)?.regions.map((r) => (
              <button
                key={r.slug}
                type="button"
                aria-pressed={r === region}
                onClick={() => {
                  setRegionSlug(r.slug);
                  setChoosing(false);
                }}
              >
                {r.name === r.fullName ? `${r.label} 전체` : r.name}
              </button>
            ))}
        </div>
      </section>

      <section className="block" aria-live="polite">
        <h2>
          {region.label} · {course.name} 코스 미리보기
        </h2>
        <p className="hint">
          {course.intro}, {course.stepCount}단계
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
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <Link className="primary" href={`/${region.slug}/${course.slug}`}>
            전체 코스 확인하기
          </Link>
        </div>
        <SourceNote region={region.slug} week={course.week} fromWeek={course.fromWeek} toWeek={course.toWeek} />
      </section>
    </>
  );
}

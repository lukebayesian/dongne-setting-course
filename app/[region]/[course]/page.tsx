import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Between } from "@/components/Between";
import { EventPhoto } from "@/components/EventPhoto";
import { Shared } from "@/components/Page";
import { CourseChecklist } from "@/components/CourseChecklist";
import { Facts } from "@/components/Facts";
import { CourseLoading } from "@/components/Loading";
import { Pending } from "@/components/Pending";
import { SourceNote } from "@/components/SourceNote";
import { StatusNote } from "@/components/StatusNote";
import { findCourse, getCourse, getFacts, getPlaces, getRegions, getStandout, peekStandout, quickly } from "@/lib/data";
import { hasMapKey } from "@/lib/naver";
import { groupBySido } from "@/lib/regions";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { courseJsonLd } from "@/lib/structured";

type Props = { params: Promise<{ region: string; course: string }> };

// 제목과 설명은 매주 바뀌지 않으므로 저장본으로 바로 만든다. 그림 주소의 측정 주만 캐시에서 읽는다.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const found = findCourse(p.region, p.course);
  if (!found) return {};
  const { region, course } = found;
  const title = `${region.label} ${course.name} 코스 ${course.steps.length}단계`;
  const description = `${region.fullName}에서 ${course.name} 준비하기. ${course.steps.map((s) => s.label).join(", ")} 순서로, 최근 4주 AI 답변에 자주 언급된 업체를 확인하세요.`;
  const url = `/${region.slug}/${course.slug}`;
  // 측정 주가 바뀌면 주소도 바뀌어, 메신저가 예전 그림을 계속 쓰지 않는다.
  const week = (await quickly(peekStandout(region.slug, course.steps)))?.week ?? course.steps[0].data.week;
  const image = { url: `/og/course/${region.slug}/${course.slug}?week=${week}`, width: 1200, height: 630, alt: `${region.label} ${course.name} 코스` };
  return {
    title,
    description,
    alternates: { canonical: url },
    // 레이아웃의 openGraph를 통째로 덮어쓰므로 공통 값도 다시 넣는다.
    openGraph: { title, description, url, siteName: SITE_NAME, locale: "ko_KR", type: "website", images: [image] },
  };
}

export default async function CoursePage({ params }: Props) {
  const p = await params;
  const known = findCourse(p.region, p.course);
  if (!known) notFound();
  // 빌드할 때가 아니라 요청이 올 때 만든다. API 응답은 질문마다 측정 주 단위로 캐시한다.
  await connection();
  const reading = getCourse(p.region, p.course);
  if (await quickly(reading)) return <CourseView reading={reading} />;
  return (
    <Suspense fallback={<CourseLoading regionName={known.region.label} course={known.course} />}>
      <CourseView reading={reading} />
    </Suspense>
  );
}

async function CourseView({ reading }: { reading: ReturnType<typeof getCourse> }) {
  const found = await reading;
  if (!found) return null;
  const { region, course, others, status } = found;
  const { week, fromWeek, toWeek } = (course.steps.find((s) => s.live) ?? course.steps[0]).data;
  const stored = course.steps.filter((s) => !s.live);

  const jsonLd = courseJsonLd({ siteName: SITE_NAME, siteUrl: SITE_URL, region, course, isKnown: (slug) => getPlaces().has(slug) });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <CourseChecklist
        regionSlug={region.slug}
        regionName={region.label}
        courseSlug={course.slug}
        courseName={course.name}
        intro={course.intro}
        dateLabel={course.dateLabel}
        canMeasure={hasMapKey()}
        standout={getStandout(region.slug, course.steps) ?? undefined}
        top={
          <>
            <StatusNote status={status} week={(stored[0] ?? course.steps[0]).data.week} stored={stored.map((s) => s.label)} />
            <Facts facts={getFacts(region.slug, course.steps)} region={region.slug} />
            <Between
              course={course.slug}
              region={region.slug}
              groups={groupBySido(getRegions().map((r) => r.region)).map((g) => ({ sido: g.sido, regions: g.regions.map((r) => ({ slug: r.slug, label: r.label })) }))}
            />
          </>
        }
        steps={course.steps.map((s) => ({
          leaf: s.leaf,
          label: s.label,
          task: s.task,
          due: s.due,
          week: s.data.week,
          asked: s.data.asked,
          panel: s.data.panel,
          previous: s.previous,
          storedWeek: status === "partial" && !s.live ? s.data.week : null,
          question: s.data.question,
          businesses: s.data.businesses,
        }))}
      >
        <SourceNote region={region.slug} week={week} fromWeek={fromWeek} toWeek={toWeek} />
        {others.length > 0 && (
          <nav className="others" aria-label="같은 동네의 다른 코스">
            <h2>{region.label}의 다른 코스</h2>
            <ul className="events">
              {others.map((c) => (
                <li key={c.slug}>
                  <Link className="event" href={`/${region.slug}/${c.slug}`} prefetch={false} aria-label={`${region.label} ${c.name} 코스`}>
                    <Shared name={`photo-${c.slug}`}>
                      <EventPhoto course={c.slug} />
                    </Shared>
                    <span>
                      {c.name}
                      <Pending />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </CourseChecklist>
    </>
  );
}

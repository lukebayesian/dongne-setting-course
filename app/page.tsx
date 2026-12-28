import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CoursePicker, type PickerRegion } from "@/components/CoursePicker";
import { Basis } from "@/components/Facts";
import { HomeIcon } from "@/components/Icons";
import { SavedCards } from "@/components/SavedCards";
import { TabBar } from "@/components/TabBar";
import { ThemeToggle } from "@/components/Theme";
import { getCourse, getHeadline, getRegions, within, type Course } from "@/lib/data";
import { evidence, questionUrl } from "@/lib/genrank";
import { groupBySido } from "@/lib/regions";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** 첫 화면의 예시. 이 코스만 이번 측정을 API에서 읽고, 다른 동네의 예시는 저장본을 쓴다. */
const EXAMPLE = { region: "gg-suwon", course: "wedding" };
const PATIENCE = 4_000;

export default async function Home() {
  await connection();
  const [top, example] = await Promise.all([within(PATIENCE, getHeadline()), within(PATIENCE, getCourse(EXAMPLE.region, EXAMPLE.course))]);
  const all = getRegions();
  const stepsOf = (region: string, c: Course) => (region === EXAMPLE.region && c.slug === EXAMPLE.course && example ? example.course.steps : c.steps);
  const regions: PickerRegion[] = all.map(({ region, courses }) => ({
    slug: region.slug,
    name: region.name,
    fullName: region.fullName,
    label: region.label,
    courses: courses.map((c) => {
      const steps = stepsOf(region.slug, c);
      const { week, fromWeek, toWeek } = steps[0].data;
      return {
      slug: c.slug,
      name: c.name,
      intro: c.intro,
      stepCount: c.steps.length,
      preview: steps.slice(0, 1).map((s) => ({
        label: s.label,
        question: s.data.question,
        url: questionUrl(s.leaf, region.slug),
        candidates: s.data.businesses.map((b) => ({ name: b.name, evidence: evidence(b) })),
      })),
      week,
      fromWeek,
      toWeek,
      };
    }),
  }));

  return (
    <>
      <main className="home">
        <p className="logo">
          <HomeIcon />
          {SITE_NAME}
          <ThemeToggle />
        </p>
        <SavedCards available={regions.flatMap((r) => r.courses.map((c) => `${r.slug}/${c.slug}`))} />
        <h1>
          새 동네, 어디부터
          <br />
          가야 할지 모르겠다면
        </h1>
        <p className="lead">이사 전날 밤, 새 동네의 치과도 카페도 모를 때. 이사, 결혼, 출산, 반려동물 코스를 할 일 순서대로 보여 드립니다.</p>

        {top && (
          <section className="headline" aria-label="이 동네에서만 보이는 것">
            <small>이 동네에서만 보이는 것</small>
            <h2>{top.fact.title}</h2>
            <p>{top.fact.detail}</p>
            <Basis fact={top.fact} region={top.region} />
            <Link href={`/${top.region}/${top.course.slug}`} prefetch={false}>
              {top.course.title} 보기
            </Link>
          </section>
        )}

        {regions.length > 0 ? (
          <>
            <CoursePicker regions={regions} initialRegion={EXAMPLE.region} exampleCourse={EXAMPLE.course} />
            <nav className="all-courses" aria-label="전체 코스">
              <h2>전체 코스</h2>
              {groupBySido(regions).map((g) => (
                <details key={g.sido}>
                  <summary>
                    {g.sido} <small>{g.regions.length}곳</small>
                  </summary>
                  <ul>
                    {g.regions.map((r) => (
                      <li key={r.slug}>
                        <strong>{r.label}</strong>
                        {r.courses.map((c) => (
                          <Link key={c.slug} href={`/${r.slug}/${c.slug}`} prefetch={false} aria-label={`${r.label} ${c.name} 코스`}>
                            {c.name}
                          </Link>
                        ))}
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </nav>
          </>
        ) : (
          <div className="empty">
            <p>아직 보여 드릴 동네 데이터가 없습니다. 데이터를 모으는 대로 코스를 열겠습니다.</p>
          </div>
        )}
      </main>
      <TabBar current="home" />
    </>
  );
}

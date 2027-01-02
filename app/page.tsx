import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CoursePicker, type PickerRegion } from "@/components/CoursePicker";
import { Contrast } from "@/components/Contrast";
import { HomeIcon } from "@/components/Icons";
import { Nationwide } from "@/components/Nationwide";
import { Page } from "@/components/Page";
import { Preview, type PreviewCourse } from "@/components/Preview";
import { SavedCards } from "@/components/SavedCards";
import { TabBar } from "@/components/TabBar";
import { ThemeToggle } from "@/components/Theme";
import { countChecks } from "@/lib/checks";
import { getContrast, getCourse, getNationwide, getRegions, getStoredContrast, quickly, within, type Course } from "@/lib/data";
import { evidence, questionUrl } from "@/lib/genrank";
import { groupBySido } from "@/lib/regions";
import { SITE_NAME } from "@/lib/site";
import { QUESTION } from "@/lib/tally";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** 첫 화면의 예시. 이 코스만 이번 측정을 API에서 읽고, 다른 동네의 예시는 저장본을 쓴다. */
const EXAMPLE = { region: "chuncheon", course: "wedding" };
const PATIENCE = 4_000;

function previewOf(region: string, c: Course): PreviewCourse {
  const { week, fromWeek, toWeek } = c.steps[0].data;
  return {
    slug: c.slug,
    name: c.name,
    steps: c.steps.map((s) => s.leaf),
    preview: c.steps.slice(0, 1).map((s) => ({
      leaf: s.leaf,
      label: s.label,
      question: s.data.question,
      url: questionUrl(s.leaf, region),
      candidates: s.data.businesses.map((b) => ({ name: b.name, slug: b.slug, evidence: evidence(b) })),
    })),
    week,
    fromWeek,
    toWeek,
  };
}

/** 대표 사실과 예시. course가 없으면 예시도 저장본이다. */
type Shown = { top: ReturnType<typeof getStoredContrast>; course: Course | null };

/** 둘 다 같은 주의 측정으로 읽었을 때만 쓰고, 아니면 둘 다 저장본을 써서 첫 화면의 기준일을 하나로 맞춘다. */
async function readHome(): Promise<Shown> {
  const found = await within(PATIENCE, Promise.all([getContrast(), getCourse(EXAMPLE.region, EXAMPLE.course)]));
  const [top, example] = found ?? [];
  return top && example && top.data.high.week === example.course.steps[0].data.week ? { top, course: example.course } : { top: getStoredContrast(), course: null };
}

async function Example({ region, stored, reading }: { region: PickerRegion; stored: PreviewCourse; reading: Promise<Shown> }) {
  const { course } = await reading;
  return <Preview region={region} course={course ? previewOf(region.slug, course) : stored} />;
}

/** 전국 집계가 한 주의 측정이면 그 주 */
function countedWeek() {
  const counted = getNationwide();
  return counted && counted.fromWeek === counted.toWeek ? counted.toWeek : undefined;
}

async function ContrastView({ reading }: { reading: Promise<Shown> }) {
  const { top } = await reading;
  return top ? <Contrast {...top} shownWeek={countedWeek()} /> : null;
}

export default async function Home() {
  await connection();
  const reading = readHome();
  // 캐시에 있으면 바로 그리고, 아니면 저장본을 먼저 보여 준 뒤 이번 측정으로 바꾼다.
  const ready = await quickly(reading);
  const regions: PickerRegion[] = getRegions().map(({ region, courses }) => ({
    slug: region.slug,
    name: region.name,
    fullName: region.fullName,
    label: region.label,
    courses: courses.map((c) => previewOf(region.slug, c)),
  }));
  const first = regions.find((r) => r.slug === EXAMPLE.region);
  const firstCourse = first?.courses.find((c) => c.slug === EXAMPLE.course) ?? first?.courses[0];
  const storedContrast = getStoredContrast();
  const counted = getNationwide();
  const studios = counted?.rows.filter((r) => !r.wide) ?? [];
  const exampleView = first && firstCourse && <Example region={first} stored={firstCourse} reading={reading} />;
  const week = reading.then((r) => r.course?.steps[0].data.week ?? firstCourse?.week ?? "");

  return (
    <>
      <Page>
      <main className="home">
        <p className="logo">
          <HomeIcon />
          {SITE_NAME}
          <ThemeToggle />
        </p>
        <SavedCards available={regions.flatMap((r) => r.courses.map((c) => `${r.slug}/${c.slug}`))} />
        {regions.length > 0 ? (
          <>
            <CoursePicker
              regions={regions}
              initialRegion={EXAMPLE.region}
              exampleCourse={EXAMPLE.course}
              week={week}
              studios={studios}
              confirmed={countChecks(studios.map((r) => r.topSlug), QUESTION).confirmed}
              example={ready ? exampleView : first && firstCourse && <Suspense fallback={<Preview region={first} course={firstCourse} loading />}>{exampleView}</Suspense>}
              fact={
                <>
                  {counted && <Nationwide data={counted} />}
                  {ready ? <ContrastView reading={reading} /> : <Suspense fallback={storedContrast && <Contrast {...storedContrast} shownWeek={countedWeek()} loading />}><ContrastView reading={reading} /></Suspense>}
                </>
              }
            />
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
            <p>아직 보여 드릴 동네가 없어요. 데이터가 모이면 코스를 열게요.</p>
          </div>
        )}
      </main>
      </Page>
      <TabBar current="home" />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CoursePicker, type PickerRegion } from "@/components/CoursePicker";
import { Contrast, ContrastTitle } from "@/components/Contrast";
import { HomeIcon } from "@/components/Icons";
import { Bones, LoadingNote } from "@/components/Loading";
import { Page } from "@/components/Page";
import { Preview, PreviewLoading, type PreviewCourse } from "@/components/Preview";
import { SavedCards } from "@/components/SavedCards";
import { TabBar } from "@/components/TabBar";
import { ThemeToggle } from "@/components/Theme";
import { getContrast, getCourse, getRegions, getStoredContrast, quickly, within, type Course } from "@/lib/data";
import { businessUrl, evidence, questionUrl } from "@/lib/genrank";
import { groupBySido } from "@/lib/regions";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** 첫 화면의 예시. 이 코스만 이번 측정을 API에서 읽고, 다른 동네의 예시는 저장본을 쓴다. */
const EXAMPLE = { region: "gg-suwon", course: "wedding" };
const PATIENCE = 4_000;

function previewOf(region: string, c: Course): PreviewCourse {
  const { week, fromWeek, toWeek } = c.steps[0].data;
  return {
    slug: c.slug,
    name: c.name,
    stepCount: c.steps.length,
    preview: c.steps.slice(0, 1).map((s) => ({
      leaf: s.leaf,
      label: s.label,
      question: s.data.question,
      url: questionUrl(s.leaf, region),
      candidates: s.data.businesses.map((b) => ({ name: b.name, url: businessUrl(b.slug), evidence: evidence(b) })),
    })),
    week,
    fromWeek,
    toWeek,
  };
}

async function Example({ region, stored, reading }: { region: PickerRegion; stored: PreviewCourse; reading: Promise<Awaited<ReturnType<typeof getCourse>>> }) {
  const found = await reading;
  return <Preview region={region} course={found ? previewOf(region.slug, found.course) : stored} />;
}

type Reading = Promise<ReturnType<typeof getStoredContrast>>;

async function ContrastView({ reading }: { reading: Reading }) {
  const top = await reading;
  return top && <Contrast {...top} />;
}

async function Title({ reading }: { reading: Reading }) {
  const top = await reading;
  return top ? <ContrastTitle data={top.data} /> : <PlainTitle />;
}

/** 비교할 두 동네가 없거나 아직 읽는 중일 때의 제목 */
const PlainTitle = ({ loading }: { loading?: boolean }) => (
  <>
    <h1 className="surprise">
      <span>새 동네, 어디부터 </span>
      <span>가야 할지 모르겠다면</span>
    </h1>
    <p className="lead">이사, 결혼, 출산, 반려동물에 필요한 곳을 새 동네에 맞춰, 할 일 순서대로 보여 드립니다.</p>
    {loading && <LoadingNote>동네마다 답이 얼마나 다른지 불러오는 중입니다.</LoadingNote>}
  </>
);

const ContrastLoading = () => (
  <section className="headline" aria-label="같은 질문, 다른 동네">
    <LoadingNote>두 동네의 이번 측정을 불러오는 중입니다.</LoadingNote>
    <Bones lines={6} />
  </section>
);

export default async function Home() {
  await connection();
  const contrast = within(PATIENCE, getContrast()).then((found) => found ?? getStoredContrast());
  const example = within(PATIENCE, getCourse(EXAMPLE.region, EXAMPLE.course));
  // 캐시에 있으면 바로 그리고, 아니면 나머지 화면을 먼저 보낸 뒤 불러오는 중으로 표시한다.
  const [contrastReady, exampleReady] = await Promise.all([quickly(contrast), quickly(example)]);
  const regions: PickerRegion[] = getRegions().map(({ region, courses }) => ({
    slug: region.slug,
    name: region.name,
    fullName: region.fullName,
    label: region.label,
    courses: courses.map((c) => previewOf(region.slug, c)),
  }));
  const first = regions.find((r) => r.slug === EXAMPLE.region);
  const firstCourse = first?.courses.find((c) => c.slug === EXAMPLE.course) ?? first?.courses[0];
  const exampleView = first && firstCourse && <Example region={first} stored={firstCourse} reading={example} />;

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
        {contrastReady ? <Title reading={contrast} /> : <Suspense fallback={<PlainTitle loading />}><Title reading={contrast} /></Suspense>}

        {regions.length > 0 ? (
          <>
            <CoursePicker regions={regions} initialRegion={EXAMPLE.region} exampleCourse={EXAMPLE.course} example={exampleReady ? exampleView : first && firstCourse && <Suspense fallback={<PreviewLoading region={first} course={firstCourse} />}>{exampleView}</Suspense>} />
            {contrastReady ? <ContrastView reading={contrast} /> : <Suspense fallback={<ContrastLoading />}><ContrastView reading={contrast} /></Suspense>}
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
      </Page>
      <TabBar current="home" />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { CoursePicker, type PickerRegion } from "@/components/CoursePicker";
import { HomeIcon } from "@/components/Icons";
import { SavedCards } from "@/components/SavedCards";
import { TabBar } from "@/components/TabBar";
import { ThemeToggle } from "@/components/Theme";
import { getRegions } from "@/lib/data";
import { evidence } from "@/lib/genrank";
import { groupBySido } from "@/lib/regions";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const all = getRegions();
  const regions: PickerRegion[] = all.map(({ region, courses }) => ({
    slug: region.slug,
    name: region.name,
    fullName: region.fullName,
    label: region.label,
    courses: courses.map((c) => ({
      slug: c.slug,
      name: c.name,
      intro: c.intro,
      stepCount: c.steps.length,
      preview: c.steps.slice(0, 1).map((s) => ({
        label: s.label,
        candidates: s.data.businesses.map((b) => ({ name: b.name, evidence: evidence(b) })),
      })),
      week: c.steps[0].data.week,
      fromWeek: c.steps[0].data.fromWeek,
      toWeek: c.steps[0].data.toWeek,
    })),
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
        <p className="lead">이사, 결혼, 출산, 반려동물까지. 동네에 맞춘 단계별 코스를 보여 드립니다.</p>

        {regions.length > 0 ? (
          <>
            <CoursePicker regions={regions} initialRegion="gg-suwon" exampleCourse="wedding" />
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

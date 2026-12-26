import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseChecklist } from "@/components/CourseChecklist";
import { SourceNote } from "@/components/SourceNote";
import { getCourse, getRegions } from "@/lib/data";
import { evidence, regionUrl } from "@/lib/genrank";
import { shareImage, SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ region: string; course: string }> };

// 데이터가 있는 코스만 미리 만든다. 나머지 주소는 안내 화면(404)으로 간다.
export const dynamicParams = false;
export const generateStaticParams = () =>
  getRegions().flatMap(({ region, courses }) => courses.map((c) => ({ region: region.slug, course: c.slug })));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const found = getCourse(p.region, p.course);
  if (!found) return {};
  const { region, course } = found;
  const title = `${region.label} ${course.name} 코스 ${course.steps.length}단계`;
  const description = `${region.fullName}에서 ${course.name} 준비하기. ${course.steps.map((s) => s.label).join(", ")} 순서로, 최근 4주 AI 답변에 자주 언급된 업체를 확인하세요.`;
  const url = `/${region.slug}/${course.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    // 레이아웃의 openGraph를 통째로 덮어쓰므로 공통 값도 다시 넣는다.
    openGraph: { title, description, url, siteName: SITE_NAME, locale: "ko_KR", type: "website", images: [shareImage(course.slug, `${course.name} 코스`)] },
  };
}

export default async function CoursePage({ params }: Props) {
  const p = await params;
  const found = getCourse(p.region, p.course);
  if (!found) notFound();
  const { region, course, others } = found;
  const url = `${SITE_URL}/${region.slug}/${course.slug}`;
  const { week, fromWeek, toWeek } = course.steps[0].data;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: `${region.label} ${course.name} 세팅 코스`,
      inLanguage: "ko",
      url,
      isBasedOn: regionUrl(region.slug),
      step: course.steps.map((s, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: s.label,
        text: `${s.task}. ${s.data.businesses.map((b) => `${b.name}: ${evidence(b)}`).join(". ")}.`,
        url: `${url}#${s.leaf}`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: `${region.label} ${course.name} 코스`, item: url },
      ],
    },
  ];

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
        steps={course.steps.map((s) => ({
          leaf: s.leaf,
          label: s.label,
          task: s.task,
          question: s.data.question,
          businesses: s.data.businesses,
        }))}
      >
        <SourceNote region={region.slug} week={week} fromWeek={fromWeek} toWeek={toWeek} />
        {others.length > 0 && (
          <nav className="others" aria-label="같은 동네의 다른 코스">
            <h2>{region.label}의 다른 코스</h2>
            <ul>
              {others.map((c) => (
                <li key={c.slug}>
                  <Link href={`/${region.slug}/${c.slug}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </CourseChecklist>
    </>
  );
}

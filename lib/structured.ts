// 검색 엔진과 AI가 읽는 구조화 데이터(schema.org). 화면에 보이는 내용만 담는다.
import { evidence, regionUrl, type Business } from "./genrank.ts";
import { placePath } from "./share.ts";

type Input = {
  siteName: string;
  siteUrl: string;
  region: { slug: string; label: string };
  course: { slug: string; name: string; steps: { leaf: string; label: string; task: string; data: { businesses: Business[] } }[] };
  /** 저장본에 있는 업체인지. 없으면 단계를 붙인 주소로만 업체 화면을 열 수 있다. */
  isKnown: (slug: string) => boolean;
};

export function courseJsonLd({ siteName, siteUrl, region, course, isKnown }: Input) {
  const title = `${region.label} ${course.name}`;
  const url = `${siteUrl}/${region.slug}/${course.slug}`;
  // 한 업체가 여러 단계에 나오면 처음 나온 단계에만 담는다.
  const candidates = new Map<string, { business: Business; leaf: string; label: string }>();
  for (const s of course.steps) for (const business of s.data.businesses) if (!candidates.has(business.slug)) candidates.set(business.slug, { business, leaf: s.leaf, label: s.label });

  return [
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      "@id": `${url}#howto`,
      name: `${title} 세팅 코스`,
      inLanguage: "ko",
      url,
      isBasedOn: regionUrl(region.slug),
      step: course.steps.map((s, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: s.label,
        text: [s.task, ...s.data.businesses.map((b) => `${b.name}: ${evidence(b)}`)].map((t) => `${t}.`).join(" "),
        url: `${url}#${s.leaf}`,
      })),
    },
    ...(candidates.size > 0
      ? [
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            "@id": `${url}#candidates`,
            name: `${title} 코스 단계별 후보 업체`,
            description: "단계마다 최근 4주 AI 답변에 많이 언급된 업체입니다. 품질이나 만족도 순위가 아닙니다.",
            url,
            // 순서는 코스의 단계 순서일 뿐 업체의 순위가 아니다.
            itemListOrder: "https://schema.org/ItemListUnordered",
            numberOfItems: candidates.size,
            itemListElement: [...candidates.values()].map(({ business, leaf, label }, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: business.name,
              description: `${label}: ${evidence(business)}`,
              url: siteUrl + placePath(business.slug, isKnown(business.slug) ? undefined : leaf),
            })),
          },
        ]
      : []),
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: siteName, item: siteUrl },
        { "@type": "ListItem", position: 2, name: `${title} 코스`, item: url },
      ],
    },
  ];
}

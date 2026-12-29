import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AskCopy } from "@/components/AskCopy";
import { BackIcon } from "@/components/Icons";
import { PlaceLoading } from "@/components/Loading";
import { MapLinks } from "@/components/MapLinks";
import { SourceNote } from "@/components/SourceNote";
import { Page } from "@/components/Page";
import { StepArt } from "@/components/StepArt";
import { StatusNote } from "@/components/StatusNote";
import { TabBar } from "@/components/TabBar";
import { askText } from "@/lib/ask";
import { getPlace, getPlaces, quickly } from "@/lib/data";
import { businessUrl, evidence, monthDay, questionUrl } from "@/lib/genrank";
import { placePath } from "@/lib/share";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ step?: string | string[] }> };

async function parse({ params, searchParams }: Props) {
  await connection();
  const [{ slug }, { step }] = await Promise.all([params, searchParams]);
  let name: string;
  try {
    name = decodeURIComponent(slug).normalize("NFC");
  } catch {
    return null;
  }
  return { name, step: typeof step === "string" ? step : undefined };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const asked = await parse(props);
  // 저장본에 있는 업체는 저장본으로 제목을 만들어, 제목이 API 응답을 기다리지 않게 한다.
  const found = asked && (await getPlace(asked.name, getPlaces().has(asked.name) ? undefined : asked.step));
  if (!found) return {};
  const { place, records } = found;
  const labels = [...new Set(place.spots.map((s) => s.label))].join(", ");
  const title = `${place.name}, ${place.region.label} ${labels}`;
  const best = records[0];
  const description = `${place.name}: ${evidence(best.business)} (질문 ${best.data.asked}번). ${place.region.label} ${place.spots.map((s) => `${s.course.name} 코스의 ${s.label} 단계`).join(", ")}에 나옵니다.`;
  const url = placePath(place.slug);
  const image = { url: `/og/place/${encodeURIComponent(place.slug)}`, width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, locale: "ko_KR", type: "website", images: [image] },
  };
}

export default async function PlacePage(props: Props) {
  const asked = await parse(props);
  if (!asked) notFound();
  const reading = getPlace(asked.name, asked.step);
  const known = getPlaces().get(asked.name);
  // 저장본에 없는 업체는 읽어 봐야 있는지 알 수 있어, 404를 보낼 수 있게 끝까지 기다린다.
  if (!known) {
    if (!(await reading)) notFound();
  } else if (!(await quickly(reading))) {
    return (
      <Suspense fallback={<PlaceLoading name={known.name} regionName={known.region.label} />}>
        <PlaceView reading={reading} direct={!asked.step} />
      </Suspense>
    );
  }
  return <PlaceView reading={reading} direct={!asked.step} />;
}

/** direct: 단계 없이 주소로 바로 들어왔다. */
async function PlaceView({ reading, direct }: { reading: ReturnType<typeof getPlace>; direct: boolean }) {
  const found = await reading;
  if (!found) return null;
  const { place, records } = found;
  const { region } = place;
  const first = records.find((r) => r.live) ?? records[0];
  const status = records.every((r) => r.live) ? "live" : records.some((r) => r.live) ? "partial" : "stored";
  const label = (leaf: string) => place.spots.find((s) => s.leaf === leaf)?.label ?? "";
  const back = place.spots.find((s) => s.leaf === first.leaf) ?? place.spots[0];

  const asks = records.flatMap(({ leaf }) => {
    const text = askText(place.name, leaf);
    return text ? [{ leaf, text }] : [];
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: `${region.label} ${back.course.name} 코스`, item: `${SITE_URL}/${region.slug}/${back.course.slug}` },
      { "@type": "ListItem", position: 3, name: place.name, item: SITE_URL + placePath(place.slug) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="topbar">
        <Link href={`/${region.slug}/${back.course.slug}#${back.leaf}`} prefetch={false} aria-label={`${region.label} ${back.course.name} 코스로`}>
          <BackIcon />
        </Link>
        <span>
          {region.label} · {label(first.leaf)}
        </span>
      </header>
      <Page>
      <main className="place-page">
        <h1>{place.name}</h1>
        <StepArt leaf={first.leaf} />
        <p className="lead">
          {region.fullName}에서 AI 답변에 자주 언급된 {label(first.leaf)} 업체입니다.
        </p>
        <StatusNote
          status={status}
          week={(records.find((r) => !r.live) ?? first).data.week} stored={records.filter((r) => !r.live).map((r) => label(r.leaf))}
          reason={
            direct && (
              <>
                이번 측정은 <Link href={`/${region.slug}/${back.course.slug}`} prefetch={false}>{region.label} {back.course.name} 코스</Link>에서 불러옵니다.
              </>
            )
          }
        />

        {records.map(({ leaf, data, business }) => (
          <section key={leaf} className="record">
            <h2>{label(leaf)} 단계의 언급 기록</h2>
            <dl>
              <div>
                <dt>언급 횟수</dt>
                <dd>
                  {business.mentions}번 <small>질문 {data.asked}번 중</small>
                </dd>
              </div>
              <div>
                <dt>언급한 AI 서비스</dt>
                <dd>
                  {business.aiCount}종 <small>{data.panel}종 중</small>
                </dd>
              </div>
              <div>
                <dt>기준일</dt>
                <dd>{monthDay(data.week)}</dd>
              </div>
            </dl>
            <p>
              AI에게 한 질문: “{data.question}”{" "}
              <a href={questionUrl(leaf, region.slug)} target="_blank" rel="noopener">
                GenRank.com에서 질문 보기
              </a>
            </p>
          </section>
        ))}

        {asks.length > 0 && (
          <section className="record">
            <h2>업체에 물어볼 것</h2>
            {asks.map((a) => (
              <AskCopy key={a.leaf} text={a.text} label={`${place.name} ${label(a.leaf)} 문의 질문 복사`} />
            ))}
            <p className="hint">질문은 저희가 준비한 예시이고 GenRank 데이터가 아닙니다. 필요한 내용만 고쳐서 보내세요.</p>
          </section>
        )}

        <section className="record">
          <h2>이 업체가 나오는 코스</h2>
          <ul>
            {place.spots.map((s) => (
              <li key={`${s.course.slug}/${s.leaf}`}>
                <Link href={`/${region.slug}/${s.course.slug}#${s.leaf}`} prefetch={false}>
                  {region.label} {s.course.name} 코스, {s.label} 단계
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="record">
          <h2>위치와 연락처</h2>
          <p>연락처와 위치는 지도에서 확인해 주세요. 같은 이름의 다른 업체가 나올 수 있습니다.</p>
          <MapLinks regionName={region.label} name={place.name} />
          <p>
            <a href={businessUrl(place.slug)} target="_blank" rel="noopener">
              GenRank.com 업체 페이지 보기
            </a>
          </p>
        </section>

        <p className="basis">언급 횟수는 AI 답변에 이름이 나온 횟수이고, 품질이나 만족도를 뜻하지 않습니다.</p>
        <SourceNote region={region.slug} week={first.data.week} fromWeek={first.data.fromWeek} toWeek={first.data.toWeek} />
      </main>
      </Page>
      <TabBar />
    </>
  );
}

import { ImageResponse } from "next/og";
import { getPlaces } from "@/lib/data";
import { SITE_NAME } from "@/lib/site";

// 업체 이름이 들어간 공유 그림. 우리 후보에 있는 업체만 그린다.

const WEEK = 7 * 24 * 60 * 60;

/** 그림에 쓰는 글자만 담은 한글 글꼴 */
async function loadFont(text: string): Promise<ArrayBuffer> {
  const css = await fetch(`https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@700&text=${encodeURIComponent(text)}`, {
    signal: AbortSignal.timeout(4_000),
  }).then((r) => r.text());
  const url = css.match(/src: url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!url) throw new Error("글꼴 주소를 찾지 못했습니다");
  const res = await fetch(url, { signal: AbortSignal.timeout(4_000) });
  if (!res.ok) throw new Error(`글꼴 응답 ${res.status}`);
  return res.arrayBuffer();
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const fallback = (course = "home") => Response.redirect(new URL(`/og/${course}.jpg`, request.url), 302);
  let slug: string;
  try {
    slug = decodeURIComponent((await params).slug).normalize("NFC");
  } catch {
    return fallback();
  }
  const place = getPlaces().get(slug);
  if (!place) return fallback();
  const spot = place.spots[0];
  const top = `${place.region.label} ${spot.course.name} 코스`;
  const bottom = `${spot.label} 단계에서 AI가 자주 언급한 업체`;
  try {
    const data = await loadFont([...new Set(place.name + top + bottom + SITE_NAME + "출처: GenRank.com")].join(""));
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#f8f4ea", color: "#1f4a36", fontFamily: "Gowun", borderBottom: "24px solid #98412f" }}>
          <div style={{ display: "flex", fontSize: 40, color: "#98412f" }}>{top}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: place.name.length > 16 ? 68 : 92, lineHeight: 1.25, wordBreak: "keep-all" }}>{place.name}</div>
            <div style={{ display: "flex", marginTop: 24, fontSize: 38, color: "#5d5d55" }}>{bottom}</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32 }}>
            <span>{SITE_NAME}</span>
            <span>출처: GenRank.com</span>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: [{ name: "Gowun", data, weight: 700, style: "normal" }],
        headers: { "Cache-Control": `public, max-age=${WEEK}, s-maxage=${WEEK}` },
      },
    );
  } catch (error) {
    console.warn("공유 그림을 만들지 못해 이벤트 그림을 씁니다", error instanceof Error ? error.message : "");
    return fallback(spot.course.slug);
  }
}

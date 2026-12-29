import { getPlaces } from "@/lib/data";
import { OG, ogFallback, ogImage } from "@/lib/og";
import { SITE_NAME } from "@/lib/site";

// 업체 이름이 들어간 공유 그림. 우리 후보에 있는 업체만 그린다.

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  let slug: string;
  try {
    slug = decodeURIComponent((await params).slug).normalize("NFC");
  } catch {
    return ogFallback(request);
  }
  const place = getPlaces().get(slug);
  if (!place) return ogFallback(request);
  const spot = place.spots[0];
  const top = `${place.region.label} ${spot.course.name} 코스`;
  const bottom = `${spot.label} 단계에서 AI가 자주 언급한 업체`;
  const source = "출처: GenRank.com";
  return ogImage(
    request,
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: OG.paper, color: OG.green, fontFamily: "Gowun", borderBottom: `24px solid ${OG.brick}` }}>
      <div style={{ display: "flex", fontSize: 40, color: OG.brick }}>{top}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: place.name.length > 16 ? 68 : 92, lineHeight: 1.25, wordBreak: "keep-all" }}>{place.name}</div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 38, color: OG.muted }}>{bottom}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32 }}>
        <span>{SITE_NAME}</span>
        <span>{source}</span>
      </div>
    </div>,
    place.name + top + bottom + SITE_NAME + source,
    spot.course.slug,
  );
}

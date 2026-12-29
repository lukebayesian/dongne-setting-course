import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { findCourse, peekStandout } from "@/lib/data";
import { standoutText } from "@/lib/facts";
import { OG, ogFallback, ogImage } from "@/lib/og";
import { SITE_NAME } from "@/lib/site";

// 지역 이름, 이벤트, 다른 지역과의 비교가 들어간 코스 공유 그림. 화면이 이미 읽어 둔 측정과 저장본으로만 그려 API를 부르지 않는다.

/** 아직 읽어 두지 않은 단계가 있으면 곧 다시 그린다. */
const SOON = 5 * 60;

export async function GET(request: Request, { params }: { params: Promise<{ region: string; course: string }> }) {
  const p = await params;
  const found = findCourse(p.region, p.course);
  if (!found) return ogFallback(request);
  const { region, course } = found;
  const photo = await readFile(join(process.cwd(), "assets", "og", `${course.slug}.jpg`)).catch(() => null);
  const title = `${course.name} 코스 ${course.steps.length}단계`;
  const { fact, complete } = await peekStandout(region.slug, course.steps);
  const text = fact && standoutText(fact);

  return ogImage(
    request,
    <div style={{ width: "100%", height: "100%", display: "flex", background: OG.paper, fontFamily: "Gowun", borderBottom: `20px solid ${OG.brick}` }}>
      <div style={{ width: 760, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "52px 48px 40px 60px" }}>
        <div style={{ display: "flex", flexDirection: "column", color: OG.green }}>
          <span style={{ fontSize: region.label.length > 8 ? 62 : 76, lineHeight: 1.2 }}>{region.label}</span>
          <span style={{ fontSize: 50, lineHeight: 1.35, color: OG.brick }}>{title}</span>
        </div>
        {text && (
          <div style={{ display: "flex", flexDirection: "column", color: OG.ink }}>
            <span style={{ fontSize: 30, marginBottom: 6, color: OG.green }}>{text.title}</span>
            {text.bars.map((b, i) => (
              <div key={b.label} style={{ display: "flex", flexDirection: "column", marginTop: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                  <span style={{ fontSize: 26, maxWidth: 540, wordBreak: "keep-all", color: i ? OG.muted : OG.ink }}>{b.label}</span>
                  <span style={{ fontSize: i ? 32 : 44, lineHeight: 1, color: i ? OG.muted : OG.brick }}>{`${b.mentions}번`}</span>
                </div>
                <div style={{ display: "flex", height: 18, marginTop: 8, borderRadius: 9, background: OG.track }}>
                  <div style={{ display: "flex", width: `${(b.mentions / fact.asked) * 100}%`, borderRadius: 9, background: i ? OG.muted : OG.brick }} />
                </div>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 23, color: OG.muted }}>
          <span>{SITE_NAME}</span>
          <span>{text?.source ?? "출처: GenRank.com"}</span>
        </div>
      </div>
      {photo && <img src={`data:image/jpeg;base64,${photo.toString("base64")}`} width={440} height={610} style={{ objectFit: "cover" }} />}
    </div>,
    region.label + title + SITE_NAME + "출처: GenRank.com0123456789번" + (text ? text.title + text.source + text.bars.map((b) => b.label).join("") : ""),
    course.slug,
    complete ? undefined : SOON,
  );
}

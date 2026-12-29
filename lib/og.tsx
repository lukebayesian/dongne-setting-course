import "server-only";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

// 링크를 공유할 때 뜨는 그림. 1200×630

const WEEK = 7 * 24 * 60 * 60;
export const OG = { paper: "#f8f4ea", green: "#1f4a36", brick: "#98412f", muted: "#5d5d55", track: "#ddd2c4", ink: "#20221f" };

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

/** text: 그림에 나오는 모든 글자. 그림을 만들지 못하면 public/og의 fallback 그림으로 보낸다. */
export async function ogImage(request: Request, picture: ReactNode, text: string, fallback: string, maxAge = WEEK): Promise<Response> {
  try {
    const data = await loadFont([...new Set(text)].join(""));
    const image = new ImageResponse(<>{picture}</>, {
      width: 1200,
      height: 630,
      fonts: [{ name: "Gowun", data, weight: 700, style: "normal" }],
    });
    // 그리다 실패해도 대신 보낼 그림을 고를 수 있게 끝까지 그린 뒤 보낸다.
    return new Response(await image.arrayBuffer(), { headers: { "Content-Type": "image/png", "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}` } });
  } catch (error) {
    console.warn("공유 그림을 만들지 못해 준비된 그림을 씁니다", error instanceof Error ? error.message : "");
    return ogFallback(request, fallback);
  }
}

export const ogFallback = (request: Request, name = "home") => Response.redirect(new URL(`/og/${name}.jpg`, request.url), 302);

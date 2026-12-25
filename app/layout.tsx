import type { Metadata, Viewport } from "next";
import { Gowun_Batang, IBM_Plex_Sans_KR } from "next/font/google";
import type { ReactNode } from "react";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const serif = Gowun_Batang({ weight: "700", preload: false, variable: "--serif" });
const sans = IBM_Plex_Sans_KR({ weight: ["400", "600"], preload: false, variable: "--sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} | 새 동네, 어디부터 가야 할지 모르겠다면`, template: `%s | ${SITE_NAME}` },
  description: "이사, 결혼, 출산, 반려동물. 동네를 고르면 AI가 자주 언급하는 업체를 단계별 체크리스트로 보여 줍니다.",
  openGraph: { siteName: SITE_NAME, locale: "ko_KR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#f8f4ea" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}

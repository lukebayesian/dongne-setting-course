import type { Metadata, Viewport } from "next";
import { Gowun_Batang, IBM_Plex_Sans_KR } from "next/font/google";
import type { ReactNode } from "react";
import { ThemeSync } from "@/components/Theme";
import { HOME_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";
import { PAPER, themeScript } from "@/lib/theme";
import "./globals.css";

const serif = Gowun_Batang({ weight: "700", preload: false, variable: "--serif" });
const sans = IBM_Plex_Sans_KR({ weight: ["400", "600"], preload: false, variable: "--sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `이사, 결혼, 출산 준비할 일과 동네 업체 | ${SITE_NAME}`, template: `%s | ${SITE_NAME}` },
  description: "동네와 날짜를 고르면 이사, 결혼, 출산, 반려동물 준비할 일을 날짜순으로 적어 드리고, AI가 자주 언급한 동네 업체를 단계마다 보여 줍니다.",
  openGraph: { siteName: SITE_NAME, locale: "ko_KR", type: "website", images: [HOME_IMAGE] },
  twitter: { card: "summary_large_image" },
  // 구글과 네이버에 사이트 소유자임을 알리는 태그. 누구나 볼 수 있는 값이라 비밀이 아니다.
  verification: {
    google: "zK5Y9hDxxFFwLST9KHNEN4kZsV-jiRgZ6-nj7Iks_qI",
    other: { "naver-site-verification": "04107ecc0972fe656e06a06394b9e7e9e65750de" },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: PAPER.light },
    { media: "(prefers-color-scheme: dark)", color: PAPER.dark },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: 다른 화면으로 갈 때는 부드러운 스크롤을 끄고 바로 맨 위에서 연다.
    <html lang="ko" data-scroll-behavior="smooth" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <ThemeSync />
      </body>
    </html>
  );
}

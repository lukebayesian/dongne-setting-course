const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** 검색엔진에 알릴 대표 주소. 배포할 때 SITE_URL로 지정한다. */
export const SITE_URL = (process.env.SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
export const SITE_NAME = "동네 생활 세팅 코스";

/** 링크를 공유할 때 미리보기에 뜨는 이미지. name은 public/og의 파일 이름이다. */
export const shareImage = (name: string, alt: string) => ({ url: `/og/${name}.jpg`, width: 1200, height: 630, alt });

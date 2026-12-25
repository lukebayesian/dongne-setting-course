const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** 검색엔진에 알릴 대표 주소. 배포할 때 SITE_URL로 지정한다. */
export const SITE_URL = (process.env.SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
export const SITE_NAME = "동네 생활 세팅 코스";

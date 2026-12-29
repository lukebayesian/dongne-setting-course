const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** 검색엔진에 알릴 대표 주소. 배포할 때 SITE_URL로 지정한다. */
export const SITE_URL = (process.env.SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
export const SITE_NAME = "동네 생활 세팅 코스";

/** 홈 링크를 공유할 때 미리보기에 뜨는 이미지. 그림을 바꾸면 v도 바꿔야 메신저가 새 그림을 가져간다. */
export const HOME_IMAGE = { url: "/og/home.jpg?v=20261229", width: 1200, height: 630, alt: `${SITE_NAME}, 같은 질문에 동네마다 다른 AI의 답` };

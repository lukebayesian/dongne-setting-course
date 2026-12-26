// 라이트/다크 모드. 직접 고른 적이 없으면 기기 설정을 따른다.
export type Theme = "light" | "dark";

export const THEME_KEY = "neighborhood-theme:v1";
/** 휴대폰 브라우저의 주소창 색. globals.css의 --paper와 같다. */
export const PAPER: Record<Theme, string> = { light: "#f8f4ea", dark: "#000000" };

/** 화면이 그려지기 전에 모드를 정해, 열 때 다른 색이 번쩍이지 않게 한다. */
export const themeScript = `(function(){var t;try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;

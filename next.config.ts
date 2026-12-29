import type { NextConfig } from "next";

const config: NextConfig = {
  // 코스와 업체 화면은 요청이 올 때 만들므로, 저장본 파일을 서버 함수에 함께 넣는다. 사진은 공유 그림을 그릴 때 쓴다.
  outputFileTracingIncludes: { "/*": ["./data/regions/**/*.json", "./assets/og/*.jpg"] },
  // 제목과 공유 정보는 저장본으로 바로 만들 수 있으니, 어떤 검색 엔진과 메신저에도 첫 응답의 head에 넣어 보낸다.
  htmlLimitedBots: /.*/,
};

export default config;

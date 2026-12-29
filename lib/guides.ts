// 단계마다 업체를 고르기 전에 볼 유튜브 영상. GenRank 데이터가 아니라 우리가 고른 참고 자료다.
// 알맞은 영상을 찾지 못한 단계는 video 없이 유튜브 검색으로 잇는다. YouTube API는 쓰지 않는다.

export type Guide = {
  /** 이 단계에서 먼저 알아야 할 것 */
  topic: string;
  video?: { id: string; channel: string; minutes: number };
};

const JEONSE: Guide = { topic: "전세 사기 피하는 법", video: { id: "b9y7HUHJ4bE", channel: "서울시 · Seoul", minutes: 8 } };
const REMODELING: Guide = { topic: "셀프 인테리어 순서", video: { id: "Zz7CQLIUlcA", channel: "제곱미터스건축_집이야기", minutes: 19 } };

/** 코스 → 단계(leaf) → 영상 */
const GUIDES: Record<string, Record<string, Guide[]>> = {
  moving: {
    "services-realestate-agents": [JEONSE],
    "services-home-remodeling": [REMODELING],
    "services-logistics-moving": [{ topic: "포장이사 계약 전에 확인할 것", video: { id: "L830xiHmVuQ", channel: "해결사 by영구크린", minutes: 8 } }],
    "services-home-cleaning": [{ topic: "입주 청소 체크리스트", video: { id: "E3L28gBcwWM", channel: "인테리어 뭐냐하면 - 한주안", minutes: 12 } }],
    "services-health-dental": [{ topic: "좋은 치과 고르는 법", video: { id: "-02bIB9hKD4", channel: "유경쌤의 미소학개론", minutes: 14 } }],
    "services-health-pediatrics": [{ topic: "동네 소아과 고르는 법" }],
    "places-cafes": [{ topic: "동네 카페 찾는 법" }],
  },
  wedding: {
    "services-events-wedding": [{ topic: "웨딩홀 투어 때 확인할 것", video: { id: "nOiuJJRtJwA", channel: "성장결혼", minutes: 20 } }],
    "services-events-photography": [{ topic: "스튜디오 촬영 포즈", video: { id: "aYi2CmR37L4", channel: "데이즈라이프", minutes: 4 } }],
    "services-beauty-skincare": [{ topic: "결혼 전 피부관리 시기", video: { id: "JBJyQcMRTVc", channel: "닥터오제로", minutes: 7 } }],
    "services-beauty-hair": [{ topic: "웨딩 헤어 고르는 법", video: { id: "oKOjwKTdBsU", channel: "술구찡", minutes: 7 } }],
    "services-events-florists": [{ topic: "부케 고르는 법", video: { id: "OcBs5wu842Q", channel: "웨딩컨설팅 메리", minutes: 5 } }],
    "services-realestate-agents": [JEONSE],
    "services-home-remodeling": [REMODELING],
  },
  baby: {
    "services-health-obgyn": [{ topic: "산부인과 고르는 기준", video: { id: "r9TwHZmM-uk", channel: "나는의사다", minutes: 6 } }],
    "services-care-postpartum": [{ topic: "산후조리원 고르는 법", video: { id: "fDmOaLQz2sY", channel: "교보생명", minutes: 7 } }],
    "services-health-pediatrics": [{ topic: "아기 예방접종 일정", video: { id: "krestiok_7U", channel: "안녕, 한빛", minutes: 10 } }],
    "services-events-photography": [{ topic: "아기 100일 촬영 준비", video: { id: "fbjWxOVP1lk", channel: "레드제이", minutes: 2 } }],
    "services-health-oriental": [{ topic: "산후보약 궁금한 점", video: { id: "jY-TYKNG44s", channel: "난임산후연구소", minutes: 11 } }],
    "services-care-childcare": [{ topic: "어린이집 입소 상담 질문", video: { id: "GoHs3ztEfs4", channel: "덜쓰고 더버는 꼬미네 꿀팁", minutes: 9 } }],
  },
  pet: {
    "services-pets-vets": [
      { topic: "견종별 키우기 난이도", video: { id: "AeyFomN40n0", channel: "강형욱의 보듬TV", minutes: 24 } },
      { topic: "수의사가 말하는 견종별 유전병", video: { id: "i71J5vHvjzI", channel: "미국수의사The Dogtor", minutes: 9 } },
    ],
    "services-pets-grooming": [{ topic: "강아지 첫 미용 시기", video: { id: "rCrp1gqGMoQ", channel: "리키파파TV", minutes: 9 } }],
    "services-pets-boarding": [{ topic: "애견호텔 맡기기 전 확인할 것", video: { id: "-mi11Yw_qyU", channel: "왈스", minutes: 5 } }],
    "places-cafes": [{ topic: "애견 동반 카페 에티켓" }],
    "services-events-photography": [{ topic: "강아지 사진 잘 찍는 법" }],
  },
};

/** 어떤 코스에든 붙을 수 있는 공통 단계 */
const COMMON: Record<string, Guide[]> = {
  "places-cafes": [{ topic: "동네 카페 찾는 법" }],
  "services-events-photography": [{ topic: "기념사진 스튜디오 고르는 법" }],
  "services-auto-wash": [{ topic: "실내 세차 맡기기 전 확인할 것" }],
};

export const guidesFor = (course: string, leaf: string): Guide[] => GUIDES[course]?.[leaf] ?? COMMON[leaf] ?? [];

export const youtubeSearchUrl = (topic: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(topic)}`;
export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const thumbnailUrl = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

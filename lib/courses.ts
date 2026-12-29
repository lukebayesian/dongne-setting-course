// 이벤트별 코스 정의와, 지역 데이터에 맞춰 단계를 고르는 규칙.
import { type Due, roughDays } from "./schedule.ts";

export type StepDef = {
  leaf: string;
  label: string;
  /** 이 단계에서 할 일. GenRank 데이터가 아니라 우리가 쓴 체크리스트 문구다. */
  task: string;
  /** 이벤트 날짜에서 거꾸로 센 마감일. -14는 14일 전, { months: -6 }은 6개월 전이다. GenRank 데이터가 아니라 우리가 정한 값이다. */
  due: Due;
  /** 예약할 필요가 없는 단계. 할 일과 마친 뒤의 이름을 따로 둔다. */
  once?: { todo: string; done: string };
  /** 이 단계들이 빠지면 그 이벤트의 코스라고 보기 어려운 핵심 단계 */
  core?: true;
};

/** dateLabel: 일정을 계산할 때 기준이 되는 날의 이름 */
export type CourseDef = { slug: string; name: string; dateLabel: string; intro: string; steps: StepDef[] };

const CHECK = { todo: "진료 시간 확인하기", done: "확인했어요" };
const VISIT = { todo: "들러 보기", done: "다녀왔어요" };

/** 단계는 마감이 빠른 순서로 적는다. 화면의 단계 번호와 날짜순 일정이 같은 순서여야 한다. */
export const COURSES: CourseDef[] = [
  {
    slug: "moving",
    name: "이사",
    dateLabel: "이사일",
    intro: "집 구하기부터 새 동네 단골집까지",
    steps: [
      { leaf: "services-realestate-agents", label: "집 구하기 · 부동산", task: "원하는 조건과 입주 날짜를 정리해 상담하기", due: { months: -2 }, core: true },
      { leaf: "services-home-remodeling", label: "인테리어", task: "고칠 곳을 사진으로 남기고 견적 비교하기", due: -42, core: true },
      { leaf: "services-logistics-moving", label: "이삿짐센터", task: "짐 양을 알리고 추가 비용 조건 확인하기", due: { months: -1 }, core: true },
      { leaf: "services-home-cleaning", label: "입주 청소", task: "짐이 들어오기 전 날짜로 예약하기", due: -14, core: true },
      { leaf: "places-cafes", label: "동네 카페", task: "짐 정리를 마치고 한 곳 들러 보기", due: 7, once: VISIT },
      { leaf: "services-health-dental", label: "동네 치과", task: "진료 시간과 야간 진료 여부 확인해 두기", due: 14, once: CHECK },
      { leaf: "services-health-pediatrics", label: "동네 소아과", task: "아이가 있다면 주말 진료 여부 확인해 두기", due: 14, once: CHECK },
    ],
  },
  {
    slug: "wedding",
    name: "결혼",
    dateLabel: "예식일",
    intro: "예식 준비부터 신혼집까지",
    steps: [
      { leaf: "services-events-wedding", label: "웨딩홀 · 플래너", task: "날짜와 하객 수를 정하고 상담 예약하기", due: { months: -6 }, core: true },
      { leaf: "services-events-photography", label: "사진 스튜디오", task: "촬영 날짜와 원본 제공 조건 확인하기", due: { months: -3 }, core: true },
      { leaf: "services-realestate-agents", label: "신혼집 부동산", task: "예산과 입주 날짜를 정리해 상담하기", due: { months: -3 } },
      { leaf: "services-beauty-skincare", label: "피부관리 · 에스테틱", task: "예식일에서 거꾸로 계산해 관리 일정 잡기", due: { months: -2 }, core: true },
      { leaf: "services-home-remodeling", label: "신혼집 인테리어", task: "공사 기간이 입주일에 맞는지 확인하기", due: { months: -2 } },
      { leaf: "services-events-florists", label: "부케 · 꽃집", task: "예식 날짜의 제철 꽃과 배송 여부 묻기", due: { months: -1 }, core: true },
      { leaf: "services-beauty-hair", label: "미용실", task: "원하는 스타일 사진을 들고 상담하기", due: -14, core: true },
    ],
  },
  {
    slug: "baby",
    name: "출산",
    dateLabel: "출산 예정일",
    intro: "첫 진료부터 아기 첫 사진까지",
    steps: [
      { leaf: "services-health-obgyn", label: "산부인과", task: "분만을 하는 곳인지 먼저 확인하기", due: { months: -7 }, core: true },
      { leaf: "services-care-postpartum", label: "산후조리원", task: "예정일 기준으로 자리 있는지 문의하기", due: { months: -5 }, core: true },
      { leaf: "services-health-pediatrics", label: "소아과", task: "예방접종 일정과 주말 진료 여부 확인하기", due: 14, once: CHECK, core: true },
      { leaf: "services-health-oriental", label: "산후 한의원", task: "산후 진료를 보는지 전화로 확인하기", due: 21 },
      { leaf: "services-events-photography", label: "아기 사진 스튜디오", task: "아기 촬영을 하는지, 예약은 언제부터인지 묻기", due: 49 },
      { leaf: "services-care-childcare", label: "어린이집 · 유치원", task: "입소 대기 방법 알아보기", due: { months: 2 } },
    ],
  },
  {
    slug: "pet",
    name: "반려동물",
    dateLabel: "데려오는 날",
    intro: "건강 확인부터 첫 기념사진까지",
    steps: [
      { leaf: "services-pets-vets", label: "동물병원", task: "첫 검진과 예방접종 일정 상담하기", due: 3, core: true },
      { leaf: "services-pets-grooming", label: "반려동물 미용", task: "나이와 접종 여부에 따라 가능한지 묻기", due: { months: 1 }, core: true },
      { leaf: "services-pets-boarding", label: "호텔 · 펫시팅", task: "집을 비울 때를 대비해 이용 조건 확인하기", due: { months: 2 }, core: true },
    ],
  },
];

/** 3단계가 안 되는 코스에 이 순서로 붙인다. */
export const COMMON_STEPS: StepDef[] = [
  { leaf: "places-cafes", label: "쉬어 갈 카페", task: "함께 들어갈 수 있는지 미리 확인하기", due: 14, once: VISIT },
  { leaf: "services-events-photography", label: "기념사진 스튜디오", task: "함께 촬영할 수 있는지 문의하기", due: 42 },
  { leaf: "services-auto-wash", label: "세차", task: "실내 세차가 되는지 확인하기", due: 7, once: VISIT },
];

/** 저장한 코스에는 단계의 leaf만 있어, 할 일과 마감일은 여기서 찾는다. */
export const findStep = (course: string, leaf: string): StepDef | undefined =>
  [...(COURSES.find((c) => c.slug === course)?.steps ?? []), ...COMMON_STEPS].find((s) => s.leaf === leaf);

/** 마감이 빠른 순서. 마감이 같으면 적힌 순서를 지킨다. */
const byDue = <T extends { due: Due }>(steps: T[]): T[] => [...steps].sort((a, b) => roughDays(a.due) - roughDays(b.due));
/** 예전 순서로 저장한 코스의 단계도 지금 순서로 맞춘다. */
export const inOrder = (course: string, leaves: string[]): string[] => byDue(leaves.map((leaf) => ({ leaf, due: findStep(course, leaf)?.due ?? 0 }))).map((s) => s.leaf);

export const PAD_TO = 3;
/** 핵심 단계 가운데 이만큼은 데이터가 있어야 코스를 보여 준다. */
export const MIN_CORE = 2;

/**
 * 데이터가 있는 단계만 남긴다. 핵심 단계가 2개가 안 되면 null(그 지역의 선택지에서 빠진다).
 * 공통 단계는 핵심 단계로 세지 않는다.
 */
export function planSteps(course: CourseDef, hasData: (leaf: string) => boolean): StepDef[] | null {
  const steps = course.steps.filter((s) => hasData(s.leaf));
  if (steps.filter((s) => s.core).length < MIN_CORE) return null;
  for (const extra of COMMON_STEPS) {
    if (steps.length >= PAD_TO) break;
    if (hasData(extra.leaf) && !steps.some((s) => s.leaf === extra.leaf)) steps.push(extra);
  }
  return byDue(steps);
}

/** 어떤 코스에든 쓰이는 leaf 전체. 수집 대상이다. */
export const ALL_LEAVES: string[] = [
  ...new Set([...COURSES.flatMap((c) => c.steps), ...COMMON_STEPS].map((s) => s.leaf)),
];

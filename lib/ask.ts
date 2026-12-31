// 업체에 보낼 문의 문장. GenRank 데이터가 아니라 우리가 쓴 질문이고, 업체에 대해 아는 척하지 않고 묻기만 한다.
import { phoneQuestion, type Status } from "./checks.ts";

const ASK: Record<string, { about: string; questions: string[] }> = {
  "services-realestate-agents": { about: "집을 구하고 있어 상담을 받고 싶습니다.", questions: ["원하는 지역과 예산을 말씀드리면 볼 수 있는 집이 있을까요?", "집을 보러 갈 수 있는 요일과 시간은 언제인가요?", "중개 수수료와 따로 드는 비용은 얼마인가요?"] },
  "services-home-remodeling": { about: "인테리어 공사를 알아보고 있습니다.", questions: ["견적을 받으려면 무엇을 보내 드리면 될까요?", "상담부터 공사가 끝날 때까지 얼마나 걸리나요?", "공사 뒤에 문제가 생기면 언제까지 봐 주시나요?"] },
  "services-logistics-moving": { about: "이사 날짜를 잡으려고 합니다.", questions: ["원하는 날짜에 예약할 수 있나요?", "견적은 방문과 사진 중 어떤 방법으로 받나요?", "사다리차나 대기 시간처럼 추가되는 비용이 있나요?"] },
  "services-home-cleaning": { about: "입주 청소를 알아보고 있습니다.", questions: ["원하는 날짜에 예약할 수 있나요?", "평수에 따른 비용과 추가 비용은 얼마인가요?", "청소에 포함되는 곳과 빠지는 곳은 어디인가요?"] },
  "services-health-dental": { about: "처음 방문하려고 합니다.", questions: ["예약 없이도 진료를 받을 수 있나요?", "야간이나 주말에도 진료하시나요?", "검진과 스케일링은 언제 받을 수 있나요?"] },
  "services-health-pediatrics": { about: "아이와 처음 방문하려고 합니다.", questions: ["예약해야 하나요, 가서 접수해도 되나요?", "주말이나 공휴일에도 진료하시나요?", "예방접종과 영유아 검진도 받을 수 있나요?"] },
  "places-cafes": { about: "방문 전에 여쭤봅니다.", questions: ["쉬는 날과 문 닫는 시간은 언제인가요?", "주차할 수 있나요?", "아이나 반려동물과 함께 들어갈 수 있나요?"] },
  "services-events-wedding": { about: "결혼식을 준비하고 있어 상담을 받고 싶습니다.", questions: ["원하는 날짜와 하객 수로 예약할 수 있나요?", "대관료, 식대, 최소 인원은 어떻게 되나요?", "계약금과 날짜 변경, 취소 조건은 어떻게 되나요?"] },
  "services-events-photography": { about: "촬영을 알아보고 있습니다.", questions: ["원하는 날짜에 촬영할 수 있나요?", "비용에 포함되는 보정본 수와 원본 제공 조건은 어떻게 되나요?", "날짜를 바꾸거나 취소하면 비용이 드나요?"] },
  "services-beauty-skincare": { about: "피부 관리를 받고 싶습니다.", questions: ["처음이면 어떤 상담부터 받나요?", "한 번 받을 때와 여러 번 받을 때 비용은 얼마인가요?", "중요한 날을 앞두고 있다면 언제부터 받는 것이 좋을까요?"] },
  "services-beauty-hair": { about: "머리를 하려고 합니다.", questions: ["원하는 날짜와 시간에 예약할 수 있나요?", "사진을 보내 드리면 가능한 스타일인지 봐 주실 수 있나요?", "비용과 걸리는 시간은 어느 정도인가요?"] },
  "services-events-florists": { about: "꽃을 주문하려고 합니다.", questions: ["원하는 날짜에 부케나 꽃다발을 받을 수 있나요?", "그 시기에 쓸 수 있는 꽃과 비용은 어떻게 되나요?", "배송이 되나요, 직접 찾으러 가야 하나요?"] },
  "services-health-obgyn": { about: "첫 진료를 받으려고 합니다.", questions: ["초진 예약은 어떻게 하나요?", "이 병원에서 분만도 할 수 있나요?", "야간이나 주말에도 진료하시나요?"] },
  "services-care-postpartum": { about: "산후조리원을 알아보고 있습니다.", questions: ["예정일 무렵에 자리가 있나요?", "기간과 방에 따른 비용은 얼마인가요?", "둘러볼 수 있는 날과 예약금 환불 조건은 어떻게 되나요?"] },
  "services-health-oriental": { about: "처음 방문하려고 합니다.", questions: ["산후 진료도 보시나요?", "예약해야 하나요, 가서 접수해도 되나요?", "진료와 약에 드는 비용은 어느 정도인가요?"] },
  "services-care-childcare": { about: "입소를 알아보고 있습니다.", questions: ["지금 들어갈 자리가 있나요, 대기해야 하나요?", "몇 개월부터 다닐 수 있고 하루에 몇 시까지 돌봐 주시나요?", "둘러볼 수 있는 날이 있나요?"] },
  "services-pets-vets": { about: "반려동물과 처음 방문하려고 합니다.", questions: ["첫 검진과 예방접종 비용은 얼마인가요?", "예약해야 하나요, 가서 접수해도 되나요?", "야간이나 응급 진료도 하시나요?"] },
  "services-pets-grooming": { about: "반려동물 미용을 맡기고 싶습니다.", questions: ["나이와 예방접종에 따라 미용할 수 없는 때가 있나요?", "몸무게와 종류에 따른 비용은 얼마인가요?", "원하는 날짜에 예약할 수 있나요?"] },
  "services-pets-boarding": { about: "집을 비우는 동안 반려동물을 맡기고 싶습니다.", questions: ["원하는 날짜에 자리가 있나요?", "예방접종 증명서처럼 준비할 것이 있나요?", "밤에도 돌보는 분이 계시나요? 비용은 얼마인가요?"] },
  "services-auto-wash": { about: "세차를 맡기고 싶습니다.", questions: ["실내 세차도 되나요?", "차종에 따른 비용과 걸리는 시간은 어느 정도인가요?", "예약해야 하나요?"] },
};

/** 업체에 그대로 붙여 넣을 수 있는 문의 문장. 질문을 준비하지 않은 단계면 null */
export function askText(name: string, leaf: string, found?: { purpose: string; status: Status }): string | null {
  const ask = ASK[leaf];
  if (!ask) return null;
  // 결혼 준비라면 그 일이 되는지부터 묻는다. 확인 결과에 따라 첫 질문이 다르다.
  const questions = found ? [phoneQuestion(found.purpose, found.status), ...ask.questions.slice(0, 2)] : ask.questions;
  return [`안녕하세요. ${name}에 문의드립니다.`, ask.about, ...questions.map((q, i) => `${i + 1}. ${q}`), "답변 부탁드립니다. 감사합니다."].join("\n");
}

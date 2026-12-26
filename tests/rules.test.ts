import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { COURSES, planSteps } from "../lib/courses.ts";
import { evidence, summarize, type ApiResult, type RegionData } from "../lib/genrank.ts";
import { isNotAPlace } from "../lib/not-a-place.ts";
import { displayName, groupBySido, matchesRegion } from "../lib/regions.ts";
import { courseText, kakaoMapUrl, mapQuery, naverMapUrl } from "../lib/share.ts";

const course = (slug: string) => COURSES.find((c) => c.slug === slug)!;
const plan = (slug: string, leaves: string[]) =>
  planSteps(course(slug), (leaf) => leaves.includes(leaf))?.map((s) => s.leaf) ?? null;

test("데이터 없는 단계는 빠지고 순서는 유지된다", () => {
  assert.deepEqual(
    plan("baby", ["services-events-photography", "services-health-obgyn", "services-health-pediatrics"]),
    ["services-health-obgyn", "services-health-pediatrics", "services-events-photography"],
  );
});

test("약한 코스는 공통 단계를 붙여 3단계를 만든다", () => {
  assert.deepEqual(plan("pet", ["services-pets-vets", "services-pets-grooming", "places-cafes", "services-auto-wash"]), [
    "services-pets-vets",
    "services-pets-grooming",
    "places-cafes",
  ]);
});

test("같은 업종을 두 번 붙이지 않는다", () => {
  assert.deepEqual(plan("wedding", ["services-events-photography", "services-beauty-hair", "services-auto-wash"]), [
    "services-events-photography",
    "services-beauty-hair",
    "services-auto-wash",
  ]);
});

test("핵심 단계가 2개 미만이면 코스가 없다", () => {
  // 치과, 소아과, 카페가 있어도 이사의 핵심 단계는 아니다.
  const extras = ["services-health-dental", "services-health-pediatrics", "places-cafes", "services-auto-wash"];
  assert.equal(plan("moving", extras), null);
  assert.equal(plan("moving", ["services-home-cleaning", ...extras]), null);
  assert.equal(plan("moving", ["services-home-cleaning", "services-logistics-moving", ...extras])?.length, 5);
  assert.equal(plan("pet", ["services-pets-vets", "services-events-photography", ...extras]), null);
  for (const c of COURSES) assert.ok(c.steps.filter((s) => s.core).length >= 3, c.name);
});

test("README의 숨긴 코스 목록이 지금 데이터와 같다", () => {
  const regions = readdirSync("data/regions").map(
    (f) => JSON.parse(readFileSync(`data/regions/${f}`, "utf8")) as RegionData,
  );
  const readme = readFileSync("README.md", "utf8");
  for (const c of COURSES) {
    const hidden = groupBySido(regions)
      .flatMap((g) => g.regions)
      .filter((r) => !planSteps(c, (leaf) => leaf in r.leaves))
      .map(displayName);
    const line = `| ${c.name} | ${hidden.length} | ${hidden.join(", ")} |`;
    assert.ok(readme.includes(line), `README에 이 줄이 있어야 합니다:\n${line}`);
  }
});

const result: ApiResult = {
  question: { slug: "places-cafes--x", text: "카페 추천해 줘" },
  week_start: "2026-12-20",
  models: [
    { model_id: "a" },
    { model_id: "b" },
  ],
  cells_4w: {
    from_week: "2026-11-29",
    to_week: "2026-12-20",
    cells: [
      { entity_id: "1", model_id: "a", mentions: 1 },
      { entity_id: "1", model_id: "retired", mentions: 9 },
      { entity_id: "2", model_id: "a", mentions: 2 },
      { entity_id: "2", model_id: "b", mentions: 1 },
      { entity_id: "3", model_id: "a", mentions: 0 },
    ],
  },
  entities: [
    { id: "1", slug: "one", name: "하나" },
    { id: "2", slug: "two", name: "둘" },
    { id: "3", slug: "three", name: "셋" },
  ],
};

test("지금 측정 중인 AI의 언급만 세고 많은 순으로 고른다", () => {
  const { businesses } = summarize(result);
  assert.deepEqual(businesses.map((b) => [b.name, b.mentions, b.aiCount]), [
    ["둘", 3, 2],
    ["하나", 1, 1],
  ]);
  assert.equal(evidence(businesses[0]), "AI 2곳이 최근 4주에 3번 언급");
});

test("업체가 아닌 이름은 빠지고 다음 후보가 올라온다", () => {
  const entities = result.entities.map((e) => (e.id === "2" ? { ...e, name: "숨고" } : e));
  assert.deepEqual(summarize({ ...result, entities }).businesses.map((b) => b.name), ["하나"]);
});

test("앱·플랫폼·공공 서비스는 걸러지고, 이름이 비슷한 업체는 남는다", () => {
  for (const name of ["똑닥 앱", "숨고", "미소 (Miso)", "네이버 부동산", "아정당", "아정당 크린", "아정당이사", "오늘의집 인테리어", "전남아이톡 (전라남도 출산·육아 종합 플랫폼)", "아이사랑 포털", "구미시 육아종합지원센터", "서울형 산후조리경비 지원", "해운대구청", "래미안 원베일리"])
    assert.equal(isNotAPlace(name), true, name);
  for (const name of ["헤어똑닥 의정부점", "미소애견미용실", "꼼꼼미소", "을지다방", "아이사랑병원", "아이사랑산후조리원", "원주시청어린이집", "세차의고수 시흥시청점", "아정당 이삿짐센터 구룡 6호점", "오늘의집인테리어 목동라운지", "서초구립 서초그랑자이어린이집"])
    assert.equal(isNotAPlace(name), false, name);
});

test("이름이 겹치는 구에는 도시를 붙이고 시도별로 묶는다", () => {
  const r = (fullName: string) => ({ fullName, name: fullName.split(" ").slice(1).join(" ") || fullName });
  assert.deepEqual(["광주광역시 서구", "부산광역시", "제주특별자치도", "경기도 안양시 동안구", "전북특별자치도 전주시"].map((n) => displayName(r(n))), ["광주 서구", "부산", "제주", "안양시 동안구", "전주시"]);
  assert.deepEqual(
    groupBySido([r("경상남도 김해시"), r("부산광역시 해운대구"), r("부산광역시"), r("서울특별시 중구")]).map((g) => [g.sido, g.regions.map((x) => x.name)]),
    [["서울", ["중구"]], ["부산", ["부산광역시", "해운대구"]], ["경남", ["김해시"]]],
  );
});

test("지도 검색어는 괄호를 빼고 이름에 없는 동네만 붙인다", () => {
  assert.equal(mapQuery("수원시", "수원 코리아부동산"), "수원 코리아부동산");
  assert.equal(mapQuery("강릉시", "벨리시모웨딩컨벤션 (강릉)"), "강릉시 벨리시모웨딩컨벤션");
  assert.equal(mapQuery("광주 서구", "광주 한빛의원"), "서구 광주 한빛의원");
  assert.equal(mapQuery("수원시", "모태안 / 럭스엘리시아 산후조리원"), "수원시 모태안");
  assert.equal(naverMapUrl("가 나/다"), "https://map.naver.com/p/search/%EA%B0%80%20%EB%82%98%2F%EB%8B%A4");
  assert.ok(kakaoMapUrl("가").startsWith("https://map.kakao.com/link/search/%"));
});

test("고른 업체를 번호 붙은 글로 옮긴다", () => {
  assert.equal(
    courseText("수원시 이사 코스", [{ label: "부동산", name: "수원 코리아부동산" }, { label: "인테리어", name: "신영인테리어" }]),
    "수원시 이사 코스\n1. 부동산: 수원 코리아부동산\n2. 인테리어: 신영인테리어",
  );
});

test("지역은 시도 줄임말과 띄어쓰기 없이도 찾는다", () => {
  const suwon = { name: "수원시", fullName: "경기도 수원시" };
  for (const q of ["수원", "경기 수원", "경기도수원시", " 수원시 "]) assert.ok(matchesRegion(suwon, q), q);
  assert.ok(!matchesRegion(suwon, "강남"));
});

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { askText } from "../lib/ask.ts";
import { CHECKS, checkOf, countChecks, purposeOf } from "../lib/checks.ts";
import { findChanges } from "../lib/changes.ts";
import { ALL_LEAVES, COMMON_STEPS, COURSES, findStep, inOrder, planSteps } from "../lib/courses.ts";
import { benchmark, contrast, extremes, findFacts, standout, standoutText } from "../lib/facts.ts";
import { difference } from "../lib/between.ts";
import { nationwide, QUESTION } from "../lib/tally.ts";
import { compareHash, readHash } from "../lib/share.ts";
import { CENTERS, nearest } from "../lib/nearest.ts";
import { legText, pickSpot, readStops, shortestOrder } from "../lib/route.ts";
import { readEvent } from "../lib/events.ts";
import { guessDay, pageOf, todoOf } from "../lib/todo.ts";
import { countDone, nextAction, progressOf, type Progress } from "../lib/progress.ts";
import { guidesFor, thumbnailUrl, youtubeSearchUrl } from "../lib/guides.ts";
import { evidence, nextWeek, questionUrl, summarize, type Business, type ApiResult, type LeafData, type RegionData } from "../lib/genrank.ts";
import { isNotAPlace } from "../lib/not-a-place.ts";
import { displayName, groupBySido, matchesRegion, searchRegions } from "../lib/regions.ts";
import { addDays, addMonths, calendarFile, dday, daysUntil, dueDay, dueLabel, dueText, isDay, koreanDay, lastSundays } from "../lib/schedule.ts";
import { decodeShared, encodeShared, sameShared } from "../lib/together.ts";
import { courseJsonLd } from "../lib/structured.ts";
import { courseText, kakaoMapUrl, mapQuery, naverMapUrl, wrapText } from "../lib/share.ts";

const course = (slug: string) => COURSES.find((c) => c.slug === slug)!;
const plan = (slug: string, leaves: string[]) =>
  planSteps(course(slug), (leaf) => leaves.includes(leaf))?.map((s) => s.leaf) ?? null;

test("데이터 없는 단계는 빠지고 순서는 유지된다", () => {
  assert.deepEqual(
    plan("baby", ["services-events-photography", "services-health-obgyn", "services-health-pediatrics"]),
    ["services-health-obgyn", "services-health-pediatrics", "services-events-photography"],
  );
});

test("약한 코스는 공통 단계를 붙여 3단계를 만들고 마감 순서로 놓는다", () => {
  assert.deepEqual(plan("pet", ["services-pets-vets", "services-pets-grooming", "places-cafes", "services-auto-wash"]), [
    "services-pets-vets",
    "places-cafes",
    "services-pets-grooming",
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
      { entity_id: "1", model_id: "a", trials: 4, mentions: 1 },
      { entity_id: "1", model_id: "retired", trials: 9, mentions: 9 },
      { entity_id: "2", model_id: "a", trials: 4, mentions: 2 },
      { entity_id: "2", model_id: "b", trials: 4, mentions: 1 },
      { entity_id: "3", model_id: "a", trials: 4, mentions: 0 },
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
  assert.equal(evidence(businesses[0]), "AI 서비스 2종이 최근 4주에 3번 언급");
  const { asked, panel, named } = summarize(result);
  assert.deepEqual({ asked, panel, named }, { asked: 8, panel: 2, named: 2 });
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

test("공유 이미지의 긴 이름은 띄어쓰기에서 줄을 나눈다", () => {
  const fits = (max: number) => (part: string) => part.length <= max;
  assert.deepEqual(wrapText("수원 코리아부동산 본점", fits(8)), ["수원", "코리아부동산", "본점"]);
  assert.deepEqual(wrapText("아주긴한낱말이름 끝", fits(5)), ["아주긴한낱", "말이름 끝"]);
  assert.deepEqual(wrapText("짧다", fits(5)), ["짧다"]);
});

test("지역은 시도 줄임말과 띄어쓰기 없이도 찾는다", () => {
  const suwon = { name: "수원시", fullName: "경기도 수원시" };
  for (const q of ["수원", "경기 수원", "경기도수원시", " 수원시 "]) assert.ok(matchesRegion(suwon, q), q);
  assert.ok(!matchesRegion(suwon, "강남"));
});

const leaf = (asked: number, mentions: number[], week = "2026-12-27", aiCount = 3): LeafData => ({
  question: "질문",
  week,
  fromWeek: week,
  toWeek: week,
  asked,
  panel: 6,
  named: 40,
  businesses: mentions.map((m, i) => ({ name: `업체${i}`, slug: `s${i}`, mentions: m, aiCount })),
});

test("언급 횟수는 저장본에서도 물은 횟수를 넘지 않는다", () => {
  for (const f of readdirSync("data/regions")) {
    const region = JSON.parse(readFileSync(`data/regions/${f}`, "utf8")) as RegionData;
    for (const [id, d] of Object.entries(region.leaves)) {
      assert.ok(d.asked > 0 && d.panel > 0, `${f} ${id}`);
      for (const b of d.businesses) assert.ok(b.mentions <= d.asked && b.aiCount <= d.panel, `${f} ${id} ${b.name}`);
    }
  }
});

test("숨은 사실은 측정된 횟수와 측정 주를 근거로 단다", () => {
  const typical = benchmark(Array.from({ length: 11 }, () => leaf(24, [10], "2026-12-27")));
  assert.equal(benchmark([leaf(24, [10])]), null, "비교할 지역이 적으면 말하지 않는다");
  const steps = [
    { leaf: "a", label: "가", data: leaf(24, [23, 5], "2026-12-27", 6), previous: { week: "2026-12-20", slugs: ["s0"] } },
    { leaf: "b", label: "나", data: leaf(24, [6]), previous: { week: "2026-12-27", slugs: [] } },
    { leaf: "c", label: "다", data: leaf(24, []) },
  ];
  const facts = findFacts(steps, () => typical);
  assert.deepEqual(facts.map((f) => [f.links.map((l) => l.leaf).join(), f.basis]), [
    ["a", "언급 23번 / 질문 24번 · 다른 지역 11곳의 중간값 10번"],
    ["b", "언급 6번 / 질문 24번 · 다른 지역 11곳의 중간값 10번"],
    ["a", "업체0 23번 언급 · AI 서비스 6종 중 6종"],
    ["a", "업체1 5번 언급 · 단계마다 후보 3곳 비교"],
  ]);
  assert.match(facts[0].detail, /보통 10번이라 13번 더 많아요. AI 서비스 6종이 모두/);
  assert.match(facts[1].detail, /보통 10번이라 4번 적어요/);
  assert.deepEqual(findFacts([steps[2]], () => typical), []);
  const older = benchmark(Array.from({ length: 11 }, () => leaf(24, [10], "2026-12-20")));
  assert.ok(findFacts(steps, () => older).every((f) => !/다른 지역/.test(f.basis + f.detail)), "기준일이 다른 중간값은 쓰지 않는다");
});

test("홈의 대표 사실은 같은 주에 같은 질문을 한 두 동네만 견준다", () => {
  const at = (region: string, place: string, top: number, week = "2026-12-27", asked = 24) => ({ region, data: { ...leaf(asked, [top], week), question: `${place} 인테리어 업체 추천해 줘` } });
  const [high, low] = [at("a", "일산", 22), at("b", "종로", 5)];
  const typical = benchmark(Array.from({ length: 11 }, () => leaf(24, [14], "2026-12-27")));
  const found = contrast("x", high, low, typical)!;
  assert.equal(found.topic, "인테리어 업체");
  assert.deepEqual([found.high.place, found.high.top.mentions, found.low.place, found.low.top.mentions], ["일산", 22, "종로", 5]);
  assert.deepEqual(found.usual, { regions: 11, mentions: 14 });
  assert.equal(contrast("x", high, low, { ...typical!, week: "2026-12-20" })!.usual, null, "기준일이 다른 중간값은 쓰지 않는다");
  assert.equal(contrast("x", high, at("b", "종로", 5, "2026-12-20"), null), null, "측정 주가 다르면 견주지 않는다");
  assert.equal(contrast("x", high, at("b", "종로", 5, "2026-12-27", 20), null), null, "물은 횟수가 다르면 견주지 않는다");
  assert.equal(contrast("x", high, at("b", "종로", 18), null), null, "차이가 뚜렷하지 않으면 올리지 않는다");
  const many = Array.from({ length: 11 }, (_, i) => at(`r${i}`, "곳", 5 + i));
  assert.deepEqual([extremes(many)!.high.region, extremes(many)!.low.region], ["r10", "r0"]);
  assert.equal(extremes(many.slice(0, 5)), null);
  const tied = [at("chuncheon", "춘천", 22), at("seoul-jongno", "종로", 22), ...many.slice(1), at("seoul-mapo", "마포", 3)].map((r, i) => (i < 2 ? { ...r, data: leaf(24, [24]) } : r));
  assert.equal(extremes(tied)!.high.region, "seoul-jongno", "횟수가 같으면 같은 시·도의 동네끼리 견준다");
});

test("공유 그림의 비교는 다른 지역과 차이가 가장 큰 단계를 고른다", () => {
  const data = (mentions: number) => ({ question: "", week: "2026-12-20", fromWeek: "", toWeek: "", asked: 24, panel: 6, named: 5, businesses: [{ name: "가", slug: "a", mentions, aiCount: 3 }] });
  const steps = [{ leaf: "x", label: "사진", data: data(13) }, { leaf: "y", label: "부케", data: data(4) }];
  const s = standout(steps, () => ({ regions: 60, typical: 0.5, week: "2026-12-20" }))!;
  assert.deepEqual([s.label, s.mentions, s.usual?.mentions], ["부케", 4, 12]);
  assert.equal(standoutText(s).title, "부케, AI에게 24번 물었더니");
  for (const others of [() => null, () => ({ regions: 60, typical: 0.5, week: "2026-12-13" })]) {
    const alone = standout(steps, others)!;
    assert.deepEqual([alone.label, alone.usual, standoutText(alone).bars.length], ["사진", null, 1], "같은 기준일의 다른 지역이 없으면 답이 가장 모인 단계만 보인다");
  }
  assert.equal(standoutText({ ...s, week: "2026-12-27" }).bars.length, 1, "예전에 저장한 비교도 기준일이 다르면 뺀다");
});

test("새로 들어온 업체는 더 새로운 측정이 있는 단계만 비교한다", () => {
  const step = (id: string, week: string, slugs: string[]) => ({ leaf: id, label: id, week, previous: null, businesses: slugs.map((slug) => ({ slug, name: slug, mentions: 1, aiCount: 1 })) });
  const steps = [step("a", "2026-12-27", ["x", "y"]), step("b", "2026-12-20", ["z"]), step("c", "2026-12-27", ["w"])];
  const found = findChanges(steps, { a: { week: "2026-12-20", slugs: ["x"] }, b: { week: "2026-12-20", slugs: [] } });
  assert.deepEqual([found.added.map((x) => x.slug), found.compared, found.same, found.since], [["y"], 1, 1, "2026-12-20"]);
  // 저장본으로 바뀌어 지금 보는 측정이 더 오래됐으면 비교하지 않는다.
  assert.equal(findChanges([steps[1]], { b: { week: "2026-12-27", slugs: [] } }).compared, 0);
});

test("이벤트 날짜에서 권장 날짜를 거꾸로 계산한다", () => {
  assert.equal(addDays("2027-03-01", -1), "2027-02-28");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.deepEqual([dday(-180), dday(14), dday(0)], ["D-180", "D+14", "당일"]);
  assert.equal(koreanDay("2027-06-12"), "2027년 6월 12일 (토)");
  assert.equal(daysUntil("2027-01-01", "2026-12-28"), 4);
  assert.deepEqual(["2027-02-30", "2027-2-3", "", undefined, "2027-02-28"].map(isDay), [false, false, false, false, true]);
  for (const s of [...COURSES.flatMap((c) => c.steps), ...COMMON_STEPS]) assert.ok(isDay(dueDay("2027-03-31", s.due)), s.label);
  assert.deepEqual([addMonths("2027-08-31", -6), addMonths("2027-01-31", -1), addMonths("2027-12-31", 2)], ["2027-02-28", "2026-12-31", "2028-02-29"]);
  assert.deepEqual([{ months: -6 }, -14, 3, 49, 0].map(dueLabel), ["6개월 전", "2주 전", "3일 뒤", "7주 뒤", "당일"]);
});

test("결혼은 웨딩홀 6개월 전, 사진 3개월 전이 마감이다", () => {
  const by = (leaf: string) => dueText("2027-10-16", findStep("wedding", leaf)!.due);
  assert.equal(by("services-events-wedding"), "2027년 4월 16일 (금)까지");
  assert.equal(by("services-events-photography"), "2027년 7월 16일 (금)까지");
  assert.equal(findStep("pet", "services-auto-wash")?.label, "세차", "공통 단계도 찾는다");
  assert.equal(dueText("2027-10-16", 14), "2027년 10월 30일 (토)");
});

test("단계 번호와 날짜순 일정의 순서가 같다", () => {
  for (const c of COURSES)
    for (const has of [() => true, (leaf: string) => c.steps.some((s) => s.core && s.leaf === leaf), (leaf: string) => leaf !== c.steps[1].leaf])
      for (const date of ["2027-02-28", "2027-03-31", "2027-10-16", "2028-01-31"]) {
        const days = planSteps(c, has)!.map((s) => dueDay(date, s.due));
        assert.deepEqual(days, [...days].sort(), `${c.name} ${date}`);
      }
  assert.deepEqual(inOrder("wedding", ["services-beauty-hair", "services-events-florists", "services-events-wedding"]), ["services-events-wedding", "services-events-florists", "services-beauty-hair"]);
});

test("오늘 할 일은 안 고른 단계를 마감일로 나눈다", () => {
  const course = (date?: string, picks = {}) => ({ regionName: "수원시", courseName: "결혼", steps: ["services-events-wedding", "services-events-photography", "services-beauty-hair"], date, savedPicks: picks });
  const leaves = (list: { leaf: string }[]) => list.map((t) => t.leaf);
  const t = todoOf([["gg-suwon/wedding", course("2027-04-05")], ["gg-guri/wedding", course()]], "2027-01-05");
  assert.deepEqual([leaves(t.past), leaves(t.today), leaves(t.soon), t.next?.leaf, t.undated.length], [["services-events-wedding"], ["services-events-photography"], [], "services-beauty-hair", 1]);
  assert.deepEqual(leaves(todoOf([["gg-suwon/wedding", course("2027-04-05")]], "2026-12-29").soon), ["services-events-photography"]);
  const hall = { "services-events-wedding": { slug: "a", name: "가나홀" } };
  const past = (progress?: Progress) => todoOf([["gg-suwon/wedding", { ...course("2027-04-05", hall), ...(progress && { progress: { "services-events-wedding": progress } }) }]], "2027-01-05").past.map((t) => t.text);
  assert.deepEqual(past(), ["가나홀에 문의하기"], "고른 뒤에는 문의가 남는다");
  assert.deepEqual(past({ slug: "a", state: "asked", at: "2027-01-02" }), ["가나홀 예약하기"]);
  assert.deepEqual(past({ slug: "a", state: "done" }), [], "예약하면 할 일에서 빠진다");
  assert.deepEqual(past({ slug: "b", state: "done" }), ["가나홀에 문의하기"], "다른 업체의 기록은 쓰지 않는다");
  assert.equal(todoOf([["gg-suwon/wedding", course("2026-01-01")]], "2027-01-05").past.length, 0, "오래 지난 코스는 알리지 않는다");
});

const town = (slug: string, top: number, week = "2026-12-27", name = slug): RegionData => ({ slug, name, fullName: `시도 ${name}`, collectedAt: "", leaves: { [QUESTION]: leaf(24, [top], week) } });

test("전국 집계는 저장본의 시·구를 세고, 가장 많이 나온 곳도 절반이 안 되면 갈린 것이다", () => {
  const towns = [...Array.from({ length: 9 }, (_, i) => town(`r${i}`, 12)), town("r9", 11)];
  const city = { ...town("busan", 5), name: "부산광역시", fullName: "부산광역시" };
  const none: RegionData = { ...town("r10", 3), leaves: {} };
  const found = nationwide([...towns, city, none])!;
  assert.deepEqual([found.regions, found.split], [10, 1], "절반이면 갈린 것이 아니다");
  assert.deepEqual(found.withWide, { regions: 11, split: 2 }, "시·도 전체는 따로 센다");
  assert.deepEqual(found.unmeasured, ["시도 r10"]);
  assert.equal(nationwide(towns.slice(1)), null, "동네가 적으면 세지 않는다");
});

test("동네마다 측정 주가 달라도 세고 기간을 알려 준다", () => {
  const towns = Array.from({ length: 10 }, (_, i) => town(`r${i}`, 5, i ? "2026-12-27" : "2026-12-20"));
  const found = nationwide(towns)!;
  assert.deepEqual([found.split, found.fromWeek, found.toWeek], [10, "2026-12-20", "2026-12-27"]);
});

test("공개한 집계 파일은 저장본을 다시 센 결과와 같다", () => {
  const dir = new URL("../data/regions/", import.meta.url);
  const all = readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as RegionData);
  assert.deepEqual(JSON.parse(readFileSync(new URL("../data/tally.json", import.meta.url), "utf8")), nationwide(all), "npm run tally를 다시 돌리세요");
});

test("다음 측정은 한국 시간으로 다음 일요일이다", () => {
  assert.equal(nextWeek(Date.parse("2026-12-31T09:00:00Z")), "2027-01-03");
  assert.equal(nextWeek(Date.parse("2027-01-02T15:00:00Z")), "2027-01-10", "한국은 이미 일요일");
});

test("미리 적어 두는 날짜는 어느 이벤트에서도 지난 일을 만들지 않는다", () => {
  for (const now of ["2026-12-30", "2027-01-02", "2027-01-31", "2027-08-31"])
    for (const c of COURSES) {
      const steps = c.steps.map((s) => s.leaf);
      const date = guessDay(c.slug, steps, now);
      const first = steps.map((leaf) => dueDay(date, findStep(c.slug, leaf)!.due)).sort()[0];
      assert.ok(daysUntil(first, now) >= 10 && daysUntil(first, now) <= 17, `${c.name} ${now}: 첫 할 일 ${first}`);
    }
});

test("수첩 첫 장은 여유 있는 날짜를 미리 적고 가장 가까운 마감을 고른다", () => {
  const saved = { regionName: "수원시", courseName: "결혼", steps: course("wedding").steps.map((s) => s.leaf) };
  const blank = pageOf("gg-suwon/wedding", saved, "2026-12-30");
  assert.deepEqual([blank.date, blank.guessed, blank.rows.length], ["2027-07-13", true, 7]);
  const page = pageOf("gg-suwon/wedding", { ...saved, date: "2027-04-10" }, "2026-12-30");
  assert.deepEqual([page.guessed, page.next?.leaf, page.next?.day], [false, "services-events-photography", "2027-01-10"]);
  const past = pageOf("gg-suwon/wedding", { ...saved, date: "2026-12-01" }, "2026-12-30");
  assert.deepEqual([past.late.length, past.next], [7, null], "지난 일은 따로 모으고, 앞으로 올 마감이 없으면 가장 가까운 마감도 없다");
  assert.deepEqual(page.late.map((r) => r.leaf), ["services-events-wedding"], "기한이 지난 미완료 항목");
  const picks = Object.fromEntries(saved.steps.map((leaf) => [leaf, { slug: "a", name: "가" }]));
  const progress = Object.fromEntries(saved.steps.map((leaf) => [leaf, { slug: "a", state: "done" as const }]));
  assert.equal(pageOf("gg-suwon/wedding", { ...saved, date: "2027-04-10", savedPicks: picks, progress }, "2026-12-30").next, null);
});

test("문의 질문은 모든 단계에 있고 업체 이름으로 시작한다", () => {
  for (const leaf of ALL_LEAVES) {
    const lines = askText("파티움하우스 수원", leaf)?.split("\n") ?? [];
    assert.equal(lines[0], "안녕하세요. 파티움하우스 수원에 문의드립니다.", leaf);
    assert.equal(lines.filter((l) => /^\d\. .+\?$/.test(l) || /^\d\. .+\? .+\?$/.test(l)).length, 3, leaf);
  }
  assert.equal(askText("업체", "없는-단계"), null);
});

test("확인 결과의 업체는 저장본에 있고, 확인했다고 적은 것에는 출처가 있다", () => {
  const dir = new URL("../data/regions/", import.meta.url);
  const all = readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as RegionData);
  for (const c of CHECKS) {
    assert.ok(all.some((r) => r.leaves[c.leaf]?.businesses.some((b) => b.slug === c.slug)), c.slug);
    if (c.status !== "unchecked") assert.ok(c.sources.length > 0, c.slug);
    assert.ok(purposeOf("wedding", c.leaf), c.leaf);
  }
  for (const step of course("wedding").steps) {
    const found = all.flatMap((r) => (r.name === r.fullName ? [] : (r.leaves[step.leaf]?.businesses.slice(0, 1) ?? [])));
    const most = Math.max(...found.map((b) => b.mentions));
    for (const b of found.filter((x) => x.mentions === most)) assert.ok(CHECKS.some((c) => c.slug === b.slug && c.leaf === step.leaf), `${step.label} 최다 언급 ${b.name}의 확인이 없습니다`);
  }
  assert.equal(checkOf("없는-업체", "services-events-wedding").status, "unchecked");
});

test("전화로 물어볼 질문은 확인 결과에 따라 다르고, 확인 안 된 것을 안 한다고 쓰지 않는다", () => {
  const first = (status: "confirmed" | "not_found" | "unchecked") => askText("업체", "services-events-photography", { purpose: "웨딩 촬영", status })!.split("\n")[2];
  assert.equal(new Set([first("confirmed"), first("not_found"), first("unchecked")]).size, 3);
  assert.match(first("not_found"), /찾지 못했/);
  for (const status of ["confirmed", "not_found", "unchecked"] as const) assert.doesNotMatch(first(status), /안 (하|해)|않으시|불가/);
  assert.equal(purposeOf("moving", "services-events-photography"), undefined, "결혼 코스에서만 웨딩을 묻는다");
});

test("코스의 구조화 데이터에 HowTo와 ItemList가 있다", () => {
  const b = (slug: string) => ({ slug, name: slug.toUpperCase(), mentions: 5, aiCount: 2 }) as Business;
  const steps = [["s1", "a", "b"], ["s2", "a", "c"]].map(([leaf, ...slugs]) => ({ leaf, label: leaf, task: "할 일", data: { businesses: slugs.map(b) } }));
  const input = { siteName: "사이트", siteUrl: "https://x.test", region: { slug: "gg-suwon", label: "수원시" }, isKnown: (slug: string) => slug !== "c" };
  const [howTo, list] = courseJsonLd({ ...input, course: { slug: "wedding", name: "결혼", steps } }) as Record<string, any>[];
  assert.deepEqual([howTo["@type"], howTo.step.length, howTo.step[1].url], ["HowTo", 2, "https://x.test/gg-suwon/wedding#s2"]);
  assert.deepEqual([list["@type"], list.numberOfItems], ["ItemList", 3]);
  assert.deepEqual(list.itemListElement.map((i: any) => [i.position, i.url]), [[1, "https://x.test/place/a"], [2, "https://x.test/place/b"], [3, "https://x.test/place/c?step=s2"]]);
  const empty = courseJsonLd({ ...input, course: { slug: "wedding", name: "결혼", steps: steps.map((s) => ({ ...s, data: { businesses: [] } })) } });
  assert.deepEqual(empty.map((x) => x["@type"]), ["HowTo", "BreadcrumbList"], "후보가 없으면 빈 목록을 만들지 않는다");
});

test("함께 준비하기 링크는 고른 업체, 날짜, 비교 목록을 그대로 되살린다", async () => {
  const region: RegionData = JSON.parse(readFileSync("data/regions/gg-suwon.json", "utf8"));
  const steps = course("wedding").steps.filter((s) => region.leaves[s.leaf]);
  const shared = {
    date: "2027-04-02",
    picks: Object.fromEntries(steps.map((s) => [s.leaf, { slug: region.leaves[s.leaf].businesses[0].slug, name: region.leaves[s.leaf].businesses[0].name }])),
    compare: Object.fromEntries(steps.map((s) => [s.leaf, region.leaves[s.leaf].businesses.map((b) => b.slug)])),
  };
  const code = await encodeShared(shared);
  assert.match(code, /^[\w-]+$/);
  assert.ok(code.length < 2000, `모든 단계를 채워도 짧아야 한다: ${code.length}`);
  assert.deepEqual(await decodeShared(code), shared);
  assert.ok(sameShared(shared, { ...shared, picks: Object.fromEntries(Object.entries(shared.picks).reverse()) }), "고른 순서는 상관없다");
  assert.deepEqual(await decodeShared(await encodeShared({ picks: {}, compare: { a: [] } })), { picks: {}, date: undefined, compare: {} });
});

test("잘렸거나 고친 링크는 읽지 않는다", async () => {
  const code = await encodeShared({ date: "2027-04-02", picks: { a: { slug: "s", name: "이름" } }, compare: {} });
  for (const bad of ["", "가나다", code.slice(0, -6), "A".repeat(20_000), "AAAA"]) assert.equal(await decodeShared(bad), null, bad.slice(0, 20));
  const wrong = await encodeShared({ date: "0002-13-40", picks: { a: { slug: "", name: "이름" } }, compare: { a: ["1", "2", "3", "4"] } });
  assert.deepEqual(await decodeShared(wrong), { picks: {}, date: undefined, compare: { a: ["1", "2", "3"] } });
});

test("이름을 치는 중에도 동네를 좁힌다", () => {
  const list = [{ name: "수원시", fullName: "경기도 수원시" }, { name: "송파구", fullName: "서울특별시 송파구" }, { name: "강남구", fullName: "서울특별시 강남구" }];
  const names = (q: string) => searchRegions(list, q).map((r) => r.name);
  for (const typed of ["수", "수우", "수워", "수원", "경기 수원", "ㄱㄱㄷㅅㅇ"]) assert.deepEqual(names(typed), ["수원시"], typed);
  assert.deepEqual(names("송ㅍ"), ["송파구"]);
  assert.deepEqual(names("서울"), ["송파구", "강남구"]);
  assert.deepEqual(names("없는곳"), []);
});

test("내 위치에서 가장 가까운 동네를 고른다", () => {
  const slugs = readdirSync("data/regions").map((f) => f.replace(".json", ""));
  assert.deepEqual(slugs.filter((s) => !CENTERS[s]), [], "좌표가 빠진 동네");
  assert.equal(nearest(slugs, [37.5133, 127.1001])?.slug, "seoul-songpa", "잠실역");
  assert.equal(nearest(slugs, [37.266, 127.0])?.slug, "gg-suwon", "수원역");
  assert.equal(nearest([], [37, 127]), null);
});

test("모든 단계에 대표 그림이 있다", () => {
  const art = readFileSync("components/StepArt.tsx", "utf8");
  assert.deepEqual(ALL_LEAVES.filter((leaf) => !art.includes(`"${leaf}": `)), []);
});

test("사용 통계는 정해 둔 값만 받는다", () => {
  const ok = { event: "place_pick", visit: "0b0e7a5e-1f2a-4c3d-8e9f-001122334455", region: "gg-suwon", course: "wedding", step: "places-cafes" };
  assert.deepEqual(readEvent({ ...ok, name: "어떤 업체", memo: "메모", lat: 37.2 }), ok, "모르는 값은 버린다");
  for (const bad of [null, "x", { ...ok, event: "login" }, { ...ok, visit: "luke" }, { ...ok, region: "수원" }, { ...ok, step: "메모" }, { ...ok, kind: "sms" }]) assert.equal(readEvent(bad), null);
});

test("고른 업체를 가장 짧게 도는 순서로 잇는다", () => {
  assert.deepEqual(shortestOrder([[37.0, 127], [37.3, 127], [37.1, 127], [37.2, 127]]), [0, 2, 3, 1]);
  assert.deepEqual(shortestOrder([[37.2, 127], [37.0, 127], [37.1, 127]]), [0, 2, 1]);
  assert.deepEqual(shortestOrder([]), []);
  assert.equal(legText({ meters: 3044, minutes: 15 }), "차로 15분, 3.0km");
  assert.equal(legText({ meters: 640, minutes: 3 }), "차로 3분, 640m");
});

test("이름과 동네가 확실히 맞는 업체만 위치로 쓴다", () => {
  const at = (title: string, address: string) => ({ title, address, point: [37, 127] as [number, number] });
  const suwon = "경기도 수원시";
  assert.equal(pickSpot([at("다른 곳", "경기도 수원시 팔달구"), at("<b>가나</b> 웨딩홀", "경기도 수원시 권선구")], "가나웨딩홀 (수원)", suwon)?.address, "경기도 수원시 권선구");
  assert.equal(pickSpot([at("가나웨딩홀", "서울특별시 송파구")], "가나웨딩홀", suwon), null, "다른 동네");
  assert.equal(pickSpot([at("가나웨딩홀 1호점", "경기도 수원시 팔달구"), at("가나웨딩홀 2호점", "경기도 수원시 권선구")], "가나웨딩홀", suwon), null, "어느 지점인지 모른다");
});

test("동선 요청은 모양이 맞는 것만 받는다", () => {
  const stops = [{ leaf: "a", slug: "x" }, { leaf: "b", slug: "y", address: " 효원로 241 " }];
  assert.deepEqual(readStops({ region: "gg-suwon", stops }), { region: "gg-suwon", stops: [stops[0], { leaf: "b", slug: "y", address: "효원로 241" }] });
  for (const bad of [null, { region: "gg-suwon", stops: [stops[0]] }, { region: "gg-suwon", stops: [stops[0], stops[0]] }, { region: "gg-suwon", stops: [stops[0], { leaf: "b", slug: "y", address: "가".repeat(200) }] }]) assert.equal(readStops(bad), null);
});

test("두 동네의 차이를 문장으로 만든다", () => {
  const side = (place: string, name: string, mentions: number, week = "2026-12-20") => ({
    label: `${place}시`,
    data: { question: `${place} 카페 추천해 줘`, week, fromWeek: week, toWeek: week, asked: 24, panel: 6, named: 9, businesses: [{ slug: name, name, mentions, aiCount: 3 }] } as LeafData,
  });
  const step = { leaf: "places-cafes", label: "동네 카페" };
  const scattered = difference(step, side("수원", "가", 14), side("송파", "나", 7))!;
  assert.equal(scattered.title, "동네 카페, 송파에서는 AI마다 다른 곳을 말해요");
  assert.equal(scattered.detail, "24번 물었을 때 가장 많이 나온 곳이 수원은 14번, 송파는 7번 나왔어요. 직접 비교해 보세요.");
  assert.match(difference(step, side("송파", "나", 7), side("수원", "가", 14))!.title, /수원에서는 AI들이 대체로 같은 곳을 말해요/);
  assert.match(difference(step, side("수원", "가", 5), side("송파", "가", 6))!.title, /같은 이름/);
  assert.match(difference(step, side("수원", "가", 13), side("송파", "나", 11))!.title, /비슷해요/);
  assert.equal(difference(step, side("수원", "가", 5), side("송파", "가", 6, "2026-12-27")), null, "기준일이 다르면 견주지 않는다");
});

test("예약이 필요 없는 단계는 한 번에 마친다", () => {
  const cafe = findStep("moving", "places-cafes");
  assert.deepEqual(nextAction(cafe, "가나커피", undefined), { text: "가나커피 들러 보기", state: "done", label: "다녀왔어요" });
  assert.equal(nextAction(cafe, "가나커피", "done"), null);
  assert.equal(progressOf({ x: { slug: "a" } }, "x", undefined), undefined);
  assert.equal(countDone(["x", "y"], { x: { slug: "a" }, y: { slug: "b" } }, { x: { slug: "a", state: "done" }, y: { slug: "c", state: "done" } }), 1);
});

test("측정 주는 일요일로 찾는다", () => {
  assert.deepEqual(lastSundays("2026-12-29"), ["2026-12-27", "2026-12-20"]);
  assert.deepEqual(lastSundays("2027-01-03"), ["2027-01-03", "2026-12-27"]);
});

test("모든 단계에 업체를 고르기 전에 볼 영상이나 검색 링크가 있다", () => {
  for (const c of COURSES) {
    for (const s of [...c.steps, ...COMMON_STEPS]) {
      const guides = guidesFor(c.slug, s.leaf);
      assert.ok(guides.length > 0, `${c.name} ${s.label}`);
      for (const { topic, video } of guides) {
        assert.ok(topic);
        if (video) assert.ok(/^[\w-]{11}$/.test(video.id) && video.channel && video.minutes > 0, topic);
      }
    }
  }
  assert.equal(thumbnailUrl("b9y7HUHJ4bE"), "https://i.ytimg.com/vi/b9y7HUHJ4bE/mqdefault.jpg");
  assert.equal(youtubeSearchUrl("부케 고르는 법"), "https://www.youtube.com/results?search_query=%EB%B6%80%EC%BC%80%20%EA%B3%A0%EB%A5%B4%EB%8A%94%20%EB%B2%95");
});

test("캘린더 파일은 규격의 줄 길이와 특수문자 규칙을 지킨다", () => {
  const file = calendarFile([{ id: "a", day: "2026-12-31", title: "부케, 꽃집; " + "가".repeat(60), note: "첫 줄\n둘째 줄" }], "https://example.com", new Date("2026-12-28T00:00:00Z"));
  for (const line of file.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
  const plain = file.replaceAll("\r\n ", "");
  assert.ok(plain.includes("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101"));
  assert.ok(plain.includes("SUMMARY:부케\\, 꽃집\\; " + "가".repeat(60)));
  assert.ok(plain.includes("DESCRIPTION:첫 줄\\n둘째 줄"));
});

test("단계마다 GenRank.com 질문 페이지로 이어진다", () => {
  assert.equal(questionUrl("services-events-wedding", "gg-suwon"), "https://www.genrank.com/ko-kr/q/services-events-wedding--gg-suwon");
});

test("홈의 비교하기 주소는 그 단계를 열고 비교 창을 띄운다", () => {
  assert.equal(compareHash("photo"), "#photo&compare");
  assert.deepEqual(readHash(compareHash("photo")), { leaf: "photo", compare: true });
  assert.deepEqual(readHash("#photo"), { leaf: "photo", compare: false }, "단계만 적은 예전 주소는 단계만 연다");
  assert.deepEqual(readHash(""), { leaf: "", compare: false });
});

test("시·구 1위 사진관은 모두 웨딩 촬영 확인 결과가 있고, 확인일은 항목의 것을 쓴다", () => {
  const dir = new URL("../data/regions/", import.meta.url);
  const all = readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as RegionData);
  const towns = nationwide(all)!.rows.filter((r) => !r.wide);
  for (const r of towns) assert.ok(checkOf(r.topSlug, QUESTION).looked, `${r.name} ${r.top}의 확인이 없습니다`);
  assert.deepEqual(countChecks(towns.map((r) => r.topSlug), QUESTION), { confirmed: 9, not_found: 43, unchecked: 7 });
  assert.equal(checkOf("벚꽃사진관-탕정점-asan", QUESTION).checkedAt, "2027-01-02");
  assert.equal(checkOf("아모르아트웨딩컨벤션-cheongju", "services-events-wedding").checkedAt, "2026-12-31");
});

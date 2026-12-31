import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { COURSES, planSteps, type CourseDef, type StepDef } from "./courses";
import { difference, placeNames, type Between } from "./between";
import { benchmark, contrast, extremes, findFacts, spreadOf, standout, type Benchmark, type Fact, type Standout } from "./facts";
import type { Business, LeafData, RegionData } from "./genrank";
import type { Comparable } from "./changes";
import { peekLeaves, peekRecent, readLeaves } from "./live";
import { displayName } from "./regions";
import { compareHash, placePath } from "./share";
import { nationwide } from "./tally";

const DIR = join(process.cwd(), "data", "regions");

export type Course = Omit<CourseDef, "steps"> & { steps: (StepDef & { data: LeafData })[] };
/** label: 화면에 쓰는 지역 이름 */
export type RegionCourses = { region: RegionData & { label: string }; courses: Course[] };

function buildCourse(def: CourseDef, region: RegionData): Course | null {
  const steps = planSteps(def, (leaf) => (region.leaves[leaf]?.businesses.length ?? 0) > 0);
  return steps && { ...def, steps: steps.map((s) => ({ ...s, data: region.leaves[s.leaf] })) };
}

let stored: RegionCourses[] | undefined;

/**
 * 저장된 지역 데이터 전부. 어떤 지역과 코스가 있는지 정하고, API를 읽지 못할 때 대신 보여 준다.
 * 배포한 뒤에는 바뀌지 않으므로 한 번만 읽는다. 읽을 수 없는 파일은 건너뛰어 다른 지역까지 멈추지 않게 한다.
 */
export function getRegions(): RegionCourses[] {
  if (stored) return stored;
  let files: string[];
  try {
    files = readdirSync(DIR).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  const regions = files
    .flatMap((file) => {
      try {
        const region = JSON.parse(readFileSync(join(DIR, file), "utf8")) as RegionData;
        const courses = COURSES.flatMap((def) => buildCourse(def, region) ?? []);
        return courses.length > 0 ? [{ region: { ...region, label: displayName(region) }, courses }] : [];
      } catch (error) {
        console.error(`지역 데이터를 읽지 못해 건너뜁니다: ${file}`, error);
        return [];
      }
    })
    .sort((a, b) => a.region.fullName.localeCompare(b.region.fullName, "ko"));
  if (process.env.NODE_ENV === "production") stored = regions;
  return regions;
}

/** API를 부르지 않고 저장본의 코스만 찾는다. */
export function findCourse(regionSlug: string, courseSlug: string) {
  const found = getRegions().find((r) => r.region.slug === regionSlug);
  const course = found?.courses.find((c) => c.slug === courseSlug);
  return found && course ? { region: found.region, course, others: found.courses.filter((c) => c !== course) } : null;
}

/** live: 이번 측정을 API에서 읽었다. previous: 저장본이 더 이전 측정일 때, 그때의 후보. */
export type LiveStep = Course["steps"][number] & { live: boolean; previous: { week: string; slugs: string[] } | null };
export type Status = "live" | "stored";

/** 코스에 필요한 질문만 API에서 읽는다. 하나라도 읽지 못하면 모든 단계를 저장본으로 보여 줘, 한 코스에 기준일이 섞이지 않게 한다. */
export const getCourse = cache(async (regionSlug: string, courseSlug: string) => {
  const found = findCourse(regionSlug, courseSlug);
  if (!found) return null;
  const { region, course, others } = found;
  const fresh = await readLeaves(regionSlug, course.steps.map((s) => s.leaf));
  const status: Status = fresh.size === course.steps.length ? "live" : "stored";
  const steps: LiveStep[] = course.steps.map((s) => {
    const data = fresh.get(s.leaf);
    if (!data || status === "stored") return { ...s, live: false, previous: null };
    const older = s.data.week < data.week;
    return { ...s, data, live: true, previous: older ? { week: s.data.week, slugs: s.data.businesses.map((b) => b.slug) } : null };
  });
  return { region, course: { ...course, steps }, others, status };
});

/** API를 부르지 않고, 이미 읽어 둔 이번 측정으로만 만든 단계별 후보. 읽지 않은 단계가 있으면 코스 화면처럼 모두 저장본의 후보다. */
export async function peekCourse(regionSlug: string, courseSlug: string): Promise<(Comparable & { live: boolean })[] | null> {
  const found = findCourse(regionSlug, courseSlug);
  if (!found) return null;
  const { steps } = found.course;
  const read = await peekLeaves(regionSlug, steps.map((s) => s.leaf));
  const fresh = read.size === steps.length ? read : new Map<string, LeafData>();
  return steps.map((s) => {
    const data = fresh.get(s.leaf) ?? s.data;
    const previous = s.data.week < data.week ? { week: s.data.week, slugs: s.data.businesses.map((b) => b.slug) } : null;
    return { live: fresh.has(s.leaf), leaf: s.leaf, label: s.label, week: data.week, businesses: data.businesses.map(({ slug, name }) => ({ slug, name })), previous };
  });
}

const benchmarks = new Map<string, Benchmark | null>();

/** 같은 질문을 한 다른 지역들의 저장본 */
function othersOf(regionSlug: string, leaf: string): Benchmark | null {
  const id = `${regionSlug}/${leaf}`;
  if (!benchmarks.has(id)) {
    const others = getRegions().filter((r) => r.region.slug !== regionSlug);
    benchmarks.set(id, benchmark(others.flatMap((r) => r.region.leaves[leaf] ?? [])));
  }
  return benchmarks.get(id)!;
}

export const getFacts = (regionSlug: string, steps: LiveStep[]): Fact[] => findFacts(steps, (leaf) => othersOf(regionSlug, leaf));

/** 공유하는 그림에 넣는 비교 */
export const getStandout = (regionSlug: string, steps: Course["steps"]): Standout | null => standout(steps, (leaf) => othersOf(regionSlug, leaf));

/**
 * 링크 미리보기 그림에 넣는 비교. 화면이 이미 읽어 둔 측정을 써서 화면과 측정 주가 같다. API는 부르지 않는다.
 * complete: 모든 단계를 읽어 두었다. 아니면 모두 저장본으로 그리고, 그림을 오래 캐시하지 않는다.
 */
export async function peekStandout(regionSlug: string, steps: Course["steps"]) {
  const read = await peekRecent(regionSlug, steps.map((s) => s.leaf));
  const complete = read.size === steps.length;
  const fresh = complete ? read : new Map<string, LeafData>();
  const fact = getStandout(regionSlug, steps.map((s) => ({ ...s, data: fresh.get(s.leaf) ?? s.data })));
  return { fact, week: fact?.week ?? (fresh.get(steps[0].leaf) ?? steps[0].data).week, complete };
}

/**
 * 지금 사는 동네와 새 동네의 차이. API는 부르지 않는다.
 * week: 화면에 보이는 측정 주. 이미 읽어 둔 측정과 저장본 가운데 이 주의 숫자만 써서, 한 화면에 기준일이 둘이 되지 않게 한다.
 */
export async function getBetween(courseSlug: string, fromSlug: string, toSlug: string, week?: string | null): Promise<Between | null> {
  const found = findCourse(toSlug, courseSlug);
  const from = getRegions().find((r) => r.region.slug === fromSlug)?.region;
  if (!found || !from || fromSlug === toSlug) return null;
  const { region, course } = found;
  const both = course.steps.filter((s) => (from.leaves[s.leaf]?.businesses.length ?? 0) > 0);
  const leaves = both.map((s) => s.leaf);
  const [a, b] = await Promise.all([peekLeaves(fromSlug, leaves), peekLeaves(toSlug, leaves)]);
  const shown = week || ([...b.values()][0] ?? course.steps[0].data).week;
  const pairs = both.flatMap((s) => {
    const [f, t] = [[a.get(s.leaf), from.leaves[s.leaf]], [b.get(s.leaf), s.data]].map((all) => all.find((d) => d?.week === shown));
    return f && t ? [{ step: s, from: { label: from.label, data: f }, to: { label: region.label, data: t } }] : [];
  });
  const unread = both.filter((s) => !pairs.some((p) => p.step === s));
  const rows = pairs.flatMap((p) => difference(p.step, p.from, p.to) ?? []).sort((x, y) => y.gap - x.gap);
  const names = pairs.length > 0 ? placeNames(pairs[0].from, pairs[0].to) : [from.label, region.label];
  return {
    from: { slug: fromSlug, name: names[0] },
    to: { slug: toSlug, name: names[1] },
    week: shown,
    rows,
    missing: course.steps.filter((s) => !unread.includes(s) && !rows.some((r) => r.leaf === s.leaf)).map((s) => s.label),
    unread: unread.map((s) => s.label),
    open: unread.length > 0 && findCourse(fromSlug, courseSlug) ? `/${fromSlug}/${courseSlug}` : null,
  };
}

/** 저장본에서 고른 뒤 이번 측정으로 다시 견줄 질문의 수. 질문마다 두 동네를 읽는다. */
const CONTENDERS = 3;
/** 홈의 대표 질문. 두 동네를 견줄 수 있으면 이것을, 아니면 차이가 가장 큰 질문을 보여 준다. */
const LEAD = "services-events-photography";
const leadFirst = (a: { leaf: string }, b: { leaf: string }) => Number(b.leaf === LEAD) - Number(a.leaf === LEAD);
type Pair = { leaf: string; high: { region: string; data: LeafData }; low: { region: string; data: LeafData } };
let pairs: Pair[] | undefined;

/** 대표 질문, 그다음 동네 사이의 차이가 큰 질문부터. 부산 전체처럼 넓은 지역은 답이 갈리기 쉬워 빼고, 시·구끼리만 견준다. */
function getPairs(): Pair[] {
  if (pairs) return pairs;
  const byLeaf = new Map<string, { region: string; data: LeafData }[]>();
  for (const { region, courses } of getRegions()) {
    if (region.name === region.fullName) continue;
    for (const leaf of new Set(courses.flatMap((c) => c.steps.map((s) => s.leaf))))
      byLeaf.set(leaf, [...(byLeaf.get(leaf) ?? []), { region: region.slug, data: region.leaves[leaf] }]);
  }
  const found = [...byLeaf].flatMap(([leaf, regions]) => {
    const e = extremes(regions);
    return e ? [{ leaf, ...e }] : [];
  });
  found.sort((a, b) => leadFirst(a, b) || spreadOf(b.high.data, b.low.data) - spreadOf(a.high.data, a.low.data));
  if (process.env.NODE_ENV === "production") pairs = found;
  return found;
}

function pickContrast(list: Pair[]) {
  const [best] = list
    .flatMap((p) => contrast(p.leaf, p.high, p.low, othersOf(p.high.region, p.leaf)) ?? [])
    .sort((a, b) => leadFirst(a, b) || b.high.top.mentions / b.high.asked - b.low.top.mentions / b.low.asked - (a.high.top.mentions / a.high.asked - a.low.top.mentions / a.low.asked));
  if (!best) return null;
  // 답이 모인 동네는 그 업체를 확인하고, 갈린 동네는 후보를 나란히 비교하게 한다.
  const course = getRegions().find((r) => r.region.slug === best.low.region)?.courses.find((c) => c.steps.some((s) => s.leaf === best.leaf));
  const count = list.find((p) => p.leaf === best.leaf)!.low.data.businesses.length;
  return {
    data: best,
    check: placePath(best.high.top.slug, best.leaf),
    compare: course && count > 1 ? { href: `/${best.low.region}/${course.slug}${compareHash(best.leaf)}`, count } : null,
  };
}

/** 첫 화면 맨 위의 전국 집계. 저장본만 세므로 이번 측정을 기다리지 않는다. */
export const getNationwide = () => nationwide(getRegions().map((r) => r.region));

/** 홈의 대표 사실, 저장본만으로 고른 것 */
export const getStoredContrast = () => pickContrast(getPairs());

/** 홈의 대표 사실. 대표 질문과 저장본에서 차이가 큰 질문 몇 개를 이번 측정으로 다시 읽고, 대표 질문을 견줄 수 없으면 차이가 가장 큰 것을 고른다. */
export async function getContrast() {
  const now = await Promise.all(
    getPairs().slice(0, CONTENDERS).map(async ({ leaf, high, low }) => {
      const [h, l] = await Promise.all([high, low].map(async (s) => (await readLeaves(s.region, [leaf])).get(leaf)));
      return h && l ? [{ leaf, high: { ...high, data: h }, low: { ...low, data: l } }] : [];
    }),
  );
  return pickContrast(now.flat()) ?? getStoredContrast();
}

/** 정한 시간 안에 끝나지 않으면 null. 늦은 응답 때문에 첫 화면이 오래 비지 않게 한다. */
export const within = <T,>(ms: number, work: Promise<T>): Promise<T | null> =>
  Promise.race([work, new Promise<null>((done) => setTimeout(() => done(null), ms))]);

/** 캐시에 있으면 이 안에 끝난다. 넘으면 불러오는 중 화면을 먼저 보낸다. 금방 끝날 일에 그 화면이 번쩍이지 않게 한다. */
const QUICK = 250;
export const quickly = <T,>(work: Promise<T>) => within(QUICK, work);

type Spot = { leaf: string; label: string; course: Pick<Course, "slug" | "name"> };
export type Place = { slug: string; name: string; region: RegionCourses["region"]; spots: Spot[] };

let places: Map<string, Place> | undefined;

/** 코스의 후보로 나오는 업체. 같은 업체는 한 번만 담는다. */
export function getPlaces(): Map<string, Place> {
  if (places) return places;
  const all = new Map<string, Place>();
  for (const { region, courses } of getRegions())
    for (const course of courses)
      for (const step of course.steps)
        for (const b of step.data.businesses) {
          const place = all.get(b.slug) ?? { slug: b.slug, name: b.name, region, spots: [] };
          place.spots.push({ leaf: step.leaf, label: step.label, course: { slug: course.slug, name: course.name } });
          all.set(b.slug, place);
        }
  if (process.env.NODE_ENV === "production") places = all;
  return all;
}

/** 이번 측정을 기다리는 동안 먼저 보여 줄 저장본의 기록 */
export const storedRecords = (place: Place, step?: string): PlaceRecord[] =>
  place.spots
    .filter((s, i, all) => (step && all.some((x) => x.leaf === step) ? s.leaf === step : true) && all.findIndex((x) => x.leaf === s.leaf) === i)
    .flatMap(({ leaf }) => {
      const data = place.region.leaves[leaf];
      const business = data?.businesses.find((b) => b.slug === place.slug);
      return business ? [{ leaf, data, business, live: false }] : [];
    });

export type PlaceRecord = { leaf: string; data: LeafData; business: Business; live: boolean };

/**
 * 업체 화면에 보일 기록. 코스에서 넘어오면 step에 단계가 붙어 있어, 코스가 방금 읽어 캐시에 남긴 측정을 그대로 쓴다.
 * 주소로 바로 들어오면(검색 엔진 포함) 저장본을 보여 줘, 업체 3천여 곳이 API 한도를 쓰지 않게 한다.
 */
export const getPlace = cache(async (slug: string, step: string | undefined) => {
  let place = getPlaces().get(slug);
  const records = new Map<string, PlaceRecord>();
  // 이번 주에 이미 읽어 둔 측정이 있으면 그 숫자를 써서, 코스와 업체 화면의 횟수가 같게 한다. API는 부르지 않는다.
  const read = place ? await peekLeaves(place.region.slug, [...new Set(place.spots.map((s) => s.leaf))]) : new Map<string, LeafData>();
  for (const { leaf } of place?.spots ?? []) {
    for (const [data, live] of [[read.get(leaf), true], [place!.region.leaves[leaf], false]] as const) {
      const business = data?.businesses.find((b) => b.slug === slug);
      if (!data || !business) continue;
      records.set(leaf, { leaf, data, business, live });
      break;
    }
  }

  // 이번 주에 새로 들어온 업체는 저장본에 없다. 주소 끝의 지역 이름으로 찾는다.
  const found = place
    ? getRegions().find((r) => r.region.slug === place!.region.slug)
    : getRegions()
        .filter((r) => slug.replace(/-\d+$/, "").endsWith(`-${r.region.slug}`))
        .sort((a, b) => b.region.slug.length - a.region.slug.length)[0];
  const spots = found?.courses.flatMap((c) => c.steps.filter((s) => s.leaf === step).map((s) => ({ leaf: s.leaf, label: s.label, course: { slug: c.slug, name: c.name } }))) ?? [];
  if (found && step && spots.length > 0) {
    const data = (await readLeaves(found.region.slug, [step])).get(step);
    const business = data?.businesses.find((b) => b.slug === slug);
    if (data && business) {
      records.set(step, { leaf: step, data, business, live: true });
      place ??= { slug, name: business.name, region: found.region, spots };
      if (!place.spots.some((s) => s.leaf === step)) place = { ...place, spots: [...place.spots, ...spots] };
    }
  }
  // 단계마다 측정 주가 다르면 가장 최근 주만 보여 줘 기준일을 하나로 맞춘다.
  const newest = [...records.values()].map((r) => r.data.week).sort().at(-1);
  return place && newest ? { place, records: [...records.values()].filter((r) => r.data.week === newest), known: getPlaces().has(slug) } : null;
});

// GenRank 데이터를 받아 data/regions/{지역}.json 으로 저장한다. 화면은 API를 읽지 못할 때 이 저장본을 보여 준다.
//
//   npm run collect                     안양시 동안구
//   npm run collect -- busan daegu      여러 지역
//   npm run collect -- --dry-run busan  질문 결과를 읽지 않고 필요한 호출 수만 확인
//   npm run collect -- --from-cache     호출 없이, 받아 둔 원본으로 모든 지역의 저장본을 다시 만든다
//
// 원본 응답은 .cache/genrank 에 주 단위로 남기고, 같은 주에는 다시 부르지 않는다.
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { ALL_LEAVES } from "../lib/courses.ts";
import { currentWeek, questionSlug, summarize, type ApiResult, type RegionData } from "../lib/genrank.ts";

const API = "https://www.genrank.com/api/v2";
const CACHE = ".cache/genrank/ko";
const RETRY_AFTER_MS = 6 * 60 * 60 * 1000;

type Region = {
  id: string;
  slug: string;
  parent_id: string | null;
  name_ko: string;
  leaves: { key: string; published: boolean }[];
};
type Cached<T> = { week: string; fetchedAt: string; body: T };

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const fromCache = args.includes("--from-cache");
const targets = args.filter((a) => !a.startsWith("--"));
if (targets.length === 0)
  targets.push(...(fromCache ? (await readdir("data/regions")).map((f) => f.replace(".json", "")) : ["gg-anyang"]));

async function readJson<T>(path: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch {
    return null;
  }
}

/** 임시 파일에 쓴 뒤 바꿔치기해, 도중에 멈춰도 이전 데이터가 남게 한다. */
async function saveJson(path: string, value: unknown) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.tmp`, JSON.stringify(value, null, 1) + "\n");
  await rename(`${path}.tmp`, path);
}

// 일요일에는 새 주가 아직 측정 중일 수 있다. 지난주 결과를 받았다면 6시간 뒤부터 다시 확인한다.
const isFresh = (c: Cached<unknown> | null): c is Cached<unknown> =>
  c !== null && (fromCache || c.week >= currentWeek() || Date.now() - Date.parse(c.fetchedAt) < RETRY_AFTER_MS);

async function call<T>(path: string): Promise<T> {
  const key = process.env.GENRANK_API_KEY?.trim();
  if (!key) throw new Error(".env 에 GENRANK_API_KEY 가 없습니다.");
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { code?: string };
    const wait = res.headers.get("retry-after");
    throw new Error(`GenRank 응답 ${res.status} ${body.code ?? ""}${wait ? ` (${wait}초 뒤 다시 시도)` : ""}`);
  }
  console.log(`  호출 1회 · 오늘 남은 한도 ${res.headers.get("x-quota-remaining") ?? "알 수 없음"}`);
  return (await res.json()) as T;
}

async function loadRegions(): Promise<Region[]> {
  const path = join(CACHE, "regions.json");
  const cached = await readJson<Cached<Region[]>>(path);
  if (isFresh(cached)) return cached.body as Region[];
  const { regions } = await call<{ regions: Region[] }>("/regions?language=ko");
  await saveJson(path, { week: currentWeek(), fetchedAt: new Date().toISOString(), body: regions });
  return regions;
}

async function collect(region: Region, regions: Region[]) {
  const published = new Set(region.leaves.filter((l) => l.published).map((l) => l.key));
  const wanted = ALL_LEAVES.filter((leaf) => published.has(leaf));
  const results = new Map<string, ApiResult>();
  const missing: string[] = [];
  for (const leaf of wanted) {
    const cached = await readJson<Cached<ApiResult>>(join(CACHE, region.slug, `${leaf}.json`));
    if (isFresh(cached)) results.set(leaf, cached.body as ApiResult);
    else missing.push(leaf);
  }
  console.log(`${region.name_ko}: 대상 ${wanted.length}개, 캐시 ${results.size}개, 새로 읽을 질문 ${missing.length}개`);
  if (dryRun) return;
  if (fromCache && missing.length > 0) throw new Error(`받아 둔 원본이 없습니다: ${missing.join(", ")}`);

  if (missing.length > 0) {
    const slugs = missing.map((leaf) => questionSlug(leaf, region.slug)).join(",");
    const { results: fetched } = await call<{ results: ApiResult[] }>(
      `/questions/results?slugs=${slugs}&language=ko&region_id=${region.slug}`,
    );
    for (const result of fetched) {
      const leaf = result.question.slug.split("--")[0];
      results.set(leaf, result);
      await saveJson(join(CACHE, region.slug, `${leaf}.json`), {
        week: result.week_start,
        fetchedAt: new Date().toISOString(),
        body: result,
      });
    }
  }

  const leaves: RegionData["leaves"] = {};
  for (const leaf of wanted) {
    const result = results.get(leaf);
    if (!result) continue;
    const summary = summarize(result);
    if (summary.businesses.length > 0) leaves[leaf] = summary;
  }
  const parent = regions.find((r) => r.id === region.parent_id);
  const data: RegionData = {
    slug: region.slug,
    name: region.name_ko,
    fullName: parent ? `${parent.name_ko} ${region.name_ko}` : region.name_ko,
    collectedAt: (fromCache && (await readJson<RegionData>(join("data/regions", `${region.slug}.json`)))?.collectedAt) || new Date().toISOString(),
    leaves,
  };
  await saveJson(join("data/regions", `${region.slug}.json`), data);
  console.log(`  저장: data/regions/${region.slug}.json (단계 데이터 ${Object.keys(leaves).length}개)`);
}

try {
  const regions = await loadRegions();
  for (const slug of targets) {
    const region = regions.find((r) => r.slug === slug);
    if (!region) throw new Error(`GenRank 지역 목록에 없는 지역입니다: ${slug}`);
    await collect(region, regions);
  }
} catch (error) {
  console.error(`수집 중단: ${error instanceof Error ? error.message : "알 수 없는 오류"}`);
  console.error("이미 저장된 데이터는 그대로 남아 있습니다.");
  process.exitCode = 1;
}

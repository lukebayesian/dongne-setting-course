import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { unstable_cache } from "next/cache";
import { lastSundays } from "./schedule";
import { questionSlug, summarize, type ApiResult, type LeafData } from "./genrank";

// 화면을 만들 때 서버에서 GenRank.com API를 부른다. 키는 서버 환경변수 GENRANK_API_KEY로만 읽는다.
//
//   GET /runs               어느 측정 주까지 끝났는지
//   GET /questions/results  코스에 필요한 질문의 결과. 질문 하나마다 측정 주 단위로 캐시한다.
//
// 읽지 못하면 null을 돌려주고, 화면은 data/regions의 저장본을 보여 준다.

const API = "https://www.genrank.com/api/v2";
const RUNS_TIMEOUT = 3_000;
const RESULTS_TIMEOUT = 7_000;
/** 하루 한도가 이 비율만큼 남으면 더 부르지 않는다. */
const RESERVE = 0.1;
const MINUTE = 60_000;

// 실패한 직후에는 다시 부르지 않고 저장본을 보여 준다. 서버 인스턴스마다 따로 센다.
let pausedUntil = 0;
const pause = (ms: number) => {
  pausedUntil = Math.max(pausedUntil, Date.now() + ms);
};

/** 이 안에서는 캐시만 읽는다. 캐시에 없으면 API를 부르지 않고 실패한다. */
const cacheOnly = new AsyncLocalStorage<true>();
const allowCall = () => {
  if (cacheOnly.getStore()) throw new Error("캐시에 없습니다");
};

async function call<T>(path: string, timeout: number): Promise<T> {
  const key = process.env.GENRANK_API_KEY?.trim();
  if (!key) throw new Error("GENRANK_API_KEY가 없습니다");
  if (Date.now() < pausedUntil) throw new Error("잠시 호출을 쉬는 중입니다");

  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    pause(MINUTE);
    throw new Error("응답이 없거나 너무 늦습니다");
  }
  if (!res.ok) {
    const wait = Number(res.headers.get("retry-after")) * 1000 || MINUTE;
    pause(Math.min(wait, 10 * MINUTE));
    throw new Error(`응답 ${res.status}`);
  }
  const left = res.headers.get("x-quota-remaining");
  const limit = Number(res.headers.get("x-quota-limit"));
  if (left !== null && limit > 0 && Number(left) <= limit * RESERVE) pause(10 * MINUTE);
  try {
    return (await res.json()) as T;
  } catch {
    pause(MINUTE);
    throw new Error("응답을 읽지 못했습니다");
  }
}

const EIGHT_DAYS = 8 * 24 * 60 * 60;

/**
 * unstable_cache는 함수의 코드를 캐시 열쇠에 넣는데, 빌드할 때마다 그 코드가 달라진다.
 * 배포할 때마다 같은 질문을 다시 읽지 않게 이름으로 열쇠를 고정한다. 저장하는 모양을 바꾸면 이름의 번호도 올린다.
 */
function weekly<A extends string[], R>(name: string, read: (...args: A) => Promise<R>) {
  read.toString = () => name;
  return unstable_cache(read, [name], { revalidate: EIGHT_DAYS });
}

type Run = { week_start: string; scope: string; status: string };

/** 끝난 측정 가운데 가장 최근 주. slot이 바뀔 때만 다시 확인한다. */
const readLatestWeek = weekly(
  "genrank-latest-week-v1",
  async (_slot: string): Promise<string> => {
    allowCall();
    const { runs } = await call<{ runs: Run[] }>("/runs?language=ko&scope=regional", RUNS_TIMEOUT);
    const weeks = runs.filter((r) => r.scope === "regional" && r.status === "completed").map((r) => r.week_start);
    if (weeks.length === 0) throw new Error("끝난 측정이 없습니다");
    return weeks.sort().at(-1)!;
  },
);

/** 한 화면에서 여러 번 물어도 요청은 하나만 보낸다. */
let asking: Promise<string> | null = null;
const latestWeek = () => (asking ??= readLatestWeek(weekSlot()).finally(() => (asking = null)));

/** 새 주를 측정하는 일요일과 월요일(한국 시간)에는 두 시간마다, 다른 날에는 하루에 한 번 확인한다. */
export function weekSlot(now = Date.now()): string {
  const kst = new Date(now + 9 * 60 * MINUTE);
  const day = kst.toISOString().slice(0, 10);
  return kst.getUTCDay() <= 1 ? `${day}/${Math.floor(kst.getUTCHours() / 2)}` : day;
}

// 한 화면에 필요한 질문을 모아 요청 하나로 보낸다. 분당 한도는 요청 수로, 하루 한도는 질문 수로 센다.
const waiting = new Map<string, { leaves: Set<string>; results: Promise<Map<string, ApiResult>> }>();
const GATHER_MS = 40;

function request(region: string, leaf: string) {
  let batch = waiting.get(region);
  if (!batch) {
    const leaves = new Set<string>();
    const results = new Promise((done) => setTimeout(done, GATHER_MS)).then(async () => {
      waiting.delete(region);
      const slugs = [...leaves].map((l) => questionSlug(l, region)).join(",");
      const body = await call<{ results: ApiResult[] }>(
        `/questions/results?slugs=${slugs}&language=ko&region_id=${region}`,
        RESULTS_TIMEOUT,
      );
      return new Map(body.results.map((r) => [r.question.slug, r]));
    });
    batch = { leaves, results };
    waiting.set(region, batch);
  }
  batch.leaves.add(leaf);
  return batch.results;
}

/** 인자(측정 주, 지역, 업종)가 캐시 열쇠다. 새 주가 끝나면 열쇠가 바뀌어 자동으로 다시 읽는다. 실패는 캐시하지 않는다. */
const readQuestion = weekly(
  "genrank-question-v2",
  async (_week: string, region: string, leaf: string): Promise<{ data: LeafData | null }> => {
    allowCall();
    const result = (await request(region, leaf)).get(questionSlug(leaf, region));
    return { data: result ? summarize(result) : null };
  },
);

/** 질문마다 이번 측정을 읽는다. 읽지 못한 질문은 결과에서 빠진다. */
export async function readLeaves(region: string, leaves: string[]): Promise<Map<string, LeafData>> {
  const found = new Map<string, LeafData>();
  if (!process.env.GENRANK_API_KEY?.trim()) return found;
  let week: string;
  try {
    week = await latestWeek();
  } catch (error) {
    report(region, error);
    return found;
  }
  await Promise.all(
    leaves.map(async (leaf) => {
      try {
        const { data } = await readQuestion(week, region, leaf);
        if (data) found.set(leaf, data);
      } catch (error) {
        report(`${region}/${leaf}`, error);
      }
    }),
  );
  return found;
}

/** 캐시에 남아 있는 측정 하나를 읽는다. 없으면 빠진다. */
async function cachedLeaves(week: string, region: string, leaves: string[]) {
  const found = new Map<string, LeafData>();
  await Promise.all(
    leaves.map(async (leaf) => {
      const data = await readQuestion(week, region, leaf).then((r) => r.data, () => null);
      if (data) found.set(leaf, data);
    }),
  );
  return found;
}

/**
 * 공유 그림에 쓸, 화면이 가장 최근에 읽어 둔 측정. API 호출은 늘지 않는다.
 * 오늘 아직 아무도 화면을 열지 않았어도 이번 주에 읽어 둔 것을 찾게, 최근 두 주를 함께 본다.
 */
export function peekRecent(region: string, leaves: string[]): Promise<Map<string, LeafData>> {
  return cacheOnly.run(true, async () => {
    const latest = await readLatestWeek(weekSlot()).catch(() => null);
    const kst = new Date(Date.now() + 9 * 60 * MINUTE).toISOString().slice(0, 10);
    const weeks = [...new Set([...(latest ? [latest] : []), ...lastSundays(kst)])].sort().reverse();
    const found = await Promise.all(weeks.map((week) => cachedLeaves(week, region, leaves)));
    // 단계마다 주가 섞이지 않게 가장 많이 읽어 둔 주 하나를 쓴다. 같으면 최근 주다.
    return found.reduce((best, now) => (now.size > best.size ? now : best));
  });
}

/** 이번 주에 이미 읽어 둔 질문만 돌려준다. API 호출은 늘지 않는다. */
export function peekLeaves(region: string, leaves: string[]): Promise<Map<string, LeafData>> {
  return cacheOnly.run(true, async () => {
    // 이번 주가 언제인지도 아직 읽지 않았으면 빈 목록이다.
    const week = await readLatestWeek(weekSlot()).catch(() => null);
    return week ? cachedLeaves(week, region, leaves) : new Map<string, LeafData>();
  });
}

function report(what: string, error: unknown) {
  console.warn(`GenRank API를 읽지 못해 저장본을 씁니다 (${what}): ${error instanceof Error ? error.message : "알 수 없는 오류"}`);
}

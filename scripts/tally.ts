// data/regions의 저장본을 모두 세어 data/tally.json에 쓴다. 판정 기준은 docs/tally.md에 있다.
//
//   npm run tally
import { readdir, readFile, writeFile } from "node:fs/promises";
import type { RegionData } from "../lib/genrank.ts";
import { nationwide } from "../lib/tally.ts";

const files = (await readdir("data/regions")).filter((f) => f.endsWith(".json"));
const found = nationwide(await Promise.all(files.map(async (f) => JSON.parse(await readFile(`data/regions/${f}`, "utf8")) as RegionData)));
if (!found) throw new Error("셀 수 있는 동네가 10곳보다 적습니다.");
await writeFile("data/tally.json", JSON.stringify(found, null, 1) + "\n");
console.log(`저장 파일 ${files.length}개 · 시·구 ${found.regions}곳 중 ${found.split}곳이 갈림 (시·도 전체 포함 ${found.withWide.regions}곳 중 ${found.withWide.split}곳) · 측정 없음 ${found.unmeasured.length}곳`);

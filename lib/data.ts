import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { COURSES, planSteps, type CourseDef, type StepDef } from "./courses";
import type { LeafData, RegionData } from "./genrank";
import { displayName } from "./regions";

const DIR = join(process.cwd(), "data", "regions");

export type Course = {
  slug: string;
  name: string;
  intro: string;
  steps: (StepDef & { data: LeafData })[];
};
/** label: 화면에 쓰는 지역 이름 */
export type RegionCourses = { region: RegionData & { label: string }; courses: Course[] };

function buildCourse(def: CourseDef, region: RegionData): Course | null {
  const steps = planSteps(def, (leaf) => (region.leaves[leaf]?.businesses.length ?? 0) > 0);
  return steps && { ...def, steps: steps.map((s) => ({ ...s, data: region.leaves[s.leaf] })) };
}

/** 저장된 지역 데이터 전부. 읽을 수 없는 파일은 건너뛰어 다른 지역까지 멈추지 않게 한다. */
export const getRegions = cache((): RegionCourses[] => {
  let files: string[];
  try {
    files = readdirSync(DIR).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  return files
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
});

export function getCourse(regionSlug: string, courseSlug: string) {
  const found = getRegions().find((r) => r.region.slug === regionSlug);
  const course = found?.courses.find((c) => c.slug === courseSlug);
  return found && course ? { region: found.region, course, others: found.courses.filter((c) => c !== course) } : null;
}

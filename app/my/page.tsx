import type { Metadata } from "next";
import { Page } from "@/components/Page";
import { SavedList } from "@/components/SavedList";
import { TabBar } from "@/components/TabBar";
import { ThemeToggle } from "@/components/Theme";
import { getRegions, getStandout } from "@/lib/data";

export const metadata: Metadata = { title: "내 코스", robots: { index: false } };

export default function MyCourses() {
  const available = getRegions().flatMap(({ region, courses }) => courses.map((c) => `${region.slug}/${c.slug}`));
  // 예전에 저장한 코스에는 비교 수치가 없어 저장본의 값을 넘긴다.
  const standouts = Object.fromEntries(getRegions().flatMap(({ region, courses }) => courses.map((c) => [`${region.slug}/${c.slug}`, getStandout(region.slug, c.steps)])));
  return (
    <>
      <Page>
      <main className="home">
        <div className="title">
          <h1>내 코스</h1>
          <ThemeToggle />
        </div>
        <p className="lead">저장은 이 기기에만 보관돼요.</p>
        <SavedList available={available} standouts={standouts} />
      </main>
      </Page>
      <TabBar current="my" />
    </>
  );
}

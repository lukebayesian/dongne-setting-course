import type { Metadata } from "next";
import { SavedList } from "@/components/SavedList";
import { TabBar } from "@/components/TabBar";
import { ThemeToggle } from "@/components/Theme";
import { getRegions } from "@/lib/data";

export const metadata: Metadata = { title: "내 코스", robots: { index: false } };

export default function MyCourses() {
  const available = getRegions().flatMap(({ region, courses }) => courses.map((c) => `${region.slug}/${c.slug}`));
  return (
    <>
      <main className="home">
        <div className="title">
          <h1>내 코스</h1>
          <ThemeToggle />
        </div>
        <p className="lead">저장은 이 기기에만 보관돼요.</p>
        <SavedList available={available} />
      </main>
      <TabBar current="my" />
    </>
  );
}

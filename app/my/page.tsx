import type { Metadata } from "next";
import { SavedList } from "@/components/SavedList";
import { TabBar } from "@/components/TabBar";
import { getRegions } from "@/lib/data";

export const metadata: Metadata = { title: "내 코스", robots: { index: false } };

export default function MyCourses() {
  const available = getRegions().flatMap(({ region, courses }) => courses.map((c) => `${region.slug}/${c.slug}`));
  return (
    <>
      <main className="home">
        <h1>내 코스</h1>
        <p className="lead">저장한 코스와 고른 업체는 이 브라우저에만 남습니다.</p>
        <SavedList available={available} />
      </main>
      <TabBar current="my" />
    </>
  );
}

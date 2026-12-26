"use client";
import Link from "next/link";
import { TabBar } from "@/components/TabBar";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
      <main className="home">
        <h1>화면을 열지 못했습니다</h1>
        <p className="lead">잠시 뒤 다시 시도해 주세요. 저장한 코스는 그대로 남아 있습니다.</p>
        <button type="button" className="primary" onClick={reset}>
          다시 시도하기
        </button>
        <p className="lead">
          <Link href="/">홈으로 가기</Link>
        </p>
      </main>
      <TabBar />
    </>
  );
}

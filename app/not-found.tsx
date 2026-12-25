import type { Metadata } from "next";
import Link from "next/link";
import { TabBar } from "@/components/TabBar";

export const metadata: Metadata = { title: "코스를 찾을 수 없습니다" };

export default function NotFound() {
  return (
    <>
      <main className="home">
        <h1>
          이 코스는
          <br />
          아직 없습니다
        </h1>
        <p className="lead">주소가 잘못됐거나, 이 동네에는 코스를 만들 만큼 데이터가 모이지 않았습니다.</p>
        <Link className="primary" href="/">
          다른 코스 고르기
        </Link>
      </main>
      <TabBar />
    </>
  );
}

import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { HomeIcon, ListIcon } from "./Icons";

export function TabBar({ current }: { current?: "home" | "my" }) {
  return (
    <nav className="tabbar" aria-label="주요 메뉴">
      <span className="brand">{SITE_NAME}</span>
      <Link href="/" aria-current={current === "home" ? "page" : undefined}>
        <HomeIcon />홈
      </Link>
      <Link href="/my" aria-current={current === "my" ? "page" : undefined}>
        <ListIcon />내 코스
      </Link>
    </nav>
  );
}

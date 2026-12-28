"use client";
import { useLinkStatus } from "next/link";

/** 누른 링크의 화면을 서버에서 만드는 동안 보인다. Link 안에 넣어 쓴다. */
export function Pending() {
  const { pending } = useLinkStatus();
  return (
    <em className="pending" data-on={pending || undefined} role="status">
      {pending && "여는 중"}
    </em>
  );
}

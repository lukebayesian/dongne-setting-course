"use client";
import { useEffect, useState } from "react";
import { copyText } from "./send";

const DONE = "문의 질문을 복사했습니다. 문자나 채팅에 붙여 넣으세요.";

/** 업체에 보낼 질문을 보여 주고 한 번에 복사한다. */
export function AskCopy({ text, label }: { text: string; label: string }) {
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <>
      <p className="ask">{text}</p>
      <button type="button" className="primary" aria-label={label} onClick={async () => setNotice(await copyText(text, DONE))}>
        {notice === DONE ? "복사 완료" : "문의 질문 복사"}
      </button>
      <p role="status" className="hint">
        {notice}
      </p>
    </>
  );
}

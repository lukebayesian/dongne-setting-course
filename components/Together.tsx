"use client";
import { useEffect, useId, useRef, useState } from "react";
import { koreanDay } from "@/lib/schedule";
import { decodeShared, encodeShared, isEmptyShared, sameShared, SHARE_KEY, type Shared } from "@/lib/together";
import { sendCourse } from "./send";
import { track } from "./track";

type SendProps = { id: string; title: string; text: string; shared: Shared; className: string; onNotice: (text: string) => void };

/** 지금 상태가 담긴 링크. 누른 뒤에 만들면 복사를 막는 브라우저가 있어 미리 만들어 둔다. 만들기 전에는 빈 글자다. */
export function useSharedLink(id: string, shared: Shared): string {
  const [link, setLink] = useState("");
  const state = JSON.stringify(shared);
  useEffect(() => {
    let current = true;
    encodeShared(JSON.parse(state)).then(
      (code) => current && setLink(`${window.location.origin}/${id}${SHARE_KEY}${code}`),
      () => {},
    );
    return () => {
      current = false;
      setLink("");
    };
  }, [id, state]);
  return link;
}

/** 지금 상태가 담긴 링크를 보낸다. */
export function TogetherButton({ id, title, text, shared, className, onNotice }: SendProps) {
  const link = useSharedLink(id, shared);
  return (
    <button
      type="button"
      className={className}
      aria-label={`${title} 함께 준비하기 링크 보내기`}
      onClick={async () => {
        track("share_click", id, { kind: "together" });
        onNotice(link ? await sendCourse({ title, url: link, text }, "함께 준비하기 링크를 복사했습니다.") : "이 브라우저에서는 링크를 만들 수 없습니다. 텍스트로 복사를 이용해 주세요.");
      }}
    >
      함께 준비하기
    </button>
  );
}

type ReceiveProps = {
  ready: boolean;
  /** 이 기기에 있던 상태 */
  mine: Shared;
  saved: boolean;
  onApply: (shared: Shared) => void;
  onNotice: (text: string) => void;
};

/** 함께 준비하기 링크로 들어오면 상태를 되살린다. 이 기기에 다른 내용이 있으면 덮어쓰기 전에 묻는다. */
export function Received({ ready, mine, saved, onApply, onNotice }: ReceiveProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [asked, setAsked] = useState<Shared | null>(null);
  const now = useRef({ mine, saved, onApply, onNotice });
  useEffect(() => {
    now.current = { mine, saved, onApply, onNotice };
  });

  useEffect(() => {
    if (!ready) return;
    let current = true;
    async function receive() {
      const { hash } = window.location;
      if (!hash.startsWith(SHARE_KEY)) return;
      // 새로고침이나 뒤로 가기로 다시 묻지 않게, 읽자마자 주소에서 지운다.
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      const shared = await decodeShared(hash.slice(SHARE_KEY.length));
      if (!current) return;
      const { mine, saved, onApply, onNotice } = now.current;
      if (!shared || isEmptyShared(shared)) {
        onNotice("링크에서 코스를 읽지 못했습니다. 링크가 잘리지 않았는지 확인해 주세요.");
      } else if (isEmptyShared(mine) || sameShared(mine, shared)) {
        if (saved && sameShared(mine, shared)) onNotice("이 기기에 저장한 코스와 같습니다.");
        else onApply(shared);
      } else {
        setAsked(shared);
      }
    }
    receive();
    window.addEventListener("hashchange", receive);
    return () => {
      current = false;
      window.removeEventListener("hashchange", receive);
    };
  }, [ready]);

  useEffect(() => {
    if (asked && !dialog.current?.open) dialog.current?.showModal();
  }, [asked]);

  function close(accept: boolean) {
    if (!asked) return;
    if (accept) onApply(asked);
    setAsked(null);
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} className="confirm" aria-labelledby={heading} onClose={() => close(false)}>
      <h2 id={heading}>공유받은 코스로 바꿀까요?</h2>
      <p>
        이 기기에 이미 고른 내용이 있습니다. 바꾸면 그 내용은 사라집니다.
        {asked && ` 공유받은 코스에는 고른 업체 ${Object.keys(asked.picks).length}곳${asked.date ? `, 날짜 ${koreanDay(asked.date)}` : ""}이 들어 있습니다.`}
      </p>
      <div className="stack">
        <button type="button" className="primary" onClick={() => close(true)}>
          공유받은 코스로 바꾸기
        </button>
        <button type="button" className="primary second" onClick={() => close(false)}>
          내 코스 그대로 두기
        </button>
      </div>
    </dialog>
  );
}

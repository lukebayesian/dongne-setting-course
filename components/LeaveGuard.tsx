"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef } from "react";
import { SHARE_KEY } from "@/lib/together";

type Props = {
  /** 저장하지 않은 선택이 있는지 */
  dirty: boolean;
  /** 고른 업체 수. 0이면 저장하고 나갈 것이 없다. */
  count: number;
  onSave: () => void;
  onDiscard: () => void;
};

const onGuardEntry = () => window.history.state?.courseGuard === true;

/**
 * 저장하지 않은 선택이 있을 때 화면을 나가려 하면 확인 창을 띄운다.
 * 뒤로 가기는 막을 수 없어서, 선택이 생기면 같은 주소를 방문 기록에 하나 더 쌓아 두고
 * 그 기록이 빠질 때 묻는다. 탭 닫기와 새로고침에는 브라우저의 기본 확인 창만 쓸 수 있다.
 */
export function LeaveGuard({ dirty, count, onSave, onDiscard }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  /** 확인 창에서 나가기를 누르면 갈 곳 */
  const target = useRef<{ href: string } | "back" | null>(null);
  const guarded = useRef(false);

  useEffect(() => {
    guarded.current = onGuardEntry();
    const path = window.location.pathname;
    function onPopState() {
      const was = guarded.current;
      guarded.current = onGuardEntry();
      // 보던 화면에서 함께 준비하기 링크를 연 것이라 나가려는 것이 아니다.
      if (window.location.hash.startsWith(SHARE_KEY)) return;
      if (!was || guarded.current || window.location.pathname !== path) return;
      if (dialog.current?.dataset.dirty) {
        target.current = "back";
        if (!dialog.current.open) dialog.current.showModal();
      } else {
        // 이미 저장했으면 덧쌓은 기록을 건너뛴다.
        window.history.back();
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    pushGuard();
    function onClick(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      // 업체 화면은 보고 돌아오는 곳이라 묻지 않는다. 고른 업체는 이 기기에 그대로 남아 있다.
      if (!link || link.dataset.keep !== undefined || link.target === "_blank" || link.origin !== window.location.origin || link.pathname === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      target.current = { href: link.pathname + link.search + link.hash };
      dialog.current?.showModal();
    }
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    // Next.js의 링크 처리보다 먼저 받는다.
    window.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [dirty]);

  function pushGuard() {
    if (!onGuardEntry()) {
      // 뒤로 가기로 확인 창이 떠도 보던 위치가 그대로 있게, 아래에 깔리는 기록은 스크롤을 되돌리지 않는다.
      window.history.scrollRestoration = "manual";
      window.history.pushState({ courseGuard: true }, "", window.location.href);
      window.history.scrollRestoration = "auto";
    }
    guarded.current = true;
  }

  /** 계속 고르기, Esc, 휴대폰 뒤로 가기로 창을 닫았을 때 */
  function stay() {
    if (target.current === "back") pushGuard();
    target.current = null;
  }

  function leave(settle: () => void) {
    const to = target.current;
    target.current = null;
    dialog.current?.close();
    settle();
    if (to === "back") {
      const path = window.location.pathname;
      window.history.back();
      // 이 코스로 바로 들어와 돌아갈 화면이 없으면 홈으로 간다.
      setTimeout(() => {
        if (window.location.pathname === path) router.push("/");
      }, 500);
    } else if (to) {
      router.push(to.href);
    }
  }

  return (
    <dialog ref={dialog} className="confirm" aria-labelledby={heading} data-dirty={dirty || undefined} onClose={stay}>
      <h2 id={heading}>저장하지 않은 선택이 있어요</h2>
      <p>저장하지 않고 나가면 이번에 고른 내용은 사라집니다.</p>
      <div className="stack">
        {count > 0 && (
          <button type="button" className="primary" onClick={() => leave(onSave)}>
            저장하고 나가기
          </button>
        )}
        <button type="button" className="primary second" onClick={() => dialog.current?.close()}>
          계속 고르기
        </button>
        <button type="button" className="delete" onClick={() => leave(onDiscard)}>
          저장하지 않고 나가기
        </button>
      </div>
    </dialog>
  );
}

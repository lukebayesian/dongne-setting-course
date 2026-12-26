"use client";
import { useId, useRef } from "react";
import { useSavedCourses } from "@/lib/saved";

/** 저장한 코스를 확인 창을 거쳐 지운다. */
export function DeleteCourse({ id, title }: { id: string; title: string }) {
  const { remove } = useSavedCourses();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  return (
    <>
      <button type="button" className="delete" aria-label={`${title} 삭제`} onClick={() => dialog.current?.showModal()}>
        삭제
      </button>
      <dialog ref={dialog} className="confirm" aria-labelledby={heading}>
        <h2 id={heading}>{title}를 삭제할까요?</h2>
        <p>고른 업체도 함께 지워지고 되돌릴 수 없습니다.</p>
        <div className="pair">
          <button type="button" className="primary second" onClick={() => dialog.current?.close()}>
            취소
          </button>
          <button type="button" className="primary danger" onClick={() => remove(id)}>
            삭제
          </button>
        </div>
      </dialog>
    </>
  );
}

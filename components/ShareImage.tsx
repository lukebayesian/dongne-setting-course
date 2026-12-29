"use client";
import { useEffect, useId, useRef, useState } from "react";
import { standoutText } from "@/lib/facts";
import { drawCourse, type CourseImage } from "./drawCourse";
import { eventPhoto } from "./EventPhoto";
import { track } from "./track";

type Props = { id: string; course: string } & Pick<CourseImage, "title" | "dateLine" | "rows" | "standout">;

/** 고른 업체 목록을 그림으로 만들어 미리 보여 주고, 공유하거나 저장하게 한다. */
export function ShareImage({ id, course, title, dateLine, rows, standout }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [made, setMade] = useState<{ file: File; url: string } | null>(null);

  useEffect(() => {
    if (!made) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    return () => URL.revokeObjectURL(made.url);
  }, [made]);

  async function make() {
    track("share_click", id, { kind: "image" });
    setBusy(true);
    setNotice("");
    try {
      const blob = await drawCourse({ title, dateLine, rows, standout, photo: eventPhoto(course), host: window.location.host });
      const file = new File([blob], `${title}.png`, { type: "image/png" });
      setMade({ file, url: URL.createObjectURL(file) });
    } catch {
      setNotice("이미지를 만들지 못했습니다. 텍스트로 복사를 이용해 주세요.");
    }
    setBusy(false);
  }

  async function share() {
    if (!made) return;
    try {
      await navigator.share({ files: [made.file], title });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setNotice("공유하지 못했습니다. 이미지를 저장해서 보내 주세요.");
    }
  }

  const canShare = made !== null && typeof navigator.canShare === "function" && navigator.canShare({ files: [made.file] });
  return (
    <>
      <button type="button" className="primary second" disabled={busy} aria-label={`${title} 이미지로 공유`} onClick={make}>
        {busy ? "이미지를 만드는 중입니다" : "이미지로 공유"}
      </button>
      {!made && <p role="status">{notice}</p>}
      <dialog ref={dialog} className="confirm share-image" aria-labelledby={heading} onClose={() => setMade(null)}>
        <h2 id={heading}>공유할 이미지</h2>
        {made && (
          <>
            <img src={made.url} alt={`${title}. ${rows.map((r) => `${r.label}: ${r.name}`).join(", ")}${standout ? `. ${standoutText(standout).title} ${standoutText(standout).bars.map((b) => `${b.label} ${b.mentions}번`).join(", ")}` : ""}`} />
            <p role="status">{notice}</p>
          </>
        )}
        <div className="bottom-bar">
          {made && canShare && (
            <button type="button" className="primary" onClick={share}>
              공유하기
            </button>
          )}
          {made && (
            <a className={canShare ? "primary second" : "primary"} href={made.url} download={made.file.name}>
              이미지 저장
            </a>
          )}
          <button type="button" className="primary second" onClick={() => dialog.current?.close()}>
            닫기
          </button>
        </div>
      </dialog>
    </>
  );
}

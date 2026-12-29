// 공유 창 열기와 복사. 결과로 화면에 보여 줄 안내 문구를 돌려준다.

export async function copyText(text: string, done: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(text);
    return done;
  } catch {
    return "복사하지 못했습니다. 화면의 글을 직접 복사해 주세요.";
  }
}

/** text가 없으면 주소만 보낸다. 공유 창을 지원하지 않으면 복사한다. */
export async function sendCourse(data: { title: string; url: string; text?: string }, done?: string): Promise<string> {
  if (!navigator.share) {
    return data.text
      ? copyText(`${data.text}\n${data.url}`, done ?? "고른 업체와 주소를 복사했습니다.")
      : copyText(data.url, done ?? "주소를 복사했습니다.");
  }
  try {
    await navigator.share(data);
    return "";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "";
    return "공유하지 못했습니다. 주소창의 주소를 복사해 주세요.";
  }
}

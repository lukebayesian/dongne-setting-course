// 고른 업체 목록을 그림 한 장으로 그린다. 브라우저 안에서만 그리므로 서버나 GenRank API를 부르지 않는다.
import { standoutText, type Standout } from "@/lib/facts";
import { SITE_NAME } from "@/lib/site";
import { wrapText } from "@/lib/share";

export type CourseImage = {
  title: string;
  /** "예식일 2027년 5월 16일 (일)" */
  dateLine?: string;
  photo?: string;
  /** after: 다음 업체까지의 거리와 시간 */
  rows: { label: string; name: string; due?: string; after?: string }[];
  /** 다른 지역과 가장 다른 단계의 비교 */
  standout?: Standout;
  host: string;
};

const WIDTH = 1080;
const MIN_HEIGHT = 1350;
const PAD = 72;
const PHOTO = 460;
const COLOR = { paper: "#f8f4ea", card: "#fdfbf5", line: "#dccbb4", green: "#1f4a36", brick: "#98412f", ink: "#20221f", muted: "#5d5d55", track: "#ddd2c4", white: "#ffffff" };

function loadPhoto(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function drawCourse({ title, dateLine, photo, rows, standout, host }: CourseImage): Promise<Blob> {
  const css = getComputedStyle(document.documentElement);
  const sans = `${css.getPropertyValue("--sans") || "sans-serif"}, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
  const serif = `${css.getPropertyValue("--serif") || "serif"}, "Nanum Myeongjo", serif`;
  const font = { title: `700 64px ${serif}`, date: `400 34px ${sans}`, label: `400 30px ${sans}`, name: `600 42px ${sans}`, note: `400 26px ${sans}`, site: `600 32px ${sans}` };
  const note = ["AI 답변에 자주 언급된 업체 가운데 직접 고른 목록입니다.", "품질이나 만족도 순위가 아닙니다. 업체 데이터 출처: GenRank.com"];

  const fact = standout && standoutText(standout);

  // 한글 글꼴은 글자 묶음마다 나뉘어 있어, 그림에 쓸 글자를 먼저 받아 둔다.
  const text = [title, dateLine, SITE_NAME, host, "0123456789번", ...(fact ? [fact.title, fact.source, ...fact.bars.map((b) => b.label)] : []), ...note, ...rows.flatMap((r) => [r.label, r.name, r.due, r.after])].join("");
  const [image] = await Promise.all([photo ? loadPhoto(photo) : null, ...Object.values(font).map((f) => document.fonts.load(f, text).catch(() => []))]);

  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("그림을 그릴 수 없는 브라우저입니다");
  const inner = WIDTH - PAD * 2;
  const wrap = (value: string, f: string, width: number) => {
    pen.font = f;
    return wrapText(value, (part) => pen.measureText(part).width <= width);
  };
  const titleLines = wrap(title, font.title, inner);
  const items = rows.map((r) => ({ ...r, small: wrap(r.due ? `${r.label}, ${r.due}` : r.label, font.label, inner - 104), lines: wrap(r.name, font.name, inner - 104) }));
  const rowHeight = (r: (typeof items)[number]) => 34 + r.small.length * 42 + r.lines.length * 56 + (r.after ? 40 : 0) + 26;

  const top = image ? PHOTO : 24;
  const headEnd = top + 56 + titleLines.length * 86 + (dateLine ? 52 : 0) + 28;
  const footer = 190;
  const bars = fact?.bars.map((b) => ({ ...b, lines: wrap(b.label, font.label, inner - 64 - 150) })) ?? [];
  const box = fact ? 28 + 52 + bars.reduce((sum, b) => sum + b.lines.length * 40 + 46, 0) + 48 : 0;
  const height = Math.max(MIN_HEIGHT, headEnd + items.reduce((sum, r) => sum + rowHeight(r), 0) + (fact ? box + 32 : 0) + 40 + footer);
  canvas.width = WIDTH;
  canvas.height = height;
  pen.textBaseline = "top";
  const write = (value: string, x: number, y: number, f: string, color: string) => {
    pen.font = f;
    pen.fillStyle = color;
    pen.fillText(value, x, y);
  };

  pen.fillStyle = COLOR.paper;
  pen.fillRect(0, 0, WIDTH, height);
  if (image) {
    const scale = Math.max(WIDTH / image.naturalWidth, PHOTO / image.naturalHeight);
    const [w, h] = [WIDTH / scale, PHOTO / scale];
    pen.drawImage(image, (image.naturalWidth - w) / 2, (image.naturalHeight - h) * 0.4, w, h, 0, 0, WIDTH, PHOTO);
  }
  pen.fillStyle = COLOR.brick;
  pen.fillRect(0, image ? PHOTO : 0, WIDTH, 14);

  let y = top + 56;
  for (const line of titleLines) {
    write(line, PAD, y, font.title, COLOR.green);
    y += 86;
  }
  if (dateLine) write(dateLine, PAD, y, font.date, COLOR.muted);

  y = headEnd;
  items.forEach((r, i) => {
    pen.fillStyle = COLOR.line;
    pen.fillRect(PAD, y, inner, 2);
    pen.fillStyle = COLOR.green;
    pen.beginPath();
    pen.arc(PAD + 32, y + 76, 32, 0, Math.PI * 2);
    pen.fill();
    pen.textAlign = "center";
    write(String(i + 1), PAD + 32, y + 59, font.site, COLOR.white);
    pen.textAlign = "left";
    let at = y + 34;
    for (const line of r.small) {
      write(line, PAD + 104, at, font.label, COLOR.brick);
      at += 42;
    }
    for (const line of r.lines) {
      write(line, PAD + 104, at, font.name, COLOR.ink);
      at += 56;
    }
    if (r.after) write(r.after, PAD + 104, at + 4, font.note, COLOR.green);
    y += rowHeight(r);
  });

  const foot = height - footer;
  if (fact && standout) {
    y = foot - 40 - box;
    pen.fillStyle = COLOR.card;
    pen.fillRect(PAD, y, inner, box);
    pen.strokeStyle = COLOR.green;
    pen.lineWidth = 3;
    pen.strokeRect(PAD, y, inner, box);
    const x = PAD + 32;
    const full = inner - 64;
    y += 28;
    write(fact.title, x, y, font.site, COLOR.green);
    y += 52;
    bars.forEach((b, i) => {
      const color = i ? COLOR.muted : COLOR.brick;
      pen.textAlign = "right";
      write(`${b.mentions}번`, x + full, y + (b.lines.length - 1) * 40 - 4, font.site, color);
      pen.textAlign = "left";
      for (const line of b.lines) {
        write(line, x, y, font.label, COLOR.ink);
        y += 40;
      }
      pen.fillStyle = COLOR.track;
      pen.fillRect(x, y, full, 18);
      pen.fillStyle = color;
      pen.fillRect(x, y, (full * b.mentions) / standout.asked, 18);
      y += 46;
    });
    write(fact.source, x, y, font.note, COLOR.muted);
  }

  pen.fillStyle = COLOR.green;
  pen.fillRect(0, foot, WIDTH, footer);
  write(SITE_NAME, PAD, foot + 32, font.site, COLOR.white);
  pen.textAlign = "right";
  write(host, WIDTH - PAD, foot + 36, font.note, COLOR.white);
  pen.textAlign = "left";
  note.forEach((line, i) => write(line, PAD, foot + 88 + i * 38, font.note, COLOR.line));

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("그림을 만들지 못했습니다"))), "image/png"));
}

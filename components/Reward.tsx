"use client";
import { useState } from "react";
import type { Standout } from "@/lib/facts";
import { legText, MAX_ADDRESS, type Route } from "@/lib/route";
import { dday, daysUntil, dueText, koreanDay, today, type Due } from "@/lib/schedule";
import { mapQuery, naverMapUrl } from "@/lib/share";
import type { Shared } from "@/lib/together";
import { drawCourse } from "./drawCourse";
import { eventPhoto } from "./EventPhoto";
import { GenRankLink, WeekTag } from "./GenRankLink";
import { LiveCard } from "./LiveCard";
import { Mascot } from "./Mascot";
import { copyText } from "./send";
import { useSharedLink } from "./Together";
import { track } from "./track";

export type RewardRow = { leaf: string; label: string; slug: string; name: string; /** 후보에 있던 측정 주 */ week?: string; due: Due; day?: string };
type Props = {
  id: string;
  title: string;
  regionName: string;
  dateLabel: string;
  date?: string;
  rows: RewardRow[];
  shared: Shared;
  standout?: Standout;
  /** 네이버 지도 키가 없으면 거리 버튼을 보이지 않는다. */
  canMeasure: boolean;
  /** 단계(leaf)마다 붙여 넣은 업체 주소. 이 기기에만 남긴다. */
  addresses: Record<string, string>;
  onAddress: (leaf: string, address: string) => void;
};

/** 모든 단계에서 업체를 고르면 받는 카드. 고른 업체를 일정순이나 동선순으로 보여 주고, 버튼 하나로 보낸다. */
export function Reward({ id, title, regionName, dateLabel, date, rows, shared, standout, canMeasure, addresses, onAddress }: Props) {
  const [region, course] = id.split("/");
  const link = useSharedLink(id, shared);
  const [route, setRoute] = useState<{ key: string; data: Route } | null>(null);
  const [busy, setBusy] = useState<"" | "route" | "share">("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(false);

  // 업체나 주소가 바뀌면 전에 계산한 순서는 쓰지 않는다.
  const key = JSON.stringify(rows.map((r) => [r.leaf, r.slug]).sort());
  const plan = route?.key === key ? route.data : null;
  const placed = plan && plan.order.length > 1 ? plan : null;
  const byDay = date ? [...rows].sort((a, b) => (a.day ?? "").localeCompare(b.day ?? "")) : rows;
  const list = placed ? [...placed.order.flatMap((leaf) => rows.find((r) => r.leaf === leaf) ?? []), ...byDay.filter((r) => !placed.order.includes(r.leaf))] : byDay;
  const legAfter = (i: number) => (placed && i < placed.legs.length ? placed.legs[i] : undefined);
  const total = placed?.legs.every((l) => l !== null) ? placed.legs.reduce((sum, l) => ({ meters: sum.meters + l!.meters, minutes: sum.minutes + l!.minutes }), { meters: 0, minutes: 0 }) : null;
  const missing = plan ? rows.filter((r) => !plan.found[r.leaf]) : [];
  const asking = editing ? rows : missing;

  async function measure() {
    setBusy("route");
    setNotice("");
    try {
      const response = await fetch("/api/route-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, stops: rows.map((r) => ({ leaf: r.leaf, slug: r.slug, ...(addresses[r.leaf]?.trim() && { address: addresses[r.leaf].trim() }) })) }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as Route;
      setRoute({ key, data });
      setEditing(false);
      if (data.order.length < 2) setNotice(data.searchable ? "위치를 찾은 업체가 두 곳보다 적습니다. 아래에 업체 주소를 붙여 넣어 주세요." : "업체 주소를 붙여 넣으면 거리와 시간을 계산합니다.");
    } catch {
      setNotice("지금은 거리를 계산하지 못했습니다. 잠시 뒤 다시 눌러 주세요.");
    }
    setBusy("");
  }

  async function share() {
    track("share_click", id, { kind: "image" });
    setBusy("share");
    setNotice("");
    try {
      const blob = await drawCourse({
        title,
        dateLine: date ? `${dateLabel} ${koreanDay(date)}` : undefined,
        rows: list.map((r, i) => {
          const leg = legAfter(i);
          return { label: r.label, name: r.name, due: date ? dueText(date, r.due) : undefined, after: leg ? `다음 곳까지 ${legText(leg)}` : undefined };
        }),
        standout,
        photo: eventPhoto(course),
        host: window.location.host,
      });
      const file = new File([blob], `${title}.png`, { type: "image/png" });
      const url = link || window.location.origin + window.location.pathname;
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title, text: `${title}\n${url}` });
      } else {
        const href = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = href;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(href), 10_000);
        setNotice(await copyText(url, "카드 이미지를 저장하고 코스 링크를 복사했습니다. 메신저에 붙여 넣어 보내세요."));
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setNotice("공유하지 못했습니다. 한 번 더 눌러 주세요.");
    }
    setBusy("");
  }

  return (
    <section id="reward" className="reward" aria-label="코스 완주 카드">
      <LiveCard className="holo">
        <div className="head">
          <div>
            <small>코스 완주</small>
            <h2>{title}</h2>
            {date && (
              <p>
                {dateLabel} {koreanDay(date)} <b className="nowrap">{dday(-daysUntil(date, today()))}</b>
              </p>
            )}
          </div>
          <Mascot course={course} />
        </div>
        <h3>{placed ? "가까운 순서로 도는 동선" : date ? "마감이 빠른 순서" : "준비하는 순서"}</h3>
        {rows.every((r) => r.week) && (
          <p className="as-of">
            <WeekTag week={rows[0].week!} /> 출처: GenRank.com
          </p>
        )}
        <ol>
          {list.map((r, i) => {
            const leg = legAfter(i);
            return (
              <li key={r.leaf}>
                <i aria-hidden="true">{i + 1}</i>
                <span>
                  <small>
                    {r.label}
                    {date && `, ${dueText(date, r.due)}`}
                  </small>
                  <strong>
                    {r.name}
                  </strong>
                  <GenRankLink slug={r.slug} name={r.name} small />
                  {placed && !placed.found[r.leaf] && <small>위치를 찾지 못해 동선에서 뺐습니다</small>}
                </span>
                {leg !== undefined && <em>{leg ? legText(leg) : "차로 가는 길을 찾지 못했습니다"}</em>}
              </li>
            );
          })}
        </ol>
        {total && <p className="total">{placed!.order.length < rows.length ? `위치를 찾은 ${placed!.order.length}곳을 모두 이으면` : "모두 이으면"} {legText(total)}</p>}
      </LiveCard>

      <button type="button" className="primary" disabled={busy !== ""} onClick={share}>
        {busy === "share" ? "카드를 만드는 중입니다" : "완주 카드 공유하기"}
      </button>
      {canMeasure && !(plan && asking.length > 0) && (
        <button type="button" className="primary second" disabled={busy !== ""} onClick={placed ? () => setEditing(true) : measure}>
          {busy === "route" ? "네이버 지도에서 찾는 중입니다" : placed ? "찾은 위치 확인하고 고치기" : "업체 사이 거리와 시간 보기"}
        </button>
      )}
      <p role="status">{notice}</p>

      {plan && asking.length > 0 && (
        <form
          className="spots"
          onSubmit={(e) => {
            e.preventDefault();
            measure();
          }}
        >
          <p>네이버지도에서 업체를 찾아 주소를 복사해 붙여 넣어 주세요. 주소는 이 기기에만 저장하고, 거리를 계산할 때만 네이버 지도에 보냅니다.</p>
          {asking.map((r) => (
            <label key={r.leaf}>
              <span>
                {r.name}{" "}
                <a href={naverMapUrl(mapQuery(regionName, r.name))} target="_blank" rel="noopener" aria-label={`${r.name}, 네이버지도에서 주소 찾기`}>
                  주소 찾기
                </a>
              </span>
              <input type="text" value={addresses[r.leaf] ?? ""} maxLength={MAX_ADDRESS} placeholder={plan.found[r.leaf] ?? "업체 주소"} autoComplete="off" onChange={(e) => onAddress(r.leaf, e.target.value)} />
            </label>
          ))}
          <button type="submit" className="primary second" disabled={busy !== ""}>
            {busy === "route" ? "계산하는 중입니다" : "거리와 시간 계산하기"}
          </button>
        </form>
      )}
      {placed && <p className="hint">거리와 시간은 네이버 지도의 자동차 길찾기 결과이고 교통 상황에 따라 달라집니다. 이름이 같은 다른 곳이 잡힐 수 있으니 위치를 확인해 주세요.</p>}
    </section>
  );
}

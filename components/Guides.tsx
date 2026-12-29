"use client";
import { useState } from "react";
import { guidesFor, thumbnailUrl, youtubeSearchUrl, youtubeUrl, type Guide } from "@/lib/guides";

/** 업체를 고르기 전에 볼 유튜브 영상. 누르면 유튜브가 새 창에서 열린다. */
export function Guides({ course, leaf, label }: { course: string; leaf: string; label: string }) {
  const guides = guidesFor(course, leaf);
  if (guides.length === 0) return null;
  return (
    <section className="guides" aria-label={`${label}, 업체 고르기 전에 알아야 할 것`}>
      <h3>업체 고르기 전에 알아야 할 것</h3>
      <ul>
        {guides.map((g) => (
          <li key={g.topic}>
            <GuideLink guide={g} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function GuideLink({ guide: { topic, video } }: { guide: Guide }) {
  // 영상이 지워지면 유튜브는 폭 120px짜리 회색 그림을 준다. 그때는 검색으로 잇는다.
  const [gone, setGone] = useState(false);
  const check = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth <= 120) setGone(true);
  };
  if (!video || gone) {
    return (
      <a href={youtubeSearchUrl(topic)} target="_blank" rel="noopener">
        <span>
          <strong>{topic}</strong>
          <small>유튜브에서 검색하기</small>
        </span>
      </a>
    );
  }
  return (
    <a href={youtubeUrl(video.id)} target="_blank" rel="noopener">
      <span className="thumb">
        <img src={thumbnailUrl(video.id)} alt="" width={320} height={180} loading="lazy" referrerPolicy="no-referrer" onLoad={(e) => check(e.currentTarget)} onError={() => setGone(true)} />
      </span>
      <span>
        <strong>{topic}</strong>
        <small>
          유튜브 {video.channel}, {video.minutes}분
        </small>
      </span>
    </a>
  );
}

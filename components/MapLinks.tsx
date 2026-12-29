import { kakaoMapUrl, mapQuery, naverMapUrl } from "@/lib/share";

/** 연락처와 위치는 우리 데이터에 없으므로 지도 검색으로 넘긴다. */
export function MapLinks({ regionName, name }: { regionName: string; name: string }) {
  const query = mapQuery(regionName, name);
  return (
    <span className="maps">
      <a className="chip" href={naverMapUrl(query)} target="_blank" rel="noopener" aria-label={`${name} 네이버지도에서 열기`}>
        네이버지도
      </a>
      <a className="chip" href={kakaoMapUrl(query)} target="_blank" rel="noopener" aria-label={`${name} 카카오맵에서 열기`}>
        카카오맵
      </a>
    </span>
  );
}

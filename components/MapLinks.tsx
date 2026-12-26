import { kakaoMapUrl, mapQuery, naverMapUrl } from "@/lib/share";

/** 전화번호와 소개는 우리 데이터에 없으므로 지도 검색으로 넘긴다. */
export function MapLinks({ regionName, name }: { regionName: string; name: string }) {
  const query = mapQuery(regionName, name);
  return (
    <span className="maps">
      <a href={naverMapUrl(query)} target="_blank" rel="noopener" aria-label={`${name} 네이버지도에서 찾기`}>
        네이버지도
      </a>
      <a href={kakaoMapUrl(query)} target="_blank" rel="noopener" aria-label={`${name} 카카오맵에서 찾기`}>
        카카오맵
      </a>
    </span>
  );
}

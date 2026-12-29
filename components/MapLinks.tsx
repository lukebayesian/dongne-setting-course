import { kakaoMapUrl, mapQuery, naverMapUrl } from "@/lib/share";

/** 전화번호와 소개는 우리 데이터에 없으므로 지도 검색으로 넘긴다. */
export function MapLinks(props: { regionName: string; name: string }) {
  return (
    <span className="maps">
      <small>전화·길찾기</small>
      <MapAnchors {...props} className="chip" />
    </span>
  );
}

export function MapAnchors({ regionName, name, className }: { regionName: string; name: string; className?: string }) {
  const query = mapQuery(regionName, name);
  return (
    <>
      <a className={className} href={naverMapUrl(query)} target="_blank" rel="noopener" aria-label={`${name} 전화와 길찾기, 네이버지도에서 열기`}>
        네이버지도
      </a>
      <a className={className} href={kakaoMapUrl(query)} target="_blank" rel="noopener" aria-label={`${name} 전화와 길찾기, 카카오맵에서 열기`}>
        카카오맵
      </a>
    </>
  );
}

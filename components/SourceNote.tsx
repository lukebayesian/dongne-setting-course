import { dot, GENRANK, regionUrl } from "@/lib/genrank";

type Props = { region?: string; week: string; fromWeek: string; toWeek: string };

export function SourceNote({ region, week, fromWeek, toWeek }: Props) {
  return (
    <p className="source">
      <a href={region ? regionUrl(region) : `${GENRANK}/ko-kr`} target="_blank" rel="noopener">
        출처: GenRank.com
      </a>
      <span>측정 주 {dot(week)}</span>
      <span>
        최근 4주는 {dot(fromWeek)} 주부터 {dot(toWeek)} 주까지
      </span>
    </p>
  );
}

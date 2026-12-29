import { asOf, GENRANK, monthDay, regionUrl } from "@/lib/genrank";

type Props = { region?: string; week: string; fromWeek: string; toWeek: string };

export function SourceNote({ region, week, fromWeek, toWeek }: Props) {
  return (
    <p className="source">
      <a href={region ? regionUrl(region) : `${GENRANK}/ko-kr`} target="_blank" rel="noopener">
        출처: GenRank.com
      </a>
      <span>{asOf(week)}</span>
      <span>
        최근 4주는 {monthDay(fromWeek)} 주부터 {monthDay(toWeek)} 주까지
      </span>
    </p>
  );
}

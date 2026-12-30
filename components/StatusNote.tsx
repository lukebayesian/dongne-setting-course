import type { ReactNode } from "react";
import { asOf } from "@/lib/genrank";
import type { Status } from "@/lib/data";

/** 지금 보이는 숫자가 API에서 읽은 것인지, 저장본인지 알린다. week: 보이는 측정 주. reason: API를 부르지 않았을 때 대신 쓰는 이유 */
export function StatusNote({ status, week, reason }: { status: Status; week: string; reason?: ReactNode }) {
  if (status === "live")
    return (
      <p className="status" data-status="live">
        GenRank.com에서 불러온 측정이에요. {asOf(week)}
      </p>
    );
  return (
    <div className="status" data-status={status} role="status">
      <strong>저장해 둔 측정이에요</strong>
      <p>
        {reason || "지금은 GenRank.com에서 새 측정을 못 불러왔어요."}{" "}
        {asOf(week)}이에요.
      </p>
    </div>
  );
}

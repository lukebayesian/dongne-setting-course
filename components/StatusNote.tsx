import type { ReactNode } from "react";
import { dot } from "@/lib/genrank";
import type { Status } from "@/lib/data";

/** 지금 보이는 숫자가 API에서 읽은 것인지, 저장본인지 알린다. week: 보이는 측정 주. 저장본이 섞였으면 저장본의 주. reason: API를 부르지 않았을 때 대신 쓰는 이유 */
export function StatusNote({ status, week, stored, reason }: { status: Status; week: string; stored?: string[]; reason?: ReactNode }) {
  if (status === "live")
    return (
      <p className="status" data-status="live">
        GenRank.com에서 불러온 측정입니다. 측정 주 {dot(week)}
      </p>
    );
  return (
    <div className="status" data-status={status} role="status">
      <strong>저장된 측정본을 보여주고 있습니다</strong>
      <p>
        {reason || (status === "partial" ? `${stored?.join(", ")} 단계는 GenRank.com에서 불러오지 못했습니다.` : "지금은 GenRank.com에서 새 측정을 불러오지 못했습니다.")}{" "}
        저장본의 측정 주는 {dot(week)}입니다.
      </p>
    </div>
  );
}

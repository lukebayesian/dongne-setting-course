import { ViewTransition, type ReactNode } from "react";

/** 화면을 옮길 때 앞 화면은 물러나고 새 화면이 떠오른다. 지원하지 않는 브라우저에서는 바로 바뀐다. */
export const Page = ({ children }: { children: ReactNode }) => (
  <ViewTransition enter="page" exit="page" default="none">
    {children}
  </ViewTransition>
);

/** 홈에서 누른 이벤트 사진이 코스 화면의 사진 자리로 이어진다. */
export const Shared = ({ name, children }: { name: string; children: ReactNode }) => (
  <ViewTransition name={name} share="photo" default="none">
    {children}
  </ViewTransition>
);

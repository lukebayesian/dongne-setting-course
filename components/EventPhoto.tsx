import Image, { type StaticImageData } from "next/image";
import baby from "@/assets/events/baby.webp";
import moving from "@/assets/events/moving.webp";
import pet from "@/assets/events/pet.webp";
import wedding from "@/assets/events/wedding.webp";

/** at: 카드 비율에 맞게 잘릴 때 남길 위치. 왼쪽 위 글자가 얼굴을 가리지 않게 정했다. square: 정사각형으로 작게 보여 줄 때의 위치 */
const photos: Record<string, { src: StaticImageData; at: string; square: string }> = {
  moving: { src: moving, at: "35% 30%", square: "62% 50%" },
  wedding: { src: wedding, at: "35% 30%", square: "46% 50%" },
  baby: { src: baby, at: "35% 30%", square: "48% 50%" },
  pet: { src: pet, at: "0% 30%", square: "55% 50%" },
};

/** 공유 이미지 위쪽에 그릴 사진의 주소 */
export const eventPhoto = (course: string): string | undefined => photos[course]?.src.src;

/** 홈 카드의 배경과 코스 화면 위쪽에 쓰는 이벤트 사진. 미리 줄여 둔 파일을 그대로 보낸다. 바로 옆에 이름이 있으므로 화면 낭독기는 건너뛴다. */
export function EventPhoto({ course, square = false }: { course: string; square?: boolean }) {
  const photo = photos[course];
  return photo ? <Image src={photo.src} alt="" fill unoptimized loading="eager" style={{ objectFit: "cover", objectPosition: square ? photo.square : photo.at }} /> : null;
}

// 내 위치에서 가장 가까운 동네. 계산은 브라우저 안에서만 하고, 좌표는 어디에도 보내거나 남기지 않는다.

/** 시청, 구청 근처의 대략적인 좌표(위도, 경도). GenRank 데이터가 아니라 저희가 적은 값이다. */
export const CENTERS: Record<string, [lat: number, lon: number]> = {
  asan: [36.79, 127.0], "busan-haeundae": [35.163, 129.164], "busan-seomyeon": [35.163, 129.053], busan: [35.18, 129.075], changwon: [35.228, 128.681],
  cheonan: [36.815, 127.114], cheongju: [36.642, 127.489], chuncheon: [37.881, 127.73], "daegu-suseong": [35.858, 128.63], daegu: [35.871, 128.602],
  "daejeon-dunsan": [36.355, 127.384], daejeon: [36.35, 127.385], gangneung: [37.752, 128.876], "gg-ansan": [37.322, 126.831], "gg-anyang": [37.393, 126.951],
  "gg-bucheon": [37.503, 126.766], "gg-bundang": [37.383, 127.119], "gg-dongtan": [37.2, 127.095], "gg-gimpo": [37.615, 126.716], "gg-gunpo": [37.361, 126.935],
  "gg-guri": [37.594, 127.13], "gg-gwangmyeong": [37.479, 126.865], "gg-hanam": [37.539, 127.215], "gg-ilsan": [37.658, 126.832], "gg-namyangju": [37.636, 127.217],
  "gg-paju": [37.76, 126.78], "gg-pyeongtaek": [36.992, 127.113], "gg-siheung": [37.38, 126.803], "gg-suwon": [37.263, 127.029], "gg-uijeongbu": [37.738, 127.034],
  "gg-yongin": [37.241, 127.178], gimhae: [35.228, 128.889], gumi: [36.12, 128.344], "gwangju-sangmu": [35.152, 126.89], gwangju: [35.16, 126.852],
  iksan: [35.948, 126.958], "incheon-bupyeong": [37.507, 126.722], "incheon-songdo": [37.41, 126.678], incheon: [37.456, 126.705], jeju: [33.489, 126.498],
  jeonju: [35.824, 127.148], jinju: [35.18, 128.108], mokpo: [34.812, 126.392], pohang: [36.019, 129.343], sejong: [36.48, 127.289],
  "seoul-dobong": [37.669, 127.047], "seoul-dongdaemun": [37.574, 127.04], "seoul-dongjak": [37.512, 126.94], "seoul-eunpyeong": [37.603, 126.929], "seoul-gangbuk": [37.64, 127.026],
  "seoul-gangdong": [37.53, 127.124], "seoul-gangnam": [37.517, 127.047], "seoul-gangseo": [37.551, 126.85], "seoul-geumcheon": [37.457, 126.895], "seoul-guro": [37.495, 126.888],
  "seoul-gwanak": [37.478, 126.952], "seoul-gwangjin": [37.538, 127.082], "seoul-jongno": [37.573, 126.979], "seoul-jung": [37.564, 126.998], "seoul-jungnang": [37.606, 127.093],
  "seoul-mapo": [37.566, 126.901], "seoul-nowon": [37.654, 127.056], "seoul-seocho": [37.484, 127.033], "seoul-seodaemun": [37.579, 126.937], "seoul-seongbuk": [37.589, 127.017],
  "seoul-seongdong": [37.563, 127.037], "seoul-songpa": [37.514, 127.106], "seoul-yangcheon": [37.517, 126.867], "seoul-yeongdeungpo": [37.526, 126.896], "seoul-yongsan": [37.532, 126.99],
  suncheon: [34.951, 127.487], ulsan: [35.539, 129.311], wonju: [37.342, 127.92], yangsan: [35.335, 129.037], yeosu: [34.76, 127.662],
};

const rad = (d: number) => (d * Math.PI) / 180;

/** 두 좌표 사이의 거리(km) */
export function distance([a, b]: [number, number], [c, d]: [number, number]): number {
  const h = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** 코스가 있는 동네 가운데 가장 가까운 곳. 좌표가 없는 동네는 건너뛴다. */
export function nearest(slugs: string[], here: [number, number]): { slug: string; km: number } | null {
  const [best] = slugs.flatMap((slug) => (CENTERS[slug] ? [{ slug, km: distance(CENTERS[slug], here) }] : [])).sort((a, b) => a.km - b.km);
  return best ?? null;
}

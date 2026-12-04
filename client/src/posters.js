// 🖼️ 게임 속 홍보 포스터 (각 층 엘리베이터 홀 게시판 + 1층 정문 옆 벽 + 7~9층 휴게실 유리벽)
//  - 새 홍보를 넣으려면: public/posters/ 에 이미지(세로 A3 비율 권장)를 넣고 POSTERS 에 추가 → POSTER_SPOTS 에서 붙일 곳 지정
//  - 가까이 가면 "포스터 보기" 버튼 → 크게 보기
//  - 좌표는 웹 좌표 [x, 높이(가운데), z], rot = 바라보는 방향 (0: +z쪽, Math.PI: -z쪽, ±Math.PI/2: ±x쪽)
export const POSTERS = {
  quest: { img: "/posters/quest_event.jpg", title: "U+ 대구센터 메타버스 오픈 이벤트 · 퀘스트 깨고 선물 받자!" },
  degree: { img: "/posters/degree_2027.jpg", title: "2027 임직원 학위연계프로그램 · 배워서 남 주나? 나도 졸업장 따보자" },
};
const PAIR = ["quest", "degree"]; // 나란히 붙일 순서 (보는 사람 기준 왼쪽 → 오른쪽)

// 한 쌍의 포스터를 벽에 나란히: 가운데 (cx, cz), rot = 포스터가 바라보는 방향
function pair(floor, cx, cz, rot, width = 0.85, h = 1.6, gap = 0.12) {
  // 포스터를 보는 사람 기준 오른쪽 방향
  const rx = Math.cos(rot);
  const rz = -Math.sin(rot);
  return PAIR.map((kind, i) => {
    const off = (i - 0.5) * (width + gap);
    return { floor, kind, position: [cx + rx * off, h, cz + rz * off], rot, width };
  });
}

export const POSTER_SPOTS = [
  // 1층: 엘리베이터 홀 북쪽 벽 (AED 왼쪽) · 정문 회전문 들어오자마자 왼쪽 벽
  ...pair("1F", -7.72, 4.67, 0),
  ...pair("1F", -2.28, 9.22, Math.PI / 2, 0.6, 1.55, 0.08),
  // 6층: 엘리베이터 홀 게시판
  ...pair("6F", 1.4, 13.38, Math.PI),
  // 7·8·9층: 엘리베이터 홀 게시판
  ...["7F", "8F", "9F"].flatMap((f) => pair(f, 1.95, 13.38, Math.PI)),
  // 7·8·9층: 휴게실 패턴 유리벽 (복도 쪽, 유리 기둥 사이 첫 칸)
  ...["7F", "8F", "9F"].flatMap((f) => pair(f, 1.655, -3.75, -Math.PI / 2, 0.7, 1.3, 0.1)),
];

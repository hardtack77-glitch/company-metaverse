// 🐉 월드 보스 레이드 — 수비 타임 문제 은행
//  - 지금은 테스트용 공감상담 문제 (공감 응대 챌린지 문제 10개 + 추가 5개)
//  - 실제 문제로 바꾸려면 RAID_CUSTOM 에 { q: "문제", options: ["보기1", "보기2", "보기3", "보기4"], answer: 정답번호(0부터), why: "해설" } 형태로 넣으면
//    그 문제들만 사용해요 (15개 이상 권장 · 레이드마다 섞어서 출제)
import { EMPATHY_QUESTIONS } from "./empathy.js";

export const RAID_CUSTOM = [];

const EXTRA = [
  {
    q: "고객이 \"아까 상담사는 된다고 했는데 왜 말이 달라요?\"라고 화를 내요. 가장 먼저 할 말은?",
    options: ["\"그 상담사가 잘못 안내한 것 같습니다.\"", "\"안내가 달라서 많이 당황스러우셨죠. 정말 죄송합니다. 정확히 확인해서 바로잡아 드릴게요.\"", "\"규정상 안 되는 부분입니다.\"", "\"녹취를 먼저 확인해 보겠습니다. 기다려 주세요.\""],
    answer: 1,
    why: "책임 떠넘기기 대신 고객이 느낀 혼란을 먼저 인정하고, 바로잡겠다는 약속을 했어요.",
  },
  {
    q: "공감 표현으로 가장 알맞은 것은?",
    options: ["\"네, 네, 알겠습니다.\"", "\"그건 고객님 사정이시고요.\"", "\"얼마나 불편하셨을지 충분히 이해됩니다.\"", "\"원래 다들 그렇게 쓰세요.\""],
    answer: 2,
    why: "고객의 감정을 구체적으로 알아주는 말이 공감의 시작이에요.",
  },
  {
    q: "어르신 고객이 설명을 여러 번 되물으세요. 가장 좋은 응대는?",
    options: ["같은 설명을 더 빠르게 반복한다", "\"아까 말씀드렸는데요\"라고 알려 드린다", "천천히, 쉬운 말로 한 단계씩 같이 따라 해 본다", "자녀분께 대신 전화해 달라고 한다"],
    answer: 2,
    why: "속도를 늦추고 쉬운 말로 함께 해 보는 게 어르신 고객에게 가장 큰 배려예요.",
  },
  {
    q: "고객이 요금이 너무 많이 나왔다며 해지하겠다고 해요. 가장 좋은 첫 응대는?",
    options: ["\"해지 접수 도와드리겠습니다.\"", "\"요금이 예상보다 많이 나와서 놀라셨겠어요. 어떤 부분 때문인지 같이 확인해 볼게요.\"", "\"사용하신 만큼 나온 겁니다.\"", "\"위약금이 있는데 괜찮으세요?\""],
    answer: 1,
    why: "놀란 마음을 먼저 알아주고, 원인을 함께 찾겠다고 하면 해지보다 해결로 대화가 이어져요.",
  },
  {
    q: "통화 마무리 멘트로 가장 공감 있는 것은?",
    options: ["\"더 문의 없으시면 끊겠습니다.\"", "\"감사합니다.\"", "\"오늘 불편 드려 죄송했고, 같은 문제가 또 생기면 언제든 편하게 연락 주세요.\"", "\"다음부터는 홈페이지를 이용해 주세요.\""],
    answer: 2,
    why: "마지막까지 고객의 불편을 기억하고, 다음에도 도와드리겠다는 마음을 전했어요.",
  },
];

// 공감 응대 챌린지 문제 → 4지선다 (가장 공감하는 답이 정답)
const FROM_EMPATHY = EMPATHY_QUESTIONS.map((e) => ({
  q: `고객: "${e.customer}"\n가장 공감하는 응대는?`,
  options: [e.options.best, e.options.ok, e.options.bad],
  answer: 0,
  why: e.why,
}));

const shuffle = (a) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

// 레이드 한 번에 쓸 문제 n개 (보기 순서도 섞음)
export function pickRaidQuestions(n) {
  const bank = RAID_CUSTOM.length ? RAID_CUSTOM : [...FROM_EMPATHY, ...EXTRA];
  const out = [];
  while (out.length < n) out.push(...shuffle(bank));
  return out.slice(0, n).map((x) => {
    const order = shuffle(x.options.map((_, i) => i));
    return { q: x.q, options: order.map((i) => x.options[i]), answer: order.indexOf(x.answer), why: x.why };
  });
}

// 🐉 월드 보스 레이드 (테스트) — 1층 로비에 "번아웃 드래곤"이 나타나요
//  흐름: 모집(참가 버튼) → [공격 30초 → 수비 5문제] × 3턴 → 결과
//  - 공격: 보스 주변의 빛나는 구역에 서서 ✈️ 종이비행기를 던지면 명중 (구역은 7초마다 바뀜 → 움직이며 공격)
//          이번 턴 목표 데미지를 채우면 공격 타임이 바로 끝나요
//  - 수비: 보스가 내는 문제를 맞히면 무사, 틀리거나 시간 초과면 체력 -20% (5번 틀리면 전투 불능)
//  - 보스 체력 = 참가자 수 × HITS_PER_PLAYER × 3턴 (참가자 수에 따라 자동 조절)
//  - 관리자 페이지 /admin/raid?key=관리자키 에서 시작·중지
import { pickRaidQuestions } from "./raid_questions.js";

export const RAID_CFG = {
  floor: "1F",
  center: [0.4, 0, 4.6], // 1층 로비 가운데 (웹 좌표)
  rInner: 1.0, // 너무 붙으면 안 맞음
  rOuter: 3.4, // 이보다 멀면 안 닿음
  recruitSec: 45, // 참가 모집 시간
  attackSec: 30,
  questionSec: 12,
  revealSec: 3, // 정답 공개 시간
  turns: 3,
  questionsPerTurn: 5,
  hitsPerPlayer: 6, // 한 턴에 1인당 필요한 명중 수 (보스 체력 조절)
  zoneSec: 7, // 약점 구역이 바뀌는 간격
  throwCooldownMs: 350,
  rewardWin: 100, // 승리 시 참가자 포인트 (회원만)
  rewardLose: 20, // 패배해도 참가 포인트
};
if (process.env.RAID_FAST) Object.assign(RAID_CFG, { attackSec: 8, questionSec: 3, revealSec: 1, zoneSec: 3 }); // 개발용 빠른 테스트
const ZONES = ["남쪽", "동쪽", "북쪽", "서쪽"]; // 0: +z, 1: +x, 2: -z, 3: -x (웹 좌표)

export function createRaid({ io, players, addPoints, pushNews }) {
  const C = RAID_CFG;
  let S = idle();
  function idle() {
    return { phase: "idle", parts: new Map() };
  }
  const now = () => Date.now();
  const partList = () =>
    [...S.parts.values()]
      .sort((a, b) => b.hits - a.hits)
      .map(({ id, name, hp, alive, hits }) => ({ id, name, hp, alive, hits }));

  function view() {
    if (S.phase === "idle") return { phase: "idle" };
    const v = {
      phase: S.phase,
      endsAt: S.endsAt,
      turn: S.turn,
      turns: C.turns,
      bossHp: S.bossHp,
      bossMax: S.bossMax,
      turnDmg: S.turnDmg,
      turnTarget: S.turnTarget,
      zone: S.zone,
      zoneName: ZONES[S.zone],
      zoneEndsAt: S.zoneEndsAt,
      center: C.center,
      rInner: C.rInner,
      rOuter: C.rOuter,
      parts: partList(),
      result: S.result || null,
    };
    if (S.phase === "defense" && S.question) {
      v.question = { n: S.qIndex + 1, of: C.questionsPerTurn, q: S.question.q, options: S.question.options, endsAt: S.qEndsAt };
      if (S.reveal) v.reveal = { answer: S.question.answer, why: S.question.why };
    }
    return v;
  }
  const broadcast = () => io.emit("raidState", view());

  function start({ recruitSec } = {}) {
    if (S.phase !== "idle" && S.phase !== "end") return "이미 레이드가 진행 중이에요.";
    S = idle();
    S.phase = "recruit";
    S.endsAt = now() + (recruitSec ?? C.recruitSec) * 1000;
    pushNews("🐉", "1층 로비에 번아웃 드래곤이 나타났어요! 지금 모여서 레이드에 참가하세요!");
    io.emit("raidAlert", { message: "🐉 1층 로비에 번아웃 드래곤 출현! 1층 로비에서 ⚔️ 레이드 참가를 눌러 주세요!" });
    broadcast();
    return null;
  }
  function stop() {
    S = idle();
    broadcast();
  }

  function beginBattle() {
    const n = S.parts.size;
    if (!n) {
      pushNews("🐉", "아무도 오지 않아 번아웃 드래곤이 돌아갔어요… 다음엔 같이 싸워요!");
      S = idle();
      return broadcast();
    }
    S.turnTarget = Math.max(8, n * C.hitsPerPlayer);
    S.bossMax = S.turnTarget * C.turns;
    S.bossHp = S.bossMax;
    S.turn = 0;
    S.questions = pickRaidQuestions(C.turns * C.questionsPerTurn);
    nextAttack();
  }
  function setZone() {
    let z;
    do z = Math.floor(Math.random() * 4);
    while (z === S.zone);
    S.zone = z;
    S.zoneEndsAt = Math.min(now() + C.zoneSec * 1000, S.endsAt);
  }
  function nextAttack() {
    S.turn += 1;
    S.phase = "attack";
    S.turnDmg = 0;
    S.endsAt = now() + C.attackSec * 1000;
    S.zone = -1;
    setZone();
    broadcast();
  }
  function beginDefense() {
    S.phase = "defense";
    S.qIndex = -1;
    nextQuestion();
  }
  function nextQuestion() {
    S.qIndex += 1;
    S.question = S.questions[(S.turn - 1) * C.questionsPerTurn + S.qIndex];
    S.answers = new Map();
    S.reveal = false;
    S.qEndsAt = now() + C.questionSec * 1000;
    S.endsAt = S.qEndsAt;
    broadcast();
  }
  function revealQuestion() {
    S.reveal = true;
    for (const part of S.parts.values()) {
      if (!part.alive) continue;
      if (S.answers.get(part.key) !== S.question.answer) {
        part.hp = Math.max(0, part.hp - 20);
        part.wrong += 1;
        if (part.hp <= 0) part.alive = false;
      }
    }
    S.endsAt = now() + C.revealSec * 1000;
    broadcast();
  }
  function finish(win) {
    S.phase = "end";
    S.result = { win, at: now() };
    S.endsAt = now() + 20000;
    const alive = [...S.parts.values()].filter((x) => x.alive).length;
    for (const part of S.parts.values()) {
      const p = [...players.values()].find((x) => x.key === part.key);
      if (p?.empNo) addPoints(p, win ? C.rewardWin : C.rewardLose, win ? "🐉 레이드 승리 보상" : "🐉 레이드 참가 보상");
    }
    const mvp = partList()[0];
    pushNews(
      "🐉",
      win
        ? `번아웃 드래곤 토벌 성공! 용사 ${S.parts.size}명 중 ${alive}명 생존${mvp ? ` · MVP ${mvp.name}(${mvp.hits}회 명중)` : ""}`
        : `번아웃 드래곤 토벌 실패… 다음엔 꼭 이겨요! (참가 ${S.parts.size}명)`
    );
    broadcast();
  }

  // 0.25초마다 시간 확인
  setInterval(() => {
    if (S.phase === "idle") return;
    const t = now();
    if (S.phase === "recruit" && t >= S.endsAt) return beginBattle();
    if (S.phase === "attack") {
      if (t >= S.endsAt) return beginDefense();
      if (t >= S.zoneEndsAt) {
        setZone();
        broadcast();
      }
      return;
    }
    if (S.phase === "defense" && t >= S.endsAt) {
      if (!S.reveal) return revealQuestion();
      if (![...S.parts.values()].some((x) => x.alive)) return finish(false);
      if (S.qIndex + 1 < C.questionsPerTurn) return nextQuestion();
      if (S.turn >= C.turns) return finish(false);
      return nextAttack();
    }
    if (S.phase === "end" && t >= S.endsAt) {
      S = idle();
      broadcast();
    }
  }, 250);

  function bind(socket) {
    socket.on("raidState", (_, ack) => typeof ack === "function" && ack(view()));
    socket.on("raidJoin", (_, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      const p = players.get(socket.id);
      if (!p) return reply({ ok: false, message: "먼저 입장해 주세요." });
      if (S.phase !== "recruit") return reply({ ok: false, message: "지금은 참가 모집 시간이 아니에요." });
      if (p.floor !== C.floor) return reply({ ok: false, message: "1층 로비로 와서 참가해 주세요!" });
      const old = S.parts.get(p.key);
      if (old) old.id = socket.id;
      else S.parts.set(p.key, { key: p.key, id: socket.id, name: p.name, hp: 100, alive: true, hits: 0, wrong: 0, lastThrow: 0 });
      broadcast();
      reply({ ok: true, message: "⚔️ 레이드 참가 완료! 전투가 곧 시작돼요." });
    });
    socket.on("raidThrow", (_, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      const p = players.get(socket.id);
      const part = p && S.parts.get(p.key);
      if (!part || S.phase !== "attack") return reply({ ok: false });
      if (!part.alive) return reply({ ok: false, message: "전투 불능 상태예요…" });
      if (p.floor !== C.floor) return reply({ ok: false, message: "1층 로비로 돌아가 주세요!" });
      const t = now();
      if (t - part.lastThrow < C.throwCooldownMs) return reply({ ok: false, cool: true });
      part.lastThrow = t;
      part.id = socket.id;
      const dx = p.position[0] - C.center[0];
      const dz = p.position[2] - C.center[2];
      const dist = Math.hypot(dx, dz);
      // 약점 구역: 보스 중심에서 본 방향이 활성 구역(90도) 안 + 거리 범위 안
      const ang = Math.atan2(dx, dz); // 0: +z
      const zoneAng = (S.zone * Math.PI) / 2;
      const diff = Math.abs(Math.atan2(Math.sin(ang - zoneAng), Math.cos(ang - zoneAng)));
      const inZone = diff <= Math.PI / 4 && dist >= C.rInner && dist <= C.rOuter;
      io.to(C.floor).emit("raidPlane", { id: socket.id, from: [p.position[0], p.position[2]], hit: inZone });
      if (!inZone) return reply({ ok: true, hit: false, message: dist > C.rOuter ? "너무 멀어요! 보스에게 다가가세요" : `빗나감! 빛나는 ${ZONES[S.zone]} 구역에서 던지세요` });
      part.hits += 1;
      S.turnDmg += 1;
      S.bossHp = Math.max(0, S.bossHp - 1);
      reply({ ok: true, hit: true });
      if (S.bossHp <= 0) return finish(true);
      if (S.turnDmg >= S.turnTarget) return beginDefense(); // 이번 턴 목표 달성 → 바로 수비
      // 너무 잦은 전체 방송을 막기 위해 4번에 1번 + 마지막 근처만 상태 갱신
      if (S.turnDmg % 4 === 0 || S.turnTarget - S.turnDmg < 4) broadcast();
    });
    socket.on("raidAnswer", ({ n, choice } = {}, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      const p = players.get(socket.id);
      const part = p && S.parts.get(p.key);
      if (!part || S.phase !== "defense" || S.reveal || n !== S.qIndex + 1) return reply({ ok: false });
      if (!part.alive) return reply({ ok: false });
      if (!S.answers.has(part.key)) S.answers.set(part.key, Number(choice));
      reply({ ok: true });
    });
  }

  return { bind, start, stop, view, onRejoin: (p) => {
    const part = S.parts.get(p.key);
    if (part) part.id = p.id;
  } };
}

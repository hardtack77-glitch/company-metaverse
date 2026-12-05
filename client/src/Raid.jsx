// 🐉 월드 보스 레이드 (테스트) — 1층 로비의 "번아웃 드래곤"
//  RaidScene: 3D (보스 · 약점 구역 · 날아가는 종이비행기)  /  RaidHud: 화면 위 안내 · 던지기 버튼 · 수비 문제
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { socket } from "./socket.js";
import { startAction } from "./actions.js";

const ZONE_ANGLE = (z) => (z * Math.PI) / 2; // 0: +z, 1: +x, 2: -z, 3: -x
const zoneDir = (z) => [Math.sin(ZONE_ANGLE(z)), Math.cos(ZONE_ANGLE(z))];

/* ───────── 3D ───────── */
const PLANE_GEO = (() => {
  const g = new THREE.BufferGeometry();
  const v = new Float32Array([0, 0, 0.16, -0.1, 0, -0.1, 0, 0.02, -0.06, 0, 0, 0.16, 0, 0.02, -0.06, 0.1, 0, -0.1]);
  g.setAttribute("position", new THREE.BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
})();
const PLANE_MAT = new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.15 });

export function RaidScene({ raid }) {
  const C = raid.center;
  const boss = useRef();
  const body = useRef();
  const wingL = useRef();
  const wingR = useRef();
  const weak = useRef();
  const flash = useRef(0);
  const planesG = useRef();
  const planes = useRef([]);
  const zone = raid.zone ?? 0;
  const [wx, wz] = zoneDir(zone);
  const fighting = raid.phase === "attack" || raid.phase === "defense";
  const dead = raid.phase === "end" && raid.result?.win;

  // 날아가는 종이비행기 (서버가 알려 준 던지기마다)
  useEffect(() => {
    const on = ({ id, from, hit }) => {
      startAction(id, "throw"); // 던지는 팔 동작
      if (!planesG.current) return;
      const mesh = new THREE.Mesh(PLANE_GEO, PLANE_MAT);
      const start = new THREE.Vector3(from[0], 1.5, from[1]);
      const [zx, zz] = zoneDir(raidRef.current.zone ?? 0);
      const end = hit
        ? new THREE.Vector3(C[0] + zx * 0.85, 1.45, C[2] + zz * 0.85)
        : new THREE.Vector3(C[0] + (Math.random() - 0.5) * 3.2, 0.1, C[2] + (Math.random() - 0.5) * 3.2);
      mesh.position.copy(start);
      planesG.current.add(mesh);
      planes.current.push({ mesh, start, end, born: performance.now() / 1000, hit });
      if (planes.current.length > 40) planesG.current.remove(planes.current.shift().mesh);
    };
    socket.on("raidPlane", on);
    return () => socket.off("raidPlane", on);
  }, []); // eslint-disable-line
  const raidRef = useRef(raid);
  raidRef.current = raid;

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const now = performance.now() / 1000;
    planes.current = planes.current.filter((p) => {
      const k = (now - p.born) / 0.55;
      if (k >= 1) {
        planesG.current?.remove(p.mesh);
        if (p.hit) flash.current = 1;
        return false;
      }
      p.mesh.position.lerpVectors(p.start, p.end, k);
      p.mesh.position.y += Math.sin(k * Math.PI) * 0.6;
      p.mesh.lookAt(p.end);
      return true;
    });
    if (boss.current) {
      boss.current.position.y = dead ? Math.max(-2.2, boss.current.position.y - dt * 1.2) : Math.sin(t * 1.6) * 0.08;
      boss.current.rotation.z = dead ? Math.min(1.2, boss.current.rotation.z + dt * 0.8) : 0;
    }
    if (wingL.current) wingL.current.rotation.z = 0.5 + Math.sin(t * 6) * 0.35;
    if (wingR.current) wingR.current.rotation.z = -0.5 - Math.sin(t * 6) * 0.35;
    if (weak.current) {
      const s = 1 + Math.sin(t * 6) * 0.18;
      weak.current.scale.set(s, s, s);
    }
    if (body.current) {
      flash.current = Math.max(0, flash.current - dt * 4);
      body.current.material.emissive.setRGB(flash.current, 0.1 * flash.current, 0.2 * flash.current);
    }
  });

  // 약점 구역 바닥 표시 (부채꼴)
  const sector = useMemo(() => {
    const phi = ZONE_ANGLE(zone);
    return new THREE.RingGeometry(raid.rInner, raid.rOuter, 40, 1, phi - Math.PI / 2 - Math.PI / 4, Math.PI / 2);
  }, [zone, raid.rInner, raid.rOuter]);

  const pct = raid.bossMax ? Math.max(0, raid.bossHp) / raid.bossMax : 1;
  return (
    <group>
      <group position={[C[0], 0, C[2]]}>
        {/* 싸움 구역 경계 */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
          <ringGeometry args={[raid.rOuter - 0.04, raid.rOuter, 64]} />
          <meshBasicMaterial color="#a78bfa" transparent opacity={0.6} />
        </mesh>
        {raid.phase === "attack" && (
          <mesh geometry={sector} rotation-x={-Math.PI / 2} position-y={0.03}>
            <meshBasicMaterial color="#facc15" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        )}
        <group ref={boss}>
          {/* 번아웃 드래곤 (보라색 몸통 · 뿔 · 날개) */}
          <mesh ref={body} position-y={1.25} scale={[1, 1.15, 0.9]} castShadow>
            <sphereGeometry args={[0.95, 28, 22]} />
            <meshStandardMaterial color="#6d28d9" roughness={0.55} emissive="#000000" />
          </mesh>
          <mesh position={[0, 1.05, 0.62]} scale={[0.7, 0.75, 0.4]}>
            <sphereGeometry args={[0.7, 20, 16]} />
            <meshStandardMaterial color="#c4b5fd" />
          </mesh>
          {[-0.32, 0.32].map((x) => (
            <group key={x} position={[x, 1.72, 0.66]}>
              <mesh>
                <sphereGeometry args={[0.2, 16, 12]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
              <mesh position={[0, -0.03, 0.15]}>
                <sphereGeometry args={[0.09, 12, 10]} />
                <meshStandardMaterial color={dead ? "#6b7280" : "#111827"} />
              </mesh>
              <mesh position={[0, 0.2, 0.1]} rotation-z={x < 0 ? -0.5 : 0.5}>
                <boxGeometry args={[0.32, 0.06, 0.06]} />
                <meshStandardMaterial color="#1f2937" />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 1.38, 0.86]} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.16, 0.035, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
          {[-0.45, 0.45].map((x) => (
            <mesh key={x} position={[x, 2.35, 0]} rotation-z={x < 0 ? 0.35 : -0.35}>
              <coneGeometry args={[0.14, 0.5, 10]} />
              <meshStandardMaterial color="#fde68a" />
            </mesh>
          ))}
          <mesh ref={wingL} position={[-0.95, 1.6, -0.2]}>
            <boxGeometry args={[0.9, 0.06, 0.6]} />
            <meshStandardMaterial color="#4c1d95" />
          </mesh>
          <mesh ref={wingR} position={[0.95, 1.6, -0.2]}>
            <boxGeometry args={[0.9, 0.06, 0.6]} />
            <meshStandardMaterial color="#4c1d95" />
          </mesh>
          {/* 약점 (빛나는 구슬) */}
          {raid.phase === "attack" && (
            <mesh ref={weak} position={[wx * 0.92, 1.45, wz * 0.92]}>
              <sphereGeometry args={[0.2, 16, 12]} />
              <meshBasicMaterial color="#fde047" />
            </mesh>
          )}
          {raid.phase === "attack" && <pointLight position={[wx * 1.2, 1.5, wz * 1.2]} color="#fde047" intensity={2} distance={3} />}
          <Html position={[0, 3.0, 0]} center distanceFactor={9} zIndexRange={[20, 0]}>
            <div style={S.bossTag}>
              <div style={{ fontWeight: 900, fontSize: 15 }}>🐉 번아웃 드래곤</div>
              {fighting || raid.phase === "end" ? (
                <div style={S.bar}>
                  <div style={{ ...S.barFill, width: `${pct * 100}%` }} />
                  <span style={S.barText}>
                    {Math.max(0, raid.bossHp)} / {raid.bossMax}
                  </span>
                </div>
              ) : (
                <div style={{ fontSize: 12 }}>⚔️ 용사 모집 중…</div>
              )}
            </div>
          </Html>
        </group>
      </group>
      <group ref={planesG} />
    </group>
  );
}

/* ───────── 화면 위 (DOM) ───────── */
export function RaidHud({ raid, me, floor, onToast }) {
  const [, tick] = useState(0);
  const [picked, setPicked] = useState(null); // 이번 문제에서 고른 보기
  const [feedback, setFeedback] = useState("");
  const [joining, setJoining] = useState(false);
  const fbTimer = useRef();
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);
  const qn = raid.question?.n;
  const qTurn = raid.turn;
  useEffect(() => setPicked(null), [qn, qTurn]);

  const mine = raid.parts?.find((p) => p.id === me?.id);
  const left = Math.max(0, Math.ceil(((raid.endsAt || 0) - Date.now()) / 1000));
  const on1F = floor === "1F";
  const say = (t) => {
    setFeedback(t);
    clearTimeout(fbTimer.current);
    fbTimer.current = setTimeout(() => setFeedback(""), 1300);
  };

  const join = () => {
    if (joining) return;
    setJoining(true);
    socket.emit("raidJoin", null, (r) => {
      setJoining(false);
      onToast?.(r?.message || "");
    });
  };
  const throwPlane = () => {
    socket.emit("raidThrow", null, (r) => {
      if (!r || r.cool) return;
      if (r.hit) say("💥 명중!");
      else if (r.message) say(r.message);
    });
  };
  const answer = (i) => {
    if (picked !== null || raid.reveal) return;
    setPicked(i);
    socket.emit("raidAnswer", { n: raid.question.n, choice: i }, () => {});
  };

  const hearts = (hp) => "❤️".repeat(Math.round(hp / 20)) + "🖤".repeat(5 - Math.round(hp / 20));
  const bossPct = raid.bossMax ? Math.max(0, raid.bossHp) / raid.bossMax : 1;

  // ── 모집 ──
  if (raid.phase === "recruit") {
    return (
      <div style={S.top}>
        <div style={S.title}>🐉 번아웃 드래곤 출현! · {left}초 뒤 전투 시작</div>
        <div style={S.sub}>참가 {raid.parts?.length || 0}명 · 1층 로비에서 참가할 수 있어요</div>
        {mine ? (
          <div style={S.joined}>✅ 참가 완료! 보스 근처에서 기다려 주세요</div>
        ) : on1F ? (
          <button style={S.joinBtn} onClick={join} disabled={joining}>
            ⚔️ 레이드 참가
          </button>
        ) : (
          <div style={S.sub}>🛗 엘리베이터나 계단으로 1층 로비에 오세요!</div>
        )}
      </div>
    );
  }

  // ── 결과 ──
  if (raid.phase === "end") {
    const win = raid.result?.win;
    const top = (raid.parts || []).slice(0, 3);
    return (
      <div style={{ ...S.top, background: win ? "rgba(22,101,52,.92)" : "rgba(55,65,81,.92)" }}>
        <div style={S.title}>{win ? "🎉 번아웃 드래곤 토벌 성공!" : "😢 토벌 실패… 다음엔 꼭!"}</div>
        {mine && <div style={S.sub}>{win ? "승리 보상 +100P (회원)" : "참가 보상 +20P (회원)"}</div>}
        {top.length > 0 && <div style={S.sub}>🏅 {top.map((p, i) => `${i + 1}위 ${p.name}(${p.hits})`).join(" · ")}</div>}
      </div>
    );
  }

  const header = (
    <div style={S.top}>
      <div style={S.title}>
        🐉 {raid.phase === "attack" ? "공격 타임" : "수비 타임"} · {raid.turn}/{raid.turns}턴 · {left}초
      </div>
      <div style={S.hpRow}>
        <div style={S.hpBar}>
          <div style={{ ...S.hpFill, width: `${bossPct * 100}%` }} />
        </div>
        <span style={S.hpTxt}>{Math.max(0, raid.bossHp)}</span>
      </div>
      {raid.phase === "attack" && (
        <div style={S.sub}>
          이번 턴 {raid.turnDmg}/{raid.turnTarget} · 약점: <b style={{ color: "#fde047" }}>{raid.zoneName}</b> 구역 (
          {Math.max(0, Math.ceil(((raid.zoneEndsAt || 0) - Date.now()) / 1000))}초 뒤 바뀜)
        </div>
      )}
      {mine && (
        <div style={S.sub}>
          내 체력 {mine.alive ? hearts(mine.hp) : "💀 전투 불능"} · 명중 {mine.hits}
        </div>
      )}
      {!mine && <div style={S.sub}>👀 관전 중 — 다음 레이드에 참가해 주세요!</div>}
    </div>
  );

  // ── 공격 ──
  if (raid.phase === "attack") {
    return (
      <>
        {header}
        {mine?.alive && on1F && (
          <>
            <div style={S.hint}>노랗게 빛나는 구역에 서서 던지세요!</div>
            <button
              style={S.throwBtn}
              onPointerDown={(e) => {
                e.preventDefault();
                throwPlane();
              }}
            >
              ✈️
              <br />
              던지기
            </button>
          </>
        )}
        {feedback && <div style={S.feedback}>{feedback}</div>}
      </>
    );
  }

  // ── 수비 (문제) ──
  const q = raid.question;
  const qLeft = Math.max(0, Math.ceil(((q?.endsAt || 0) - Date.now()) / 1000));
  return (
    <>
      {header}
      {q && mine?.alive !== false && mine && (
        <div style={S.qBack}>
          <div style={S.qCard}>
            <div style={S.qHead}>
              🐉 드래곤의 질문 {q.n}/{q.of} {raid.reveal ? "" : `· ⏱ ${qLeft}초`}
            </div>
            <div style={S.qText}>{q.q}</div>
            <div style={S.opts}>
              {q.options.map((o, i) => {
                const isAns = raid.reveal && raid.reveal.answer === i;
                const isMine = picked === i;
                const bg = raid.reveal ? (isAns ? "#16a34a" : isMine ? "#dc2626" : "#f3f4f6") : isMine ? "#e6007e" : "#f3f4f6";
                const fg = (raid.reveal && (isAns || isMine)) || (!raid.reveal && isMine) ? "#fff" : "#111827";
                return (
                  <button key={i} style={{ ...S.opt, background: bg, color: fg }} onClick={() => answer(i)}>
                    {i + 1}. {o}
                  </button>
                );
              })}
            </div>
            {raid.reveal ? (
              <div style={S.why}>
                {picked === raid.reveal.answer ? "🛡️ 정답! 공격을 막았어요." : "💥 앗! 체력 -20%"} <br />
                <span style={{ color: "#4b5563" }}>{raid.reveal.why}</span>
              </div>
            ) : (
              <div style={S.why}>{picked === null ? "정답을 고르면 드래곤의 공격을 막아요! (시간 초과 = 틀림)" : "선택 완료! 정답 발표를 기다려요…"}</div>
            )}
            <div style={{ textAlign: "center", fontSize: 13, marginTop: 6 }}>내 체력 {mine.alive ? hearts(mine.hp) : "💀"}</div>
          </div>
        </div>
      )}
      {mine && !mine.alive && <div style={S.dead}>💀 전투 불능 — 동료들을 응원해 주세요!</div>}
    </>
  );
}

const S = {
  bossTag: { background: "rgba(17,24,39,.85)", color: "#fff", borderRadius: 10, padding: "4px 10px", textAlign: "center", minWidth: 150, pointerEvents: "none" },
  bar: { position: "relative", height: 12, background: "#374151", borderRadius: 6, overflow: "hidden", marginTop: 3 },
  barFill: { position: "absolute", inset: 0, background: "linear-gradient(90deg,#ef4444,#f97316)", transition: "width .2s" },
  barText: { position: "relative", fontSize: 10, fontWeight: 800 },
  top: { position: "absolute", top: 50, left: "50%", transform: "translateX(-50%)", zIndex: 30, width: "min(92vw, 420px)", background: "rgba(76,29,149,.92)", color: "#fff", borderRadius: 14, padding: "8px 12px", textAlign: "center", boxShadow: "0 6px 20px rgba(0,0,0,.35)", pointerEvents: "auto" },
  title: { fontWeight: 900, fontSize: 15 },
  sub: { fontSize: 12, marginTop: 3, opacity: 0.95 },
  joined: { fontSize: 13, fontWeight: 800, marginTop: 6, color: "#bbf7d0" },
  joinBtn: { marginTop: 8, border: 0, borderRadius: 999, padding: "10px 22px", background: "#facc15", color: "#4c1d95", fontWeight: 900, fontSize: 16 },
  hpRow: { display: "flex", alignItems: "center", gap: 6, marginTop: 5 },
  hpBar: { flex: 1, height: 12, background: "#1f2937", borderRadius: 6, overflow: "hidden" },
  hpFill: { height: "100%", background: "linear-gradient(90deg,#ef4444,#f97316)", transition: "width .2s" },
  hpTxt: { fontSize: 12, fontWeight: 800, minWidth: 30 },
  hint: { position: "absolute", bottom: 250, right: 16, zIndex: 30, background: "rgba(0,0,0,.6)", color: "#fde047", fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 999 },
  throwBtn: { position: "absolute", bottom: 140, right: 16, zIndex: 30, width: 96, height: 96, borderRadius: 999, border: "4px solid #fff", background: "radial-gradient(circle,#facc15,#f59e0b)", color: "#4c1d95", fontWeight: 900, fontSize: 18, lineHeight: 1.1, boxShadow: "0 6px 18px rgba(0,0,0,.4)", touchAction: "manipulation" },
  feedback: { position: "absolute", bottom: 250, left: "50%", transform: "translateX(-50%)", zIndex: 31, background: "rgba(17,24,39,.85)", color: "#fff", fontWeight: 800, fontSize: 15, padding: "6px 14px", borderRadius: 999, whiteSpace: "nowrap" },
  qBack: { position: "absolute", inset: 0, zIndex: 40, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "flex-end", justifyContent: "center", padding: 10 },
  qCard: { width: "100%", maxWidth: 460, maxHeight: "72vh", overflowY: "auto", background: "#fff", borderRadius: 16, padding: 14, color: "#111827" },
  qHead: { fontSize: 13, fontWeight: 900, color: "#6d28d9", marginBottom: 6 },
  qText: { fontSize: 14, fontWeight: 700, lineHeight: 1.5, whiteSpace: "pre-line", marginBottom: 8 },
  opts: { display: "flex", flexDirection: "column", gap: 6 },
  opt: { textAlign: "left", border: 0, borderRadius: 10, padding: "9px 10px", fontSize: 13, lineHeight: 1.4 },
  why: { fontSize: 12, marginTop: 8, lineHeight: 1.5, fontWeight: 700 },
  dead: { position: "absolute", bottom: 160, left: "50%", transform: "translateX(-50%)", zIndex: 30, background: "rgba(17,24,39,.85)", color: "#fca5a5", fontWeight: 800, fontSize: 14, padding: "8px 14px", borderRadius: 12 },
};

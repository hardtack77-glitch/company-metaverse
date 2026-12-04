// 🎓 임직원 학위연계프로그램 신청 (채용담당자 메뉴) → 담당자가 관리자 페이지에서 확인 후 연락
import { useState } from "react";
import { degreeApply } from "./socket.js";

export default function DegreeApply({ me, onClose }) {
  const [phone, setPhone] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy || !text.trim()) return setMsg(text.trim() ? "" : "문의 내용을 입력해 주세요.");
    setBusy(true);
    const r = await degreeApply(phone.trim(), text.trim());
    setBusy(false);
    setMsg(r.message || "");
    if (r.ok) setDone(true);
  };

  return (
    <div style={S.back}>
      <form style={S.card} onSubmit={submit}>
        <div style={S.top}>
          <b>🎓 2027 임직원 학위연계프로그램 신청</b>
          <button type="button" style={S.x} onClick={onClose} aria-label="닫기">
            ✕
          </button>
        </div>
        {done ? (
          <div style={S.doneBox}>
            <div style={{ fontSize: 40 }}>📨</div>
            <b style={{ fontSize: 16 }}>신청이 접수됐어요!</b>
            <p style={S.p}>담당자가 확인한 뒤 실제로 연락드릴게요.<br />급한 문의는 김승현M(hardtack77)에게 해 주세요.</p>
            <button type="button" style={S.btn} onClick={onClose}>
              확인
            </button>
          </div>
        ) : (
          <>
            <p style={S.p}>
              배워서 남 주나? 나도 졸업장 따보자! 🎓<br />
              궁금한 점이나 신청 내용을 남겨 주시면 담당자가 확인 후 연락드려요.
              <br />
              <span style={{ color: "#be185d" }}>1차 설명회 12/17 18:10~18:30 (다과 제공)</span>
            </p>
            <div style={S.who}>
              신청자: <b>{me?.name}</b> <span style={{ color: "#6b7280" }}>(사번 {me?.empNo || "-"})</span>
            </div>
            <input style={S.input} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="연락받을 번호 (선택 · 비우면 사내 메신저로 연락)" inputMode="tel" maxLength={30} />
            <textarea
              style={S.area}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={"문의 사항을 적어 주세요.\n예) 신청하고 싶어요 / 학비 지원이 궁금해요 / 설명회 참석할게요"}
              maxLength={500}
            />
            <div style={S.count}>{text.length} / 500</div>
            {msg && <p style={S.err}>{msg}</p>}
            <button type="submit" style={S.btn} disabled={busy}>
              {busy ? "보내는 중…" : "신청·문의 보내기"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}

const S = {
  back: { position: "absolute", inset: 0, zIndex: 45, background: "rgba(0,0,0,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 },
  card: { width: "100%", maxWidth: 420, maxHeight: "94vh", overflowY: "auto", background: "#fff", borderRadius: 18, padding: 16, boxSizing: "border-box", color: "#111827" },
  top: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 16, marginBottom: 6 },
  x: { border: 0, background: "#f3f4f6", borderRadius: 999, width: 32, height: 32, fontSize: 15 },
  p: { fontSize: 13, color: "#4b5563", lineHeight: 1.5, margin: "6px 0 10px" },
  who: { fontSize: 13, background: "#f9fafb", borderRadius: 10, padding: "8px 10px", marginBottom: 8 },
  input: { width: "100%", boxSizing: "border-box", fontSize: 16, padding: "10px 12px", borderRadius: 10, border: "1px solid #d1d5db", marginBottom: 8 },
  area: { width: "100%", boxSizing: "border-box", fontSize: 16, padding: "10px 12px", borderRadius: 10, border: "1px solid #d1d5db", minHeight: 120, resize: "vertical", fontFamily: "inherit", userSelect: "text", WebkitUserSelect: "text" },
  count: { textAlign: "right", fontSize: 11, color: "#9ca3af", margin: "2px 0 6px" },
  err: { fontSize: 13, color: "#dc2626", fontWeight: 700, margin: "0 0 8px" },
  btn: { width: "100%", padding: 12, borderRadius: 12, border: 0, background: "#e6007e", color: "#fff", fontWeight: 800, fontSize: 15 },
  doneBox: { textAlign: "center", padding: "14px 4px 4px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 },
};

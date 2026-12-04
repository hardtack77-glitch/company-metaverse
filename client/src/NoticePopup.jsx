// 📢 입장하면 뜨는 공지 팝업 · "오늘 하루 보지 않기" (한국시간 자정까지 안 뜸)
import { NOTICE } from "./notice.js";

const today = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
const KEY = "cm_notice_hide";
export function noticeHiddenToday() {
  try {
    return localStorage.getItem(KEY) === `${NOTICE.id}|${today()}`;
  } catch {
    return false;
  }
}

export default function NoticePopup({ onClose }) {
  const hideToday = () => {
    try {
      localStorage.setItem(KEY, `${NOTICE.id}|${today()}`);
    } catch {}
    onClose();
  };
  return (
    <div style={S.back}>
      <div style={S.card}>
        <div style={S.head}>{NOTICE.title}</div>
        <div style={S.body}>
          {NOTICE.items.map((it, i) => (
            <div key={i} style={S.item}>
              <div style={S.num}>{i + 1}</div>
              <div>
                <div style={S.itemHead}>
                  {it.icon} {it.head}
                </div>
                <div style={S.itemBody}>{it.body}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={S.btns}>
          <button style={S.hide} onClick={hideToday}>
            오늘 하루 보지 않기
          </button>
          <button style={S.close} onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

const S = {
  back: { position: "absolute", inset: 0, zIndex: 50, background: "rgba(0,0,0,.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 },
  card: { width: "100%", maxWidth: 400, maxHeight: "90vh", overflowY: "auto", background: "#fff", borderRadius: 18, overflow: "hidden", boxShadow: "0 12px 40px rgba(0,0,0,.45)" },
  head: { background: "linear-gradient(135deg,#e6007e,#9d174d)", color: "#fff", fontSize: 20, fontWeight: 900, padding: "16px 18px", textAlign: "center" },
  body: { padding: "14px 16px 4px", display: "flex", flexDirection: "column", gap: 12 },
  item: { display: "flex", gap: 10, alignItems: "flex-start" },
  num: { flex: "none", width: 24, height: 24, borderRadius: 999, background: "#fde7f3", color: "#be185d", fontWeight: 900, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 1 },
  itemHead: { fontSize: 15, fontWeight: 800, color: "#111827", marginBottom: 3 },
  itemBody: { fontSize: 13, color: "#4b5563", lineHeight: 1.5 },
  btns: { display: "flex", gap: 8, padding: "14px 16px 16px" },
  hide: { flex: 1, padding: "11px 6px", borderRadius: 12, border: "1px solid #d1d5db", background: "#fff", color: "#4b5563", fontWeight: 700, fontSize: 14 },
  close: { flex: 1, padding: "11px 6px", borderRadius: 12, border: 0, background: "#e6007e", color: "#fff", fontWeight: 800, fontSize: 14 },
};

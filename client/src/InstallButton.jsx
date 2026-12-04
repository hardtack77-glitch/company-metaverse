// 📲 로그인 화면의 "홈 화면에 바로가기 만들기" 버튼
//  - 안드로이드 크롬·삼성 인터넷·PC 크롬: 누르면 바로 설치(바로가기 생성) 창이 뜸
//  - 아이폰 사파리: 애플이 자동 생성을 막아 둬서 → 두 번 터치로 만드는 방법을 그림으로 안내
//  - 카카오톡 등 앱 안 브라우저: 크롬/사파리로 다시 열기
import { useEffect, useState } from "react";
import { canPrompt, env, onInstallChange, openInRealBrowser, promptInstall } from "./install.js";

export default function InstallButton() {
  const [, force] = useState(0);
  const [guide, setGuide] = useState(null); // "ios" | "android" | "inapp-ios"
  const [msg, setMsg] = useState("");
  useEffect(() => onInstallChange(() => force((n) => n + 1)), []);

  let installed = false;
  try {
    installed = localStorage.getItem("cm_installed") === "1";
  } catch {}
  if (env.standalone) return null; // 이미 바로가기로 열었음

  const onClick = async () => {
    setMsg("");
    if (env.inApp) {
      if (env.ios) return setGuide("inapp-ios");
      openInRealBrowser();
      return setMsg("크롬(인터넷) 앱으로 다시 열었어요. 거기서 이 버튼을 한 번 더 눌러 주세요!");
    }
    if (canPrompt()) {
      const r = await promptInstall();
      setMsg(r === "accepted" ? "✅ 홈 화면에 바로가기를 만들었어요! 다음부터는 아이콘을 눌러 들어오세요." : "");
      return;
    }
    setGuide(env.ios ? "ios" : "android");
  };

  return (
    <>
      <button type="button" style={S.btn} onClick={onClick}>
        📲 휴대폰 홈 화면에 바로가기 만들기
      </button>
      {installed && !msg && <p style={S.note}>이미 바로가기를 만들었다면 홈 화면의 "대구센터 메타버스" 아이콘으로 들어오세요.</p>}
      {msg && <p style={S.ok}>{msg}</p>}
      {guide && (
        <div style={S.back} onClick={() => setGuide(null)}>
          <div style={S.card} onClick={(e) => e.stopPropagation()}>
            <b style={{ fontSize: 17 }}>📲 홈 화면에 바로가기 만들기</b>
            {guide === "ios" && (
              <ol style={S.ol}>
                <li>
                  화면 아래(또는 위)의 <b>공유 버튼</b> <span style={S.key}>⬆️</span> 을 눌러요.
                </li>
                <li>
                  목록을 내려서 <b>"홈 화면에 추가"</b> <span style={S.key}>➕</span> 를 눌러요.
                </li>
                <li>
                  오른쪽 위 <b>"추가"</b>를 누르면 끝!
                </li>
              </ol>
            )}
            {guide === "inapp-ios" && (
              <ol style={S.ol}>
                <li>
                  지금은 카톡·네이버 같은 앱 안에서 열려 있어서 바로가기를 만들 수 없어요.
                </li>
                <li>
                  오른쪽 아래(또는 위)의 <b>···</b> 또는 <b>공유</b> 버튼 → <b>"Safari로 열기"</b>를 눌러요.
                </li>
                <li>Safari에서 이 버튼을 한 번 더 눌러 주세요.</li>
              </ol>
            )}
            {guide === "android" && (
              <ol style={S.ol}>
                <li>
                  브라우저 오른쪽 위(삼성 인터넷은 아래) <b>메뉴</b> <span style={S.key}>⋮</span> / <span style={S.key}>≡</span> 를 눌러요.
                </li>
                <li>
                  <b>"홈 화면에 추가"</b> 또는 <b>"앱 설치"</b>를 눌러요.
                </li>
                <li>
                  <b>"추가"</b>(설치)를 누르면 끝!
                </li>
              </ol>
            )}
            <p style={S.tip}>다음부터는 홈 화면의 <b>"대구센터 메타버스"</b> 아이콘을 누르면 바로 들어와요. 🏢</p>
            <button type="button" style={S.close} onClick={() => setGuide(null)}>
              알겠어요
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const S = {
  btn: { width: "100%", marginTop: 12, padding: "11px 10px", borderRadius: 12, border: "2px dashed #e6007e", background: "#fff0f7", color: "#be185d", fontWeight: 800, fontSize: 14 },
  note: { fontSize: 11, color: "#6b7280", margin: "6px 0 0" },
  ok: { fontSize: 12, color: "#15803d", fontWeight: 700, margin: "8px 0 0" },
  back: { position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 },
  card: { background: "#fff", borderRadius: 16, padding: 18, maxWidth: 340, width: "100%", textAlign: "left", color: "#111827" },
  ol: { paddingLeft: 20, margin: "12px 0", fontSize: 14, lineHeight: 1.6 },
  key: { display: "inline-block", background: "#f3f4f6", borderRadius: 6, padding: "0 6px" },
  tip: { fontSize: 12, color: "#4b5563", background: "#f9fafb", borderRadius: 10, padding: "8px 10px", margin: "0 0 12px" },
  close: { width: "100%", padding: 10, borderRadius: 10, border: 0, background: "#e6007e", color: "#fff", fontWeight: 800, fontSize: 15 },
};

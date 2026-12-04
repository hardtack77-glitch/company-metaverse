// 📲 홈 화면 바로가기(앱 설치) — 페이지가 열리자마자 오는 설치 신호를 미리 받아 둠
let deferred = null;
const listeners = new Set();
const notify = () => listeners.forEach((f) => f());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // 브라우저 기본 배너 대신 우리 버튼으로 띄움
    deferred = e;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    try {
      localStorage.setItem("cm_installed", "1");
    } catch {}
    notify();
  });
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  }
}

export const onInstallChange = (f) => (listeners.add(f), () => listeners.delete(f));
export const canPrompt = () => !!deferred;
export async function promptInstall() {
  if (!deferred) return "unavailable";
  const e = deferred;
  deferred = null;
  e.prompt();
  const { outcome } = await e.userChoice.catch(() => ({ outcome: "dismissed" }));
  notify();
  return outcome; // "accepted" | "dismissed"
}

const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
export const env = {
  ios: /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && typeof document !== "undefined" && "ontouchend" in document),
  android: /Android/i.test(ua),
  kakao: /KAKAOTALK/i.test(ua),
  inApp: /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\/|Band\/|DaumApps|everytimeApp|wv\)/i.test(ua),
  samsung: /SamsungBrowser/i.test(ua),
  standalone:
    typeof window !== "undefined" &&
    ((window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true),
};

// 카카오톡·네이버 같은 앱 안 브라우저에서는 바로가기를 못 만들어서 → 휴대폰 기본 브라우저로 다시 열기
export function openInRealBrowser() {
  const url = location.origin + "/";
  if (env.kakao) location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(url);
  else if (env.android) location.href = `intent://${location.host}/#Intent;scheme=https;package=com.android.chrome;end`;
}

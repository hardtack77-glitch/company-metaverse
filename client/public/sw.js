// 홈 화면 바로가기(앱 설치)용 서비스워커 — 저장(캐시)은 하지 않고 항상 최신 화면을 받아옴
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(
    fetch(e.request).catch(
      () =>
        new Response(
          '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;text-align:center;padding:40px;background:#111827;color:#fff"><h2>인터넷 연결을 확인해 주세요</h2><p>연결되면 다시 열어 주세요.</p></body>',
          { headers: { "Content-Type": "text/html; charset=utf-8" } }
        )
    )
  );
});

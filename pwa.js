// RCPV 7 Rising — instalação como aplicativo (PWA).
(() => {
  if (!("serviceWorker" in navigator) || location.protocol !== "https:") return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
      .then((registration) => {
        registration.update().catch(() => {});
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              console.info("RCPV 7 Rising: uma atualização do aplicativo está pronta. Reabra o app para carregar a versão nova.");
            }
          });
        });
      })
      .catch((error) => console.warn("Não foi possível preparar o modo aplicativo:", error));
  });
})();
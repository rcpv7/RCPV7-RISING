// RCPV 7 Rising — suporte PWA e atualização do aplicativo.
(() => {
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
        .then((registration) => {
          registration.update().catch(() => {});
          registration.addEventListener("updatefound", () => {
            const worker = registration.installing;
            if (!worker) return;
            worker.addEventListener("statechange", () => {
              if (worker.state === "installed" && navigator.serviceWorker.controller) {
                console.info("RCPV 7 Rising: atualização pronta. Feche e reabra o aplicativo para carregar a nova versão.");
              }
            });
          });
        })
        .catch((error) => console.warn("Não foi possível preparar o modo aplicativo:", error));
    });
  }
})();

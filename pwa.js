// RCPV 7 Rising — instalação e atualização como aplicativo (PWA).
(() => {
  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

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

  let installPrompt = null;
  let installButton = null;
  const standalone = isStandalone();

  function createInstallButton() {
    if (standalone || installButton || (!isIOS && !installPrompt)) return;
    installButton = document.createElement("button");
    installButton.type = "button";
    installButton.textContent = "＋ Instalar aplicativo";
    installButton.setAttribute("aria-label", "Instalar RCPV 7 Rising no celular");
    Object.assign(installButton.style, {
      position: "fixed", right: "16px", bottom: "max(16px, env(safe-area-inset-bottom))",
      zIndex: "9998", border: "1px solid rgba(255,255,255,.22)", borderRadius: "999px",
      padding: "13px 18px", background: "linear-gradient(110deg,#d92736,#188b4b)",
      color: "#fff", font: "700 14px Inter,Arial,sans-serif",
      boxShadow: "0 8px 28px rgba(0,0,0,.35)", cursor: "pointer"
    });
    installButton.addEventListener("click", async () => {
      if (installPrompt) {
        installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        if (choice && choice.outcome === "accepted") installButton.remove();
        installPrompt = null;
      } else if (isIOS) {
        window.alert("Para instalar a RCPV 7 Rising no iPhone:\n\n1. Abra este site no Safari.\n2. Toque em Compartilhar.\n3. Escolha “Adicionar à Tela de Início”.\n4. Confirme em “Adicionar”.");
      }
    });
    document.body.appendChild(installButton);
  }

  if (!standalone) {
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      installPrompt = event;
      createInstallButton();
    });
    window.addEventListener("appinstalled", () => {
      if (installButton) installButton.remove();
      installButton = null;
      installPrompt = null;
    });
    if (isIOS) window.addEventListener("load", createInstallButton, { once: true });
  }
})();
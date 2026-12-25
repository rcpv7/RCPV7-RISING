// RCPV 7 Rising — instalação e atualização assistida do aplicativo PWA.
(() => {
  if (!("serviceWorker" in navigator) || location.protocol !== "https:") return;

  let refreshWhenReady = false;
  let updateNotice;

  const showUpdateNotice = (registration) => {
    if (updateNotice || !document.body) return;
    updateNotice = document.createElement("aside");
    updateNotice.className = "rcpv-pwa-update";
    updateNotice.setAttribute("role", "status");
    updateNotice.innerHTML = '<span>Nova versão da RCPV7 disponível.</span><button type="button">ATUALIZAR AGORA</button>';
    Object.assign(updateNotice.style, {
      position:"fixed",left:"12px",right:"12px",bottom:"max(14px,env(safe-area-inset-bottom))",
      zIndex:"100900",display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px",
      padding:"14px 16px",border:"1px solid rgba(92,215,125,.65)",borderRadius:"12px",
      color:"#fff",background:"linear-gradient(110deg,#101b13,#182b1d)",boxShadow:"0 16px 44px #000a",
      font:"600 13px Inter,Arial,sans-serif"
    });
    const button = updateNotice.querySelector("button");
    Object.assign(button.style,{border:0,borderRadius:"7px",padding:"11px 13px",background:"linear-gradient(100deg,#c8323d,#258447)",color:"#fff",fontWeight:"900",whiteSpace:"nowrap"});
    button.addEventListener("click", () => {\n      refreshWhenReady = true;
      if (registration.waiting) registration.waiting.postMessage({type:"SKIP_WAITING"});
      else location.reload();
      button.disabled = true;
      button.textContent = "ATUALIZANDO...";
    });
    document.body.appendChild(updateNotice);
  };

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (refreshWhenReady) location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js", {scope:"./"})
      .then((registration) => {
        registration.update().catch(() => {});
        if (registration.waiting && navigator.serviceWorker.controller) showUpdateNotice(registration);
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) showUpdateNotice(registration);
          });
        });
        navigator.serviceWorker.addEventListener("message", event => {
          if (event.data?.type === "RCPV7_UPDATE_READY") showUpdateNotice(registration);
        });
      })
      .catch(error => console.warn("RCPV7: não foi possível verificar atualizações.", error));
  });

  navigator.serviceWorker.addEventListener("message", event => {
    if (event.data?.type === "RCPV7_RELOAD_AFTER_UPDATE") {
      refreshWhenReady = true;
      location.reload();
    }
  });
})();

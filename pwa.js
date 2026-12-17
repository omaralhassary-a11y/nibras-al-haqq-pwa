(function () {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isStandalone =
    window.navigator.standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches;
  let installPrompt = null;

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    });
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    installPrompt = event;
  });

  function createBanner() {
    if (document.getElementById("nibrasPwaBanner")) return;
    const banner = document.createElement("aside");
    banner.id = "nibrasPwaBanner";
    banner.style.cssText = "position:fixed;z-index:100000;left:12px;right:12px;bottom:12px;padding:12px 14px;border-radius:16px;background:#102d28;color:#fff;box-shadow:0 10px 35px #0007;font-family:Tahoma,Arial,sans-serif";
    banner.innerHTML =
      '<div id="nibrasPwaText" style="font-size:14px;line-height:1.5"></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
      '<button id="nibrasPwaAction" type="button" style="border:0;border-radius:10px;padding:9px 12px;font-weight:700">Установить</button>' +
      '<button id="nibrasPwaClose" type="button" style="border:1px solid #ffffff55;border-radius:10px;padding:9px 12px;background:transparent;color:#fff">Закрыть</button>' +
      '</div>';
    document.body.appendChild(banner);

    const text = document.getElementById("nibrasPwaText");
    const action = document.getElementById("nibrasPwaAction");

    if (isIOS && !isStandalone) {
      text.textContent = "Для установки: нажмите «Поделиться» в Safari, затем «На экран Домой». На iPhone точные фоновые будильники требуют настольное приложение и не гарантируют звук после полного закрытия.";
    } else if (installPrompt) {
      text.textContent = "Установите Нибрас аль-Хакк как приложение для быстрого и автономного запуска.";
    } else {
      text.textContent = "Уведомления работают только по разрешению браузера. Для iPhone точные фоновые будильники ограничены системой.";
      action.textContent = "Разрешить уведомления";
    }

    action.onclick = async function () {
      if (isIOS && !isStandalone) {
        if (navigator.share) {
          try {
            await navigator.share({
              title: "Нибрас аль-Хакк",
              url: location.href
            });
          } catch (_) {}
        } else {
          text.textContent = "Нажмите «Поделиться» в Safari → «На экран Домой».";
        }
        return;
      }
      if (installPrompt) {
        installPrompt.prompt();
        await installPrompt.userChoice;
        installPrompt = null;
        banner.remove();
        return;
      }
      if ("Notification" in window) {
        const permission = await Notification.requestPermission();
        text.textContent = permission === "granted"
          ? "Уведомления разрешены. Точные фоны зависят от браузера и режима энергосбережения."
          : "Уведомления не разрешены. Разрешите их в настройках браузера.";
      }
    };

    document.getElementById("nibrasPwaClose").onclick = function () {
      banner.remove();
    };
  }

  window.addEventListener("load", function () {
    setTimeout(createBanner, 1000);
  });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && "Notification" in window && Notification.permission === "granted") {
      return;
    }
  });
})();

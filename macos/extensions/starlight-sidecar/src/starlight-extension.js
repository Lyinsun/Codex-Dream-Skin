((cssText, manifest, artDataUrl) => {
  const STATE_KEY = "__STARLIGHT_DREAM_SKIN_EXTENSION__";
  const STYLE_ID = "starlight-dream-skin-extension-style";
  const ROOT_CLASS = "starlight-ds-extension";
  const HOME_CLASS = "starlight-ds-home";
  const CHROME_ID = "starlight-ds-chrome";
  const SIDEBAR_BRAND_ID = "starlight-ds-sidebar-brand";
  const HERO_COPY_ID = "starlight-ds-hero-copy";
  const HERO_BADGE_ID = "starlight-ds-hero-badge";
  const POLAROID_ID = "starlight-ds-polaroid";

  try {
    window[STATE_KEY]?.cleanup?.();
  } catch {}

  const root = document.documentElement;
  let observer = null;
  let timer = null;
  let resizeHandler = null;
  let scheduledFrame = 0;
  let scheduledAt = 0;
  let artReady = false;
  const metrics = { ensureCount: 0, lastEnsureMs: 0, lastScheduleMs: 0 };
  const uiText = (value, fallback, max = 120) => typeof value === "string" && value.trim()
    ? value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max)
    : fallback;
  const ui = {
    brandName: uiText(manifest.ui?.brandName, "Starlight Codex", 60),
    brandSubtitle: uiText(manifest.ui?.brandSubtitle, "星愿扩展 · CREATIVE PARTNER", 80),
    sidebarSubtitle: uiText(manifest.ui?.sidebarSubtitle, "星愿组件扩展", 60),
    statusText: uiText(manifest.ui?.statusText, "STARLIGHT ONLINE", 60),
    eyebrow: uiText(manifest.ui?.eyebrow, "STARLIGHT · 灵感共创模式", 80),
    headline: uiText(manifest.ui?.headline, "今天想一起构建什么？", 100),
    description: uiText(manifest.ui?.description, "把灵感写成代码，让工作流更轻盈。", 160),
    projectPrefix: uiText(manifest.ui?.projectPrefix, "选择项目 · ", 40),
    badgeText: uiText(manifest.ui?.badgeText, "STARLIGHT EXTENSION", 60),
  };

  const artUrl = (() => {
    const comma = artDataUrl.indexOf(",");
    const mime = /^data:([^;,]+)/.exec(artDataUrl)?.[1] || "image/jpeg";
    const binary = atob(artDataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return URL.createObjectURL(new Blob([bytes], { type: mime }));
  })();
  const renderedCss = `${cssText}\n:root.${ROOT_CLASS} { --starlight-ds-art: url("${artUrl}") !important; }`;
  const artPreloader = new Image();
  artPreloader.decoding = "async";
  artPreloader.src = artUrl;
  const decoded = typeof artPreloader.decode === "function"
    ? artPreloader.decode()
    : new Promise((resolve) => { artPreloader.onload = resolve; artPreloader.onerror = resolve; });
  decoded.then(() => { artReady = true; scheduleEnsure(); }).catch(() => {});

  const addClass = (node, name) => {
    if (node && !node.classList.contains(name)) node.classList.add(name);
  };
  const toggleClass = (node, name, enabled) => {
    if (node && node.classList.contains(name) !== enabled) node.classList.toggle(name, enabled);
  };

  const ensureStyle = () => {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      (document.head || root).appendChild(style);
    }
    if (style.textContent !== renderedCss) style.textContent = renderedCss;
    if (style.dataset.extensionId !== manifest.id) style.dataset.extensionId = manifest.id;
    if (style.dataset.extensionVersion !== manifest.version) style.dataset.extensionVersion = manifest.version;
  };

  const homeRoute = () => {
    const signal = document.querySelector('[data-testid="home-icon"]') ||
      document.querySelector('[data-feature="game-source"]') ||
      document.querySelector('[class~="group/home-suggestions"]');
    return signal?.closest('[role="main"]') || null;
  };

  const createChrome = () => {
    let chrome = document.getElementById(CHROME_ID);
    if (!chrome) {
      chrome = document.createElement("div");
      chrome.id = CHROME_ID;
      chrome.setAttribute("aria-hidden", "true");
      chrome.innerHTML = `
        <div class="starlight-ds-top-brand">
          <span class="starlight-ds-note">♫</span>
          <span><b></b><small></small></span>
        </div>
        <div class="starlight-ds-status"><i></i><span></span></div>
      `;
      chrome.querySelector(".starlight-ds-top-brand b").textContent = ui.brandName;
      chrome.querySelector(".starlight-ds-top-brand small").textContent = ui.brandSubtitle;
      chrome.querySelector(".starlight-ds-status span").textContent = ui.statusText;
      document.body.appendChild(chrome);
    }
    return chrome;
  };

  const ensureChromeBounds = (chrome) => {
    const shell = document.querySelector("main.main-surface") || document.querySelector("main");
    if (!shell) return;
    const box = shell.getBoundingClientRect();
    chrome.style.left = `${Math.round(box.left)}px`;
    chrome.style.top = `${Math.round(box.top)}px`;
    chrome.style.width = `${Math.round(box.width)}px`;
    chrome.style.height = `${Math.round(box.height)}px`;
  };

  const ensureSidebarBrand = () => {
    const sidebar = document.querySelector("aside.app-shell-left-panel");
    if (!sidebar) return;
    const modeButton = [...sidebar.querySelectorAll("button")].find((button) => {
      const label = button.getAttribute("aria-label") || "";
      return /switch mode|切换模式/i.test(label);
    });
    addClass(modeButton, "starlight-ds-mode-button");

    let brand = document.getElementById(SIDEBAR_BRAND_ID);
    if (!brand || brand.parentElement !== sidebar) {
      brand?.remove();
      brand = document.createElement("div");
      brand.id = SIDEBAR_BRAND_ID;
      brand.setAttribute("aria-hidden", "true");
      brand.innerHTML = `
        <span class="starlight-ds-sidebar-title"></span>
        <span class="starlight-ds-sidebar-subtitle"></span>
      `;
      brand.querySelector(".starlight-ds-sidebar-title").textContent = ui.brandName;
      brand.querySelector(".starlight-ds-sidebar-subtitle").textContent = ui.sidebarSubtitle;
      sidebar.appendChild(brand);
    }
  };

  const ensureCards = (home) => {
    const suggestions = home?.querySelector('[class~="group/home-suggestions"]');
    if (!suggestions) return;
    addClass(suggestions, "starlight-ds-suggestions");
    [...suggestions.querySelectorAll("button")].forEach((button, index) => {
      const value = String(index + 1);
      if (button.dataset.starlightCard !== value) button.dataset.starlightCard = value;
    });
  };

  const projectName = (button) => {
    const value = (button?.innerText || "").trim().replace(/\s+/g, " ");
    return value || "选择项目";
  };

  const ensureHero = (home) => {
    if (!home) return;
    const hero = home.firstElementChild?.firstElementChild?.firstElementChild;
    if (!hero) return;
    addClass(hero, "starlight-ds-hero");

    const source = home.querySelector('[data-feature="game-source"]');
    addClass(source, "starlight-ds-native-hero-copy");
    const selectorProjectButton = home.querySelector('[class~="group/project-selector"] > button');
    const nativeProjectButton = source?.querySelector("button") || selectorProjectButton || null;
    const displayProjectButton = selectorProjectButton || nativeProjectButton;

    let copy = document.getElementById(HERO_COPY_ID);
    if (!copy || copy.parentElement !== hero) {
      copy?.remove();
      copy = document.createElement("div");
      copy.id = HERO_COPY_ID;
      copy.innerHTML = `
        <div class="starlight-ds-eyebrow"></div>
        <h1></h1>
        <p></p>
        <button type="button" class="starlight-ds-project-proxy"></button>
      `;
      copy.querySelector(".starlight-ds-eyebrow").textContent = ui.eyebrow;
      copy.querySelector("h1").textContent = ui.headline;
      copy.querySelector("p").textContent = ui.description;
      hero.appendChild(copy);
    }
    const proxy = copy.querySelector(".starlight-ds-project-proxy");
    if (proxy) {
      const label = `${ui.projectPrefix}${projectName(displayProjectButton)}`;
      if (proxy.textContent !== label) proxy.textContent = label;
      proxy.onclick = () => nativeProjectButton?.click();
      proxy.disabled = !nativeProjectButton;
    }

    let badge = document.getElementById(HERO_BADGE_ID);
    if (!badge || badge.parentElement !== hero) {
      badge?.remove();
      badge = document.createElement("div");
      badge.id = HERO_BADGE_ID;
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = `${ui.badgeText} `;
      const mark = document.createElement("span");
      mark.textContent = "✦";
      badge.appendChild(mark);
      hero.appendChild(badge);
    }

    let polaroid = document.getElementById(POLAROID_ID);
    if (!polaroid || polaroid.parentElement !== hero) {
      polaroid?.remove();
      polaroid = document.createElement("div");
      polaroid.id = POLAROID_ID;
      polaroid.setAttribute("aria-hidden", "true");
      polaroid.innerHTML = '<span>Be Together<br>Be Future ♪</span>';
      hero.appendChild(polaroid);
    }
  };

  const ensure = () => {
    const started = performance.now();
    if (!document.body || !root) return;
    ensureStyle();
    addClass(root, ROOT_CLASS);
    if (root.dataset.starlightExtensionVersion !== manifest.version) root.dataset.starlightExtensionVersion = manifest.version;

    const home = homeRoute();
    toggleClass(root, HOME_CLASS, Boolean(home));
    addClass(home, "starlight-ds-home-main");

    const chrome = createChrome();
    ensureChromeBounds(chrome);
    ensureSidebarBrand();
    ensureCards(home);
    ensureHero(home);
    metrics.ensureCount += 1;
    metrics.lastEnsureMs = Number((performance.now() - started).toFixed(2));
  };

  const scheduleEnsure = () => {
    if (scheduledFrame) return;
    scheduledAt = performance.now();
    scheduledFrame = requestAnimationFrame(() => {
      scheduledFrame = 0;
      metrics.lastScheduleMs = Number((performance.now() - scheduledAt).toFixed(2));
      ensure();
    });
  };

  const mutationNeedsEnsure = (records) => records.some((record) => {
    const target = record.target?.nodeType === Node.ELEMENT_NODE ? record.target : record.target?.parentElement;
    if (target?.closest?.(`#${CHROME_ID}, #${SIDEBAR_BRAND_ID}, #codex-dream-skin-chrome`)) return false;
    if (record.type === "attributes" && record.target === root && record.attributeName === "class") {
      return !root.classList.contains(ROOT_CLASS) || root.classList.contains(HOME_CLASS) !== Boolean(homeRoute());
    }
    if (record.type === "childList" && record.target === document.body) {
      const changed = [...record.addedNodes, ...record.removedNodes];
      const hiddenColorProbes = changed.length > 0 && changed.every((node) =>
        node.nodeType === Node.ELEMENT_NODE && node.style?.display === "none" && !node.id && !node.className);
      if (hiddenColorProbes) return false;
    }
    return true;
  });

  const cleanup = () => {
    if (scheduledFrame) cancelAnimationFrame(scheduledFrame);
    scheduledFrame = 0;
    observer?.disconnect();
    observer = null;
    if (timer) clearInterval(timer);
    timer = null;
    if (resizeHandler) window.removeEventListener("resize", resizeHandler);
    resizeHandler = null;

    root.classList.remove(ROOT_CLASS, HOME_CLASS);
    delete root.dataset.starlightExtensionVersion;
    document.getElementById(STYLE_ID)?.remove();
    document.getElementById(CHROME_ID)?.remove();
    document.getElementById(SIDEBAR_BRAND_ID)?.remove();
    document.getElementById(HERO_COPY_ID)?.remove();
    document.getElementById(HERO_BADGE_ID)?.remove();
    document.getElementById(POLAROID_ID)?.remove();
    document.querySelectorAll(".starlight-ds-mode-button").forEach((node) => node.classList.remove("starlight-ds-mode-button"));
    document.querySelectorAll(".starlight-ds-native-hero-copy").forEach((node) => node.classList.remove("starlight-ds-native-hero-copy"));
    document.querySelectorAll(".starlight-ds-hero").forEach((node) => node.classList.remove("starlight-ds-hero"));
    document.querySelectorAll(".starlight-ds-suggestions").forEach((node) => node.classList.remove("starlight-ds-suggestions"));
    document.querySelectorAll(".starlight-ds-home-main").forEach((node) => node.classList.remove("starlight-ds-home-main"));
    document.querySelectorAll("[data-starlight-card]").forEach((node) => delete node.dataset.starlightCard);
    artPreloader.src = "";
    URL.revokeObjectURL(artUrl);
    delete window[STATE_KEY];
    return true;
  };

  observer = new MutationObserver((records) => {
    if (mutationNeedsEnsure(records)) scheduleEnsure();
  });
  observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-theme", "data-appearance"] });
  timer = setInterval(ensure, 5000);
  resizeHandler = scheduleEnsure;
  window.addEventListener("resize", resizeHandler, { passive: true });

  window[STATE_KEY] = {
    id: manifest.id,
    version: manifest.version,
    ensure,
    cleanup,
    observer,
    artUrl,
    metrics,
    get artReady() { return artReady; },
    get home() { return root.classList.contains(HOME_CLASS); },
  };
  ensure();
  return { installed: true, id: manifest.id, version: manifest.version };
})(__STARLIGHT_EXTENSION_CSS_JSON__, __STARLIGHT_EXTENSION_MANIFEST_JSON__, __STARLIGHT_EXTENSION_ART_JSON__)

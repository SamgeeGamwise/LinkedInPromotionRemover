(() => {
  "use strict";

  const CONFIG = {
    hiddenClass: "lpf-hidden",
    processedAttr: "data-lpf-processed",
    scanDebounceMs: 120,
    fallbackScanMs: 2000,
    bootScansMs: [300, 1000, 2500, 5000],
    debug: false
  };

  let observer = null;
  let debounceTimer = null;
  let fallbackTimer = null;

  function log(...args) {
    if (CONFIG.debug) {
      console.log("[LinkedIn Promoted Filter]", ...args);
    }
  }

  function installStyles() {
    if (document.getElementById("lpf-styles")) return;

    const style = document.createElement("style");
    style.id = "lpf-styles";
    style.textContent = `
      .${CONFIG.hiddenClass} {
        display: none !important;
      }
    `;
    document.documentElement.appendChild(style);
  }

  function normalizeText(text) {
    return (text || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function isPromotedText(text) {
    const normalized = normalizeText(text);
    return (
      normalized === "promoted" ||
      normalized === "promoted by hirer" ||
      normalized.includes(" promoted ")
    );
  }

  function getFooterLabels(root = document) {
    return root.querySelectorAll(".job-card-container__footer-item");
  }

  function findResultContainer(startEl) {
    return (
      startEl.closest("li.jobs-search-results__list-item") ||
      startEl.closest("li.scaffold-layout__list-item") ||
      startEl.closest("li[data-occludable-job-id]") ||
      startEl.closest("li") ||
      startEl.closest(".job-card-container") ||
      null
    );
  }

  function hideCard(card, reason = "") {
    if (!card) return false;
    if (card.classList.contains(CONFIG.hiddenClass)) return false;

    card.classList.add(CONFIG.hiddenClass);
    log("Hid promoted job", { reason, card });
    return true;
  }

  function processPromotedFooterItem(labelEl) {
    const text = normalizeText(labelEl.textContent);
    if (!isPromotedText(text)) return false;

    const card = findResultContainer(labelEl);
    return hideCard(card, `footer label: ${text}`);
  }

  function scanFooterLabels(root = document) {
    let hiddenCount = 0;

    for (const label of getFooterLabels(root)) {
      if (processPromotedFooterItem(label)) {
        hiddenCount++;
      }
    }

    return hiddenCount;
  }

  function scanCardsFallback(root = document) {
    const candidates = root.querySelectorAll(
      [
        "li.jobs-search-results__list-item",
        "li.scaffold-layout__list-item",
        "li[data-occludable-job-id]",
        ".job-card-container"
      ].join(",")
    );

    let hiddenCount = 0;

    for (const card of candidates) {
      if (card.getAttribute(CONFIG.processedAttr) === "true") continue;
      card.setAttribute(CONFIG.processedAttr, "true");

      const footerItems = card.querySelectorAll(".job-card-container__footer-item");
      let matched = false;

      for (const item of footerItems) {
        if (isPromotedText(item.textContent)) {
          hideCard(findResultContainer(item), "fallback card scan");
          hiddenCount++;
          matched = true;
          break;
        }
      }

      if (matched) continue;
    }

    return hiddenCount;
  }

  function runScan(root = document) {
    const a = scanFooterLabels(root);
    const b = scanCardsFallback(root);
    const total = a + b;

    if (total > 0) {
      log(`Scan complete. Hidden ${total} promoted job(s).`);
    }
  }

  function scheduleScan(root = document) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runScan(root), CONFIG.scanDebounceMs);
  }

  function startObserver() {
    if (observer) observer.disconnect();

    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
          scheduleScan(document);
          return;
        }

        if (mutation.type === "characterData") {
          scheduleScan(document);
          return;
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function startFallbackTimer() {
    clearInterval(fallbackTimer);
    fallbackTimer = window.setInterval(() => {
      runScan(document);
    }, CONFIG.fallbackScanMs);
  }

  function startBootScans() {
    for (const delay of CONFIG.bootScansMs) {
      window.setTimeout(() => runScan(document), delay);
    }
  }

  function init() {
    installStyles();
    runScan(document);
    startBootScans();
    startObserver();
    startFallbackTimer();
    log("Initialized");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  window.addEventListener("pagehide", () => {
    if (observer) observer.disconnect();
    clearTimeout(debounceTimer);
    clearInterval(fallbackTimer);
  });
})();
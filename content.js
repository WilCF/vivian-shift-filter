/* Vivian Shift Filter — Content Script (Manifest V3)
 * Filters Vivian Health job cards by shift (Days / Nights / Other)
 * using stable data-qa attributes and semantic DOM inspection.
 */
(() => {
  "use strict";

  const STORAGE_KEY = "vivianShiftFilterPrefs";
  const DEFAULT_PREFS = {
    selectedShifts: [], // Empty array = show all. Values: "days", "nights", "other"
    mode: "hide",       // "hide" | "dim"
    showBar: true,
    collapsed: false
  };

  const CARD_SELECTOR = '[data-qa="Job Card Wrapper"]';
  const CONTAINER_SELECTOR = '[data-qa="Recently Filled Jobs"]';
  const BAR_ID = "vsf-floating-bar";

  const SHIFT_PILL_PATTERNS = {
    days: /^days?$/i,
    nights: /^nights?$/i,
    other: /^(evenings?|rotating|variable|mid(?:s|shift)?|days?\s*\/\s*nights?|split|flexible|pm)$/i
  };

  const SHIFT_LI_REGEX = /\bhrs?,\s*(days?|nights?|evenings?|rotating|variable|mid(?:s|shift)?|days?\s*\/\s*nights?|split|flexible|pm)\b/i;

  let prefs = { ...DEFAULT_PREFS };
  let lastCounts = { total: 0, days: 0, nights: 0, other: 0, unknown: 0, visible: 0 };
  let observer = null;
  let applyTimer = null;
  let lastUrl = location.href;

  // --- Shift detection ---
  function classifyShiftText(raw) {
    const text = (raw || "").trim();
    if (!text) return null;
    if (SHIFT_PILL_PATTERNS.days.test(text)) return "days";
    if (SHIFT_PILL_PATTERNS.nights.test(text)) return "nights";
    if (SHIFT_PILL_PATTERNS.other.test(text)) return "other";
    return null;
  }

  function detectCardShift(cardEl) {
    // 1. Check short leaf div/span pills inside the card (works on both multi- and single-agency cards)
    const leafCandidates = cardEl.querySelectorAll("div, span");
    for (const el of leafCandidates) {
      if (el.children.length > 0) continue;
      const text = el.textContent.trim();
      if (text.length === 0 || text.length > 20) continue;
      const hit = classifyShiftText(text);
      if (hit) return hit;
    }

    // 2. Fallback: check <li> elements (e.g. "5x8 hrs, Days", "3x12 hrs, Nights")
    const listItems = cardEl.querySelectorAll("li");
    for (const li of listItems) {
      const m = li.textContent.trim().match(SHIFT_LI_REGEX);
      if (m && m[1]) {
        const hit = classifyShiftText(m[1]);
        if (hit) return hit;
      }
    }

    return "unknown";
  }

  function getCardWrapperToToggle(cardEl) {
    // On Vivian, each [data-qa="Job Card Wrapper"] sits inside an unclassed <div>
    // directly inside [data-qa="Recently Filled Jobs"]. Toggling that outer wrapper
    // prevents empty grid gaps.
    const parent = cardEl.parentElement;
    if (parent && parent.matches && parent.parentElement && parent.parentElement.matches(CONTAINER_SELECTOR)) {
      return parent;
    }
    return cardEl;
  }

  function shouldShowShift(shiftKey) {
    if (!prefs.selectedShifts || prefs.selectedShifts.length === 0) return true;
    if (shiftKey === "unknown") return false;
    return prefs.selectedShifts.includes(shiftKey);
  }

  // --- Apply filter to all cards ---
  function applyFilter() {
    const cards = document.querySelectorAll(CARD_SELECTOR);
    const counts = { total: cards.length, days: 0, nights: 0, other: 0, unknown: 0, visible: 0 };

    for (const card of cards) {
      const shift = detectCardShift(card);
      counts[shift] = (counts[shift] || 0) + 1;
      card.dataset.vsfShift = shift;

      const wrapper = getCardWrapperToToggle(card);
      const visible = shouldShowShift(shift);

      wrapper.classList.remove("vsf-hidden", "vsf-dimmed");
      card.classList.remove("vsf-hidden", "vsf-dimmed");

      if (visible) {
        counts.visible += 1;
      } else if (prefs.mode === "dim") {
        wrapper.classList.add("vsf-dimmed");
      } else {
        wrapper.classList.add("vsf-hidden");
      }
    }

    lastCounts = counts;
    syncFloatingBar(counts);
  }

  function scheduleApply(delayMs = 80) {
    if (applyTimer) clearTimeout(applyTimer);
    applyTimer = setTimeout(() => {
      applyTimer = null;
      applyFilter();
    }, delayMs);
  }

  // --- Floating UI (mounted on document.body, outside Next.js #__next root) ---
  function toggleShiftSelection(shiftKey) {
    const current = new Set(prefs.selectedShifts || []);
    if (shiftKey === "all") {
      current.clear();
    } else if (current.has(shiftKey)) {
      current.delete(shiftKey);
    } else {
      current.add(shiftKey);
    }
    prefs.selectedShifts = Array.from(current);
    savePrefs();
    applyFilter();
  }

  function buildElement(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function ensureFloatingBar() {
    let bar = document.getElementById(BAR_ID);
    if (bar) return bar;

    bar = document.createElement("div");
    bar.id = BAR_ID;
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Vivian Shift Filter");

    const header = buildElement("div", "vsf-header");
    const title = buildElement("span", "vsf-title", "Shift Filter");
    const countBadge = buildElement("span", "vsf-summary", "");
    countBadge.dataset.vsfRole = "summary";

    const collapseBtn = buildElement("button", "vsf-icon-btn", "−");
    collapseBtn.type = "button";
    collapseBtn.dataset.vsfRole = "collapse";
    collapseBtn.title = "Collapse / Expand";
    collapseBtn.addEventListener("click", () => {
      prefs.collapsed = !prefs.collapsed;
      savePrefs();
      syncFloatingBar(lastCounts);
    });

    header.append(title, countBadge, collapseBtn);

    const body = buildElement("div", "vsf-body");
    body.dataset.vsfRole = "body";

    const btnGroup = buildElement("div", "vsf-btn-group");
    const defs = [
      { key: "all", label: "All" },
      { key: "days", label: "Days" },
      { key: "nights", label: "Nights" },
      { key: "other", label: "Other" }
    ];

    for (const def of defs) {
      const btn = buildElement("button", "vsf-chip");
      btn.type = "button";
      btn.dataset.vsfKey = def.key;
      const labelSpan = buildElement("span", "vsf-chip-label", def.label);
      const numSpan = buildElement("span", "vsf-chip-count", "0");
      numSpan.dataset.vsfRole = "count";
      btn.append(labelSpan, numSpan);
      btn.addEventListener("click", () => toggleShiftSelection(def.key));
      btnGroup.appendChild(btn);
    }

    const modeBtn = buildElement("button", "vsf-mode-btn", "Hide");
    modeBtn.type = "button";
    modeBtn.dataset.vsfRole = "mode";
    modeBtn.title = "Toggle between hiding or dimming non-matching jobs";
    modeBtn.addEventListener("click", () => {
      prefs.mode = prefs.mode === "hide" ? "dim" : "hide";
      savePrefs();
      applyFilter();
    });

    body.append(btnGroup, modeBtn);
    bar.append(header, body);
    document.body.appendChild(bar);
    return bar;
  }

  function syncFloatingBar(counts) {
    const existing = document.getElementById(BAR_ID);
    if (!prefs.showBar || counts.total === 0) {
      if (existing) existing.classList.add("vsf-bar-hidden");
      return;
    }

    const bar = ensureFloatingBar();
    bar.classList.remove("vsf-bar-hidden");
    bar.classList.toggle("vsf-collapsed", Boolean(prefs.collapsed));

    const summary = bar.querySelector('[data-vsf-role="summary"]');
    if (summary) {
      summary.textContent = `${counts.visible}/${counts.total}`;
    }

    const collapseBtn = bar.querySelector('[data-vsf-role="collapse"]');
    if (collapseBtn) {
      collapseBtn.textContent = prefs.collapsed ? "+" : "−";
    }

    const selected = prefs.selectedShifts || [];
    const buttons = bar.querySelectorAll(".vsf-chip");
    for (const btn of buttons) {
      const key = btn.dataset.vsfKey;
      const isActive = key === "all" ? selected.length === 0 : selected.includes(key);
      btn.classList.toggle("vsf-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));

      const numSpan = btn.querySelector('[data-vsf-role="count"]');
      if (numSpan) {
        if (key === "all") numSpan.textContent = String(counts.total);
        else numSpan.textContent = String(counts[key] || 0);
      }
    }

    const modeBtn = bar.querySelector('[data-vsf-role="mode"]');
    if (modeBtn) {
      modeBtn.textContent = prefs.mode === "dim" ? "Mode: Dim" : "Mode: Hide";
    }
  }

  // --- Persistence & Messaging ---
  function savePrefs() {
    try {
      browser.storage.local.set({ [STORAGE_KEY]: prefs });
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  function loadPrefs() {
    return new Promise((resolve) => {
      try {
        browser.storage.local.get(STORAGE_KEY).then((res) => {
          if (res && res[STORAGE_KEY]) {
            prefs = { ...DEFAULT_PREFS, ...res[STORAGE_KEY] };
          }
          resolve();
        }).catch(() => resolve());
      } catch (_) {
        resolve();
      }
    });
  }

  try {
    browser.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[STORAGE_KEY]) {
        prefs = { ...DEFAULT_PREFS, ...(changes[STORAGE_KEY].newValue || {}) };
        applyFilter();
      }
    });

    browser.runtime.onMessage.addListener((msg) => {
      if (!msg || typeof msg !== "object") return undefined;
      if (msg.type === "VSF_GET_STATUS") {
        return Promise.resolve({
          prefs,
          counts: lastCounts,
          url: location.href
        });
      }
      if (msg.type === "VSF_SET_PREFS" && msg.prefs) {
        prefs = { ...DEFAULT_PREFS, ...prefs, ...msg.prefs };
        savePrefs();
        applyFilter();
        return Promise.resolve({
          prefs,
          counts: lastCounts
        });
      }
      return undefined;
    });
  } catch (_) {
    // Running without runtime API
  }

  // --- Next.js SPA & Mutation Observation ---
  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        // Ignore mutations triggered inside our own floating bar
        if (m.target && m.target.closest && m.target.closest(`#${BAR_ID}`)) {
          continue;
        }
        if (m.type === "childList" && (m.addedNodes.length > 0 || m.removedNodes.length > 0)) {
          scheduleApply(100);
          return;
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Catch client-side URL updates (pagination / specialty switches)
    window.addEventListener("popstate", () => scheduleApply(150));
    setInterval(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        scheduleApply(200);
      }
    }, 600);
  }

  // --- Boot ---
  loadPrefs().then(() => {
    applyFilter();
    startObserver();
  });
})();

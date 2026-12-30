const STORAGE_KEY = "vivianShiftFilterPrefs";
const DEFAULT_PREFS = {
  selectedShifts: [],
  mode: "hide",
  showBar: true,
  collapsed: false
};

let prefs = { ...DEFAULT_PREFS };
let activeTabId = null;

function renderPrefs() {
  const selected = prefs.selectedShifts || [];
  document.querySelectorAll(".chip").forEach((btn) => {
    const key = btn.dataset.shift;
    const isSelected = key === "all" ? selected.length === 0 : selected.includes(key);
    btn.classList.toggle("selected", isSelected);
    btn.setAttribute("aria-pressed", String(isSelected));
  });

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    const isSelected = btn.dataset.mode === prefs.mode;
    btn.classList.toggle("selected", isSelected);
    btn.setAttribute("aria-pressed", String(isSelected));
  });

  document.getElementById("show-bar-toggle").checked = Boolean(prefs.showBar);
}

function renderCounts(counts, onVivian) {
  const badge = document.getElementById("status-badge");
  const hint = document.getElementById("page-hint");

  if (!onVivian || !counts) {
    badge.textContent = "Standby";
    badge.classList.remove("active");
    hint.textContent = "Open a Vivian Health job listing page to see live counts.";
    ["all", "days", "nights", "other"].forEach((k) => {
      document.getElementById(`count-${k}`).textContent = "–";
    });
    return;
  }

  badge.textContent = `${counts.visible}/${counts.total} shown`;
  badge.classList.add("active");
  hint.textContent = counts.total > 0
    ? `Filtering ${counts.total} jobs on this page.`
    : "No job cards detected on this Vivian page.";

  document.getElementById("count-all").textContent = String(counts.total);
  document.getElementById("count-days").textContent = String(counts.days || 0);
  document.getElementById("count-nights").textContent = String(counts.nights || 0);
  document.getElementById("count-other").textContent = String(counts.other || 0);
}

async function saveAndSync(patch) {
  prefs = { ...prefs, ...patch };
  renderPrefs();
  await browser.storage.local.set({ [STORAGE_KEY]: prefs });

  if (activeTabId !== null) {
    try {
      const resp = await browser.tabs.sendMessage(activeTabId, {
        type: "VSF_SET_PREFS",
        prefs
      });
      if (resp && resp.counts) {
        renderCounts(resp.counts, true);
      }
    } catch (_) {
      // Tab may not be on vivian.com or not yet loaded
    }
  }
}

async function init() {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  if (stored && stored[STORAGE_KEY]) {
    prefs = { ...DEFAULT_PREFS, ...stored[STORAGE_KEY] };
  }
  renderPrefs();

  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs && tabs[0];
  if (tab && tab.id !== undefined) {
    activeTabId = tab.id;
    try {
      const resp = await browser.tabs.sendMessage(activeTabId, { type: "VSF_GET_STATUS" });
      if (resp) {
        if (resp.prefs) {
          prefs = { ...DEFAULT_PREFS, ...resp.prefs };
          renderPrefs();
        }
        renderCounts(resp.counts, true);
      } else {
        renderCounts(null, false);
      }
    } catch (_) {
      renderCounts(null, false);
    }
  } else {
    renderCounts(null, false);
  }

  document.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.shift;
      const next = new Set(prefs.selectedShifts || []);
      if (key === "all") {
        next.clear();
      } else if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      saveAndSync({ selectedShifts: Array.from(next) });
    });
  });

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      saveAndSync({ mode: btn.dataset.mode });
    });
  });

  document.getElementById("show-bar-toggle").addEventListener("change", (e) => {
    saveAndSync({ showBar: e.target.checked });
  });
}

init();

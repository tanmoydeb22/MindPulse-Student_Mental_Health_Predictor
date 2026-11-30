(() => {
  "use strict";

  const DEFAULT_API_BASE = "http://127.0.0.1:2200";
  const GAUGE_ARC_LENGTH = 314.16; // pi * r (r = 100)
  const ARC_CX = 130;
  const ARC_CY = 140;
  const ARC_R = 100;

  const STORAGE_KEYS = {
    theme: "mindpulse_theme_v2",
    apiUrl: "mindpulse_api_url",
    history: "mindpulse_history_v3",
  };

  // Exact 10 countries from main.py (top_countries)
  const COUNTRIES = [
    "USA",
    "India",
    "UK",
    "Canada",
    "Australia",
    "Germany",
    "Mexico",
    "France",
    "Turkey",
    "Other",
  ];

  // Form & Navigation Elements
  const form = document.getElementById("predict-form");
  const submitBtn = document.getElementById("submit-btn");
  const submitBtnText = document.getElementById("submit-btn-text");
  const formClearBtn = document.getElementById("form-clear-btn");
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const runAgainBtn = document.getElementById("run-again-btn");
  const errorRetryBtn = document.getElementById("error-retry-btn");
  const errorConfigBtn = document.getElementById("error-config-btn");

  // Result Stage States (Idle / Loading / Result / Error)
  const resultSection = document.getElementById("result-section");
  const resultStage = document.getElementById("result-stage");
  const stateIdle = document.getElementById("state-idle");
  const stateLoading = document.getElementById("state-loading");
  const stateResult = document.getElementById("state-result");
  const stateError = document.getElementById("state-error");

  // Result & Gauge Elements
  const scoreNumberEl = document.getElementById("score-number");
  const scoreBandEl = document.getElementById("score-band");
  const scoreContextEl = document.getElementById("score-context");
  const gaugeFill = document.getElementById("gauge-fill");
  const gaugeKnob = document.getElementById("gauge-knob");
  const errorLabelEl = document.getElementById("error-label");
  const errorCopyEl = document.getElementById("error-copy");

  // Input Elements (12 Model Fields)
  const ageInput = document.getElementById("age");
  const genderInput = document.getElementById("gender");
  const countryInput = document.getElementById("country");
  const academicInput = document.getElementById("Academic_Level");
  const platformInput = document.getElementById("Most_Used_Platform");
  const platformGrid = document.getElementById("platform-grid");
  const selectedPlatformLabel = document.getElementById("selected-platform-label");
  const purposeInput = document.getElementById("Purpose_Of_Use");
  const usageInput = document.getElementById("Avg_Daily_Usage_Hours");
  const unlocksInput = document.getElementById("Daily_Unlocks");
  const sleepInput = document.getElementById("Sleep_Hours_Per_Night");
  const studyInput = document.getElementById("Study_Hours");
  const activityInput = document.getElementById("Physical_Activity_Hours");
  const stressCatInput = document.getElementById("Stress_Level");
  const stressSegmentBar = document.getElementById("stress-segment-bar");
  const selectedStressLabel = document.getElementById("selected-stress-label");

  // API Status, Modal & History Elements
  const apiStatusBtn = document.getElementById("api-status-btn");
  const apiStatusText = document.getElementById("api-status-text");
  const apiModal = document.getElementById("api-modal");
  const closeApiModalBtn = document.getElementById("close-api-modal-btn");
  const apiBaseUrlInput = document.getElementById("api-base-url-input");
  const saveApiBtn = document.getElementById("save-api-btn");
  const payloadPreview = document.getElementById("payload-preview");
  const responsePreview = document.getElementById("response-preview");
  const copyPayloadBtn = document.getElementById("copy-payload-btn");
  const historyCard = document.getElementById("history-card");
  const historyList = document.getElementById("history-list");
  const clearHistoryBtn = document.getElementById("clear-history-btn");
  const toastContainer = document.getElementById("toast-container");

  // Runtime State
  let API_BASE = normalizeUrl(localStorage.getItem(STORAGE_KEYS.apiUrl) || DEFAULT_API_BASE);
  let animFrameId = null;
  let historyItems = loadHistory();
  const dropdownMap = new Map();

  /* --------------------------------------------------------------------------
     Utilities
     -------------------------------------------------------------------------- */
  function normalizeUrl(url) {
    return (url || DEFAULT_API_BASE).trim().replace(/\/+$/, "");
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function showToast(msg) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "opacity 200ms ease, transform 200ms ease";
      setTimeout(() => el.remove(), 220);
    }, 2300);
  }

  function checkIconSvg() {
    return '<svg class="opt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  }

  /* --------------------------------------------------------------------------
     4-State Result Stage Switcher & Gauge Animation
     -------------------------------------------------------------------------- */
  function showStageState(target, tone = "idle") {
    const states = [stateIdle, stateLoading, stateResult, stateError];
    states.forEach((panel) => {
      const active = panel === target;
      panel.classList.toggle("hidden", !active);
      if (active) {
        // Restart CSS entrance animation cleanly
        panel.style.animation = "none";
        void panel.offsetWidth;
        panel.style.animation = "";
      }
    });
    resultStage.setAttribute("data-tone", tone);
  }

  function getScoreBand(score) {
    if (score >= 7.5) {
      return {
        tone: "strong",
        band: "Signal: strong",
        copy: "Your habits point to a well-supported, resilient wellbeing baseline. Keep it up.",
      };
    }
    if (score >= 6.0) {
      return {
        tone: "balanced",
        band: "Signal: balanced",
        copy: "A steady everyday balance. Small improvements in sleep or screen time can lift it further.",
      };
    }
    if (score >= 4.5) {
      return {
        tone: "moderate",
        band: "Signal: strained",
        copy: "Moderate pressure detected. Easing daily screen load and protecting sleep may help.",
      };
    }
    return {
      tone: "low",
      band: "Signal: needs care",
      copy: "Elevated mental strain predicted. Prioritizing rest, offline breaks, and lower stress is advised.",
    };
  }

  function setGaugeVisual(value) {
    const clamped = clamp(value, 0, 10);
    const ratio = clamped / 10;

    // Arc stroke progress
    gaugeFill.style.strokeDashoffset = String(GAUGE_ARC_LENGTH * (1 - ratio));

    // Exact point on top semicircle (pi -> 0)
    const theta = Math.PI * (1 - ratio);
    const x = ARC_CX + ARC_R * Math.cos(theta);
    const y = ARC_CY - ARC_R * Math.sin(theta);
    gaugeKnob.setAttribute("cx", x.toFixed(2));
    gaugeKnob.setAttribute("cy", y.toFixed(2));
  }

  function renderResult(rawScore, payload) {
    const finalScore = clamp(Number(rawScore), 0, 10);
    const info = getScoreBand(finalScore);

    scoreBandEl.textContent = info.band;
    scoreBandEl.className = `stage-serif-title score-band-title tone-${info.tone}`;
    scoreContextEl.textContent = info.copy;

    showStageState(stateResult, info.tone);

    // Choreographed count-up + arc sweep + gliding orb
    if (animFrameId) cancelAnimationFrame(animFrameId);
    setGaugeVisual(0);
    scoreNumberEl.textContent = "0.00";

    const duration = 950;
    const startTime = performance.now();

    function frame(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = finalScore * eased;

      scoreNumberEl.textContent = current.toFixed(2);
      setGaugeVisual(current);

      if (progress < 1) {
        animFrameId = requestAnimationFrame(frame);
      } else {
        scoreNumberEl.textContent = finalScore.toFixed(2);
        setGaugeVisual(finalScore);
      }
    }

    animFrameId = requestAnimationFrame(frame);
    saveToHistory(finalScore, payload, info.tone);
  }

  function renderError(title, message) {
    errorLabelEl.textContent = title;
    errorCopyEl.textContent = message;
    showStageState(stateError, "error");
  }

  /* --------------------------------------------------------------------------
     Country Dropdown & Platform Chips
     -------------------------------------------------------------------------- */
  function populateCountries() {
    const container = document.getElementById("country-options");
    container.innerHTML = COUNTRIES.map(
      (name) => `
        <button type="button" class="select-option" role="option" data-value="${name}">
          <span class="opt-label">${name}</span>
          ${checkIconSvg()}
        </button>`
    ).join("");
  }

  function setPlatformValue(val) {
    platformInput.value = val || "";
    platformGrid.querySelectorAll(".platform-chip").forEach((chip) => {
      const active = chip.dataset.value === val;
      chip.classList.toggle("active", active);
      chip.setAttribute("aria-checked", active ? "true" : "false");
    });

    if (val) {
      selectedPlatformLabel.textContent = val;
      selectedPlatformLabel.classList.add("has-value");
      clearFieldError("Most_Used_Platform");
    } else {
      selectedPlatformLabel.textContent = "Select one";
      selectedPlatformLabel.classList.remove("has-value");
    }
    refreshPayloadPreview();
  }

  function setStressValue(val) {
    stressCatInput.value = val || "";
    stressSegmentBar.querySelectorAll(".stress-seg-btn").forEach((btn) => {
      const active = btn.dataset.value === val;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });

    if (val) {
      selectedStressLabel.textContent = val;
      selectedStressLabel.classList.add("has-value");
      clearFieldError("Stress_Level");
    } else {
      selectedStressLabel.textContent = "Select one";
      selectedStressLabel.classList.remove("has-value");
    }
    refreshPayloadPreview();
  }

  function closeAllDropdowns(except = null) {
    document.querySelectorAll(".custom-select.open").forEach((el) => {
      if (el === except) return;
      el.classList.remove("open", "open-up");
      el.querySelector(".select-trigger")?.setAttribute("aria-expanded", "false");
      el.closest(".form-section")?.classList.remove("dropdown-active");
    });
  }

  function initCustomSelect(selectEl) {
    const fieldName = selectEl.dataset.name;
    const placeholder = selectEl.dataset.placeholder || "Select an option";
    const hiddenInput = selectEl.querySelector('input[type="hidden"]');
    const trigger = selectEl.querySelector(".select-trigger");
    const valueSpan = selectEl.querySelector(".select-value");
    const menu = selectEl.querySelector(".select-menu");
    const optionsWrap = selectEl.querySelector(".select-options");
    const searchInput = selectEl.querySelector(".select-search");
    let focusedIdx = -1;

    function visibleOptions() {
      return Array.from(optionsWrap.querySelectorAll(".select-option:not(.hidden)"));
    }

    function resetSearch() {
      if (!searchInput) return;
      searchInput.value = "";
      optionsWrap.querySelectorAll(".select-option").forEach((o) => o.classList.remove("hidden"));
      optionsWrap.querySelector(".select-empty")?.remove();
    }

    function highlightFocused(list) {
      list.forEach((opt, i) => opt.classList.toggle("is-focused", i === focusedIdx));
      if (focusedIdx >= 0 && list[focusedIdx]) {
        list[focusedIdx].scrollIntoView({ block: "nearest" });
      }
    }

    function openMenu() {
      closeAllDropdowns(selectEl);
      const rect = trigger.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom;
      selectEl.classList.toggle("open-up", below < 260 && rect.top > below);
      selectEl.classList.add("open");
      trigger.setAttribute("aria-expanded", "true");
      selectEl.closest(".form-section")?.classList.add("dropdown-active");
      resetSearch();

      const list = visibleOptions();
      focusedIdx = list.findIndex((o) => o.classList.contains("is-selected"));
      highlightFocused(list);
      if (searchInput) setTimeout(() => searchInput.focus(), 30);
    }

    function closeMenu(refocus = false) {
      selectEl.classList.remove("open", "open-up");
      trigger.setAttribute("aria-expanded", "false");
      selectEl.closest(".form-section")?.classList.remove("dropdown-active");
      if (refocus) trigger.focus();
    }

    function setValue(val) {
      const opts = Array.from(optionsWrap.querySelectorAll(".select-option"));
      const match = opts.find((o) => o.dataset.value === val);
      opts.forEach((o) => o.classList.toggle("is-selected", o === match));

      if (match) {
        hiddenInput.value = match.dataset.value;
        valueSpan.textContent = match.querySelector(".opt-label").textContent;
        valueSpan.classList.remove("is-placeholder");
        clearFieldError(fieldName);
      } else {
        hiddenInput.value = "";
        valueSpan.textContent = placeholder;
        valueSpan.classList.add("is-placeholder");
      }
      refreshPayloadPreview();
    }

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      selectEl.classList.contains("open") ? closeMenu() : openMenu();
    });

    optionsWrap.addEventListener("click", (e) => {
      const opt = e.target.closest(".select-option");
      if (!opt) return;
      setValue(opt.dataset.value);
      closeMenu(true);
    });

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        const q = searchInput.value.trim().toLowerCase();
        let count = 0;
        optionsWrap.querySelectorAll(".select-option").forEach((opt) => {
          const hit = !q || opt.querySelector(".opt-label").textContent.toLowerCase().includes(q);
          opt.classList.toggle("hidden", !hit);
          if (hit) count++;
        });
        let empty = optionsWrap.querySelector(".select-empty");
        if (count === 0) {
          if (!empty) {
            empty = document.createElement("div");
            empty.className = "select-empty";
            empty.textContent = "No matching options";
            optionsWrap.appendChild(empty);
          }
        } else if (empty) {
          empty.remove();
        }
        const list = visibleOptions();
        focusedIdx = list.length ? 0 : -1;
        highlightFocused(list);
      });
    }

    selectEl.addEventListener("keydown", (e) => {
      const isOpen = selectEl.classList.contains("open");
      if (!isOpen) {
        if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) && document.activeElement === trigger) {
          e.preventDefault();
          openMenu();
        }
        return;
      }
      const list = visibleOptions();
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      } else if (e.key === "ArrowDown" && list.length) {
        e.preventDefault();
        focusedIdx = (focusedIdx + 1) % list.length;
        highlightFocused(list);
      } else if (e.key === "ArrowUp" && list.length) {
        e.preventDefault();
        focusedIdx = (focusedIdx - 1 + list.length) % list.length;
        highlightFocused(list);
      } else if (e.key === "Enter" && focusedIdx >= 0 && list[focusedIdx]) {
        e.preventDefault();
        setValue(list[focusedIdx].dataset.value);
        closeMenu(true);
      }
    });

    menu.addEventListener("click", (e) => e.stopPropagation());
    dropdownMap.set(fieldName, { setValue, trigger });
  }

  /* --------------------------------------------------------------------------
     Validation & Payload
     -------------------------------------------------------------------------- */
  function setFieldError(fieldName, msg) {
    const group = document.querySelector(`.field-group[data-field="${fieldName}"]`);
    if (!group) return;
    group.classList.add("has-error");
    const err = group.querySelector(".field-error");
    if (err) err.textContent = msg;
  }

  function clearFieldError(fieldName) {
    const group = document.querySelector(`.field-group[data-field="${fieldName}"]`);
    if (!group) return;
    group.classList.remove("has-error");
    const err = group.querySelector(".field-error");
    if (err) err.textContent = "";
  }

  function clearAllErrors() {
    document.querySelectorAll(".field-group.has-error").forEach((g) => {
      g.classList.remove("has-error");
      const err = g.querySelector(".field-error");
      if (err) err.textContent = "";
    });
  }

  function validateForm() {
    clearAllErrors();
    let firstInvalid = null;

    const fail = (name, msg, target) => {
      setFieldError(name, msg);
      if (!firstInvalid) firstInvalid = target;
    };

    const numRules = [
      { el: ageInput, name: "age", min: 10, max: 100, isInt: true, label: "Age" },
      { el: usageInput, name: "Avg_Daily_Usage_Hours", min: 0, max: 24, isInt: false, label: "Avg daily usage" },
      { el: unlocksInput, name: "Daily_Unlocks", min: 0, max: 10000, isInt: true, label: "Daily unlocks" },
      { el: sleepInput, name: "Sleep_Hours_Per_Night", min: 0, max: 24, isInt: false, label: "Sleep hours" },
      { el: studyInput, name: "Study_Hours", min: 0, max: 24, isInt: true, label: "Study hours" },
      { el: activityInput, name: "Physical_Activity_Hours", min: 0, max: 24, isInt: false, label: "Physical activity" },
    ];

    const choiceRules = [
      { el: genderInput, name: "gender", label: "gender" },
      { el: countryInput, name: "country", label: "country" },
      { el: academicInput, name: "Academic_Level", label: "academic level" },
      { el: platformInput, name: "Most_Used_Platform", label: "platform" },
      { el: purposeInput, name: "Purpose_Of_Use", label: "purpose of use" },
      { el: stressCatInput, name: "Stress_Level", label: "stress level" },
    ];

    for (const r of numRules) {
      const raw = r.el.value.trim();
      if (raw === "") {
        fail(r.name, `Please enter ${r.label.toLowerCase()}.`, r.el);
        continue;
      }
      const num = Number(raw);
      if (Number.isNaN(num) || num < r.min || num > r.max) {
        const range = r.max >= 10000 ? `${r.min}+` : `${r.min}–${r.max}`;
        fail(r.name, `${r.label} must be between ${range}.`, r.el);
        continue;
      }
      if (r.isInt && !Number.isInteger(num)) {
        fail(r.name, `${r.label} must be a whole number.`, r.el);
      }
    }

    for (const c of choiceRules) {
      if (!c.el.value) {
        if (c.name === "Most_Used_Platform") {
          fail(c.name, `Please select ${c.label}.`, platformGrid.querySelector(".platform-chip") || platformGrid);
        } else if (c.name === "Stress_Level") {
          fail(c.name, `Please select ${c.label}.`, stressSegmentBar.querySelector(".stress-seg-btn") || stressSegmentBar);
        } else {
          const ctrl = dropdownMap.get(c.name);
          fail(c.name, `Please select ${c.label}.`, ctrl ? ctrl.trigger : c.el);
        }
      }
    }

    if (firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => firstInvalid.focus(), 200);
      return false;
    }
    return true;
  }

  function buildPayload() {
    return {
      age: ageInput.value !== "" ? parseInt(ageInput.value, 10) : null,
      gender: genderInput.value || null,
      country: countryInput.value || null,
      Academic_Level: academicInput.value || null,
      Most_Used_Platform: platformInput.value || null,
      Purpose_Of_Use: purposeInput.value || null,
      Avg_Daily_Usage_Hours: usageInput.value !== "" ? parseFloat(usageInput.value) : null,
      Daily_Unlocks: unlocksInput.value !== "" ? parseInt(unlocksInput.value, 10) : null,
      Study_Hours: studyInput.value !== "" ? parseInt(studyInput.value, 10) : null,
      Physical_Activity_Hours: activityInput.value !== "" ? parseFloat(activityInput.value) : null,
      Sleep_Hours_Per_Night: sleepInput.value !== "" ? parseFloat(sleepInput.value) : null,
      Stress_Level: stressCatInput.value || null,
    };
  }

  function refreshPayloadPreview() {
    payloadPreview.textContent = JSON.stringify(buildPayload(), null, 2);
  }

  /* --------------------------------------------------------------------------
     API Communication (GET / & POST /predict)
     -------------------------------------------------------------------------- */
  async function checkApiHealth(silent = true) {
    apiStatusBtn.className = "api-pill status-checking";
    apiStatusText.textContent = "Checking API…";

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);

    try {
      const res = await fetch(`${API_BASE}/`, { method: "GET", signal: ctrl.signal });
      clearTimeout(timer);

      if (res.ok) {
        apiStatusBtn.className = "api-pill status-online";
        apiStatusText.textContent = "API Online";
        if (!silent) showToast("Connected to FastAPI backend");
        return true;
      }
      apiStatusBtn.className = "api-pill status-offline";
      apiStatusText.textContent = `HTTP ${res.status}`;
      return false;
    } catch {
      clearTimeout(timer);
      apiStatusBtn.className = "api-pill status-offline";
      apiStatusText.textContent = "API Offline";
      if (!silent) showToast("Could not connect to FastAPI server");
      return false;
    }
  }

  async function runPrediction() {
    if (!validateForm()) {
      showToast("Please fill in all required fields");
      return;
    }

    const payload = buildPayload();
    refreshPayloadPreview();

    submitBtn.disabled = true;
    submitBtnText.textContent = "Reading signal…";
    showStageState(stateLoading, "loading");

    if (window.innerWidth <= 1024) {
      resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    const endpoint = `${API_BASE}/predict`;
    const minWait = sleep(480);

    try {
      const [res] = await Promise.all([
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        }),
        minWait,
      ]);

      const rawText = await res.text();
      let parsed = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = rawText;
      }

      responsePreview.textContent =
        typeof parsed === "object" ? JSON.stringify(parsed, null, 2) : String(parsed || `HTTP ${res.status}`);

      if (!res.ok) {
        let detail = `Server returned HTTP ${res.status}.`;
        if (parsed && Array.isArray(parsed.detail)) {
          detail = parsed.detail.map((d) => `${(d.loc || []).join(".")}: ${d.msg}`).join(" | ");
        } else if (parsed && typeof parsed.detail === "string") {
          detail = parsed.detail;
        }
        apiStatusBtn.className = "api-pill status-offline";
        apiStatusText.textContent = `Error ${res.status}`;
        renderError(`Backend error (${res.status})`, detail);
      } else if (parsed && typeof parsed.prediction === "number") {
        apiStatusBtn.className = "api-pill status-online";
        apiStatusText.textContent = "API Online";
        renderResult(parsed.prediction, payload);
      } else {
        renderError("Unexpected response", `Expected { "prediction": number } from ${endpoint}.`);
      }
    } catch (err) {
      await minWait;
      responsePreview.textContent = `Network / CORS Error: ${err.message}`;
      apiStatusBtn.className = "api-pill status-offline";
      apiStatusText.textContent = "API Offline";
      renderError(
        "Couldn't reach the model",
        `Request to ${endpoint} failed (${err.message}). Make sure FastAPI is running and CORS is enabled.`
      );
    } finally {
      submitBtn.disabled = false;
      submitBtnText.textContent = "Predict Mental Health Score";
    }
  }

  /* --------------------------------------------------------------------------
     History Persistence
     -------------------------------------------------------------------------- */
  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.history);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveToHistory(score, payload, tone) {
    const entry = {
      id: Date.now(),
      score,
      tone,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      payload,
    };
    historyItems = [entry, ...historyItems].slice(0, 5);
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(historyItems));
    } catch {
      // Ignore storage quota errors
    }
    renderHistory();
  }

  function renderHistory() {
    if (!historyItems.length) {
      historyCard.classList.add("hidden");
      historyList.innerHTML = "";
      return;
    }

    historyCard.classList.remove("hidden");
    historyList.innerHTML = historyItems
      .map(
        (item) => `
          <button type="button" class="history-item" data-id="${item.id}" title="Click to reload inputs">
            <div class="history-meta">
              <span class="history-title">${item.payload.Most_Used_Platform} • ${item.payload.Avg_Daily_Usage_Hours}h usage • ${item.payload.Sleep_Hours_Per_Night}h sleep</span>
              <span class="history-sub">${item.payload.Stress_Level} stress • ${item.time}</span>
            </div>
            <span class="history-score pill-${item.tone || "balanced"}">${item.score.toFixed(2)}</span>
          </button>`
      )
      .join("");
  }

  function fillFromPayload(p) {
    ageInput.value = p.age ?? "";
    usageInput.value = p.Avg_Daily_Usage_Hours ?? "";
    unlocksInput.value = p.Daily_Unlocks ?? "";
    sleepInput.value = p.Sleep_Hours_Per_Night ?? "";
    studyInput.value = p.Study_Hours ?? "";
    activityInput.value = p.Physical_Activity_Hours ?? "";

    ["gender", "country", "Academic_Level", "Purpose_Of_Use"].forEach((k) => {
      dropdownMap.get(k)?.setValue(p[k] || "");
    });
    setPlatformValue(p.Most_Used_Platform || "");
    setStressValue(p.Stress_Level || "");
    clearAllErrors();
    refreshPayloadPreview();
  }

  function clearForm() {
    if (animFrameId) cancelAnimationFrame(animFrameId);
    form.reset();
    dropdownMap.forEach((ctrl) => ctrl.setValue(""));
    setPlatformValue("");
    setStressValue("");
    clearAllErrors();
    showStageState(stateIdle, "idle");
    refreshPayloadPreview();
  }

  /* --------------------------------------------------------------------------
     Theme & Modal
     -------------------------------------------------------------------------- */
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    document.documentElement.setAttribute("data-theme", saved === "light" ? "light" : "dark");
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_KEYS.theme, next);
  }

  function openModal() {
    apiBaseUrlInput.value = API_BASE;
    refreshPayloadPreview();
    apiModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    apiModal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  /* --------------------------------------------------------------------------
     Boot
     -------------------------------------------------------------------------- */
  function init() {
    initTheme();
    populateCountries();

    document.querySelectorAll(".custom-select").forEach(initCustomSelect);
    document.addEventListener("click", () => closeAllDropdowns());

    platformGrid.addEventListener("click", (e) => {
      const chip = e.target.closest(".platform-chip");
      if (chip) setPlatformValue(chip.dataset.value);
    });

    stressSegmentBar.addEventListener("click", (e) => {
      const btn = e.target.closest(".stress-seg-btn");
      if (btn) setStressValue(btn.dataset.value);
    });

    [ageInput, usageInput, unlocksInput, sleepInput, studyInput, activityInput].forEach((input) => {
      input.addEventListener("input", () => {
        clearFieldError(input.name);
        refreshPayloadPreview();
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      runPrediction();
    });

    formClearBtn.addEventListener("click", () => {
      clearForm();
      showToast("Form cleared");
    });

    runAgainBtn.addEventListener("click", () => {
      showStageState(stateIdle, "idle");
      if (window.innerWidth <= 1024) {
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    errorRetryBtn.addEventListener("click", runPrediction);
    errorConfigBtn.addEventListener("click", openModal);
    themeToggleBtn.addEventListener("click", toggleTheme);

    historyList.addEventListener("click", (e) => {
      const btn = e.target.closest(".history-item");
      if (!btn) return;
      const found = historyItems.find((h) => h.id === Number(btn.dataset.id));
      if (found) {
        fillFromPayload(found.payload);
        showToast("Loaded inputs from history");
      }
    });

    clearHistoryBtn.addEventListener("click", () => {
      historyItems = [];
      localStorage.removeItem(STORAGE_KEYS.history);
      renderHistory();
      showToast("History cleared");
    });

    apiStatusBtn.addEventListener("click", openModal);
    closeApiModalBtn.addEventListener("click", closeModal);
    apiModal.addEventListener("click", (e) => {
      if (e.target === apiModal) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !apiModal.classList.contains("hidden")) closeModal();
    });

    saveApiBtn.addEventListener("click", async () => {
      API_BASE = normalizeUrl(apiBaseUrlInput.value);
      localStorage.setItem(STORAGE_KEYS.apiUrl, API_BASE);
      await checkApiHealth(false);
    });

    copyPayloadBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(payloadPreview.textContent);
        showToast("JSON copied");
      } catch {
        showToast("Could not copy automatically");
      }
    });

    showStageState(stateIdle, "idle");
    renderHistory();
    refreshPayloadPreview();
    checkApiHealth(true);
  }

  init();
})();

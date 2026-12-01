/* ==========================================================================
   CalorieWise — Client-Side Calculation, Unit Conversion & UI Controller
   Mifflin-St Jeor Adult Equation (18+) • Zero External Dependencies
   ========================================================================== */

(function () {
  "use strict";

  const ACTIVITY_CONFIG = {
    "1.2": {
      label: "Sedentary",
      multiplier: 1.2,
      description: "Little or no exercise; mostly desk or seated work throughout the day."
    },
    "1.375": {
      label: "Lightly Active",
      multiplier: 1.375,
      description: "Light exercise, casual walking, or light movement 1–3 days per week."
    },
    "1.55": {
      label: "Moderately Active",
      multiplier: 1.55,
      description: "Moderate exercise or sports about 3–5 days per week alongside daily routine movement."
    },
    "1.725": {
      label: "Very Active",
      multiplier: 1.725,
      description: "Hard exercise or sports 6–7 days per week."
    },
    "1.9": {
      label: "Extra Active",
      multiplier: 1.9,
      description: "Very hard daily physical training or physically demanding manual labor."
    }
  };

  const CM_PER_INCH = 2.54;
  const INCHES_PER_FOOT = 12;
  const LBS_PER_KG = 2.2046226218;

  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle");
  const hamburgerBtn = document.getElementById("hamburger-btn");
  const navMenu = document.getElementById("nav-menu");
  const navLinks = document.querySelectorAll(".nav-link");

  const form = document.getElementById("calorie-form");
  const unitMetricBtn = document.getElementById("unit-metric");
  const unitImperialBtn = document.getElementById("unit-imperial");
  const metricHeightGroup = document.getElementById("metric-height-group");
  const imperialHeightGroup = document.getElementById("imperial-height-group");
  const metricWeightGroup = document.getElementById("metric-weight-group");
  const imperialWeightGroup = document.getElementById("imperial-weight-group");

  const ageInput = document.getElementById("age-input");
  const sexSelect = document.getElementById("sex-select");
  const heightCmInput = document.getElementById("height-cm");
  const heightFtInput = document.getElementById("height-ft");
  const heightInInput = document.getElementById("height-in");
  const weightKgInput = document.getElementById("weight-kg");
  const weightLbsInput = document.getElementById("weight-lbs");
  const activitySelect = document.getElementById("activity-select");
  const activityDescEl = document.getElementById("activity-desc");

  const ageErrorEl = document.getElementById("age-error");
  const sexErrorEl = document.getElementById("sex-error");
  const heightErrorEl = document.getElementById("height-error");
  const weightErrorEl = document.getElementById("weight-error");
  const activityErrorEl = document.getElementById("activity-error");

  const resultsPlaceholder = document.getElementById("results-placeholder");
  const under18Notice = document.getElementById("under18-notice");
  const resultsDashboard = document.getElementById("results-dashboard");

  const resTdeeMain = document.getElementById("res-tdee-main");
  const resTdeeCard = document.getElementById("res-tdee-card");
  const resBmr = document.getElementById("res-bmr");
  const resActivity = document.getElementById("res-activity");
  const resActivityInline = document.getElementById("res-activity-inline");
  const resMultiplier = document.getElementById("res-multiplier");
  const resExplanation = document.getElementById("res-explanation");

  const svgBmrBar = document.getElementById("svg-bmr-bar");
  const svgActBar = document.getElementById("svg-act-bar");
  const resBreakdownRatio = document.getElementById("res-breakdown-ratio");
  const resBmrPct = document.getElementById("res-bmr-pct");
  const resActPct = document.getElementById("res-act-pct");
  const resBmrKcal = document.getElementById("res-bmr-kcal");
  const resActKcal = document.getElementById("res-act-kcal");

  const resetBtn = document.getElementById("reset-btn");
  const under18ResetBtn = document.getElementById("under18-reset-btn");
  const resultsResetBtn = document.getElementById("results-reset-btn");
  const recalculateBtn = document.getElementById("recalculate-btn");
  const printBtn = document.getElementById("print-btn");

  let currentUnit = "metric";
  let hasCalculatedOnce = false;

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem("caloriewise_theme");
    } catch (_) {
      saved = null;
    }

    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      applyTheme("dark");
    } else {
      applyTheme("light");
    }
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    htmlEl.setAttribute("data-theme", isDark ? "dark" : "light");
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(isDark));
      const icon = themeToggleBtn.querySelector(".theme-icon");
      const label = themeToggleBtn.querySelector(".theme-label");
      if (icon) icon.textContent = isDark ? "☀️" : "🌙";
      if (label) label.textContent = isDark ? "Light" : "Dark";
    }
    try {
      localStorage.setItem("caloriewise_theme", theme);
    } catch (_) {
      // Ignore storage restrictions
    }
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });
  }

  function closeMobileMenu() {
    if (!navMenu || !hamburgerBtn) return;
    navMenu.classList.remove("open");
    hamburgerBtn.setAttribute("aria-expanded", "false");
  }

  if (hamburgerBtn && navMenu) {
    hamburgerBtn.addEventListener("click", () => {
      const isExpanded = hamburgerBtn.getAttribute("aria-expanded") === "true";
      hamburgerBtn.setAttribute("aria-expanded", String(!isExpanded));
      navMenu.classList.toggle("open", !isExpanded);
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", closeMobileMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && hamburgerBtn.getAttribute("aria-expanded") === "true") {
        closeMobileMenu();
        hamburgerBtn.focus();
      }
    });
  }

  function cmToFeetAndInches(cm) {
    const totalInches = cm / CM_PER_INCH;
    let feet = Math.floor(totalInches / INCHES_PER_FOOT);
    let inches = Number((totalInches - feet * INCHES_PER_FOOT).toFixed(1));
    if (inches >= 12) {
      feet += 1;
      inches = 0;
    }
    return { feet, inches };
  }

  function feetAndInchesToCm(feet, inches) {
    const totalInches = (Number(feet) || 0) * INCHES_PER_FOOT + (Number(inches) || 0);
    return totalInches * CM_PER_INCH;
  }

  function kgToLbs(kg) {
    return Number((kg * LBS_PER_KG).toFixed(1));
  }

  function lbsToKg(lbs) {
    return lbs / LBS_PER_KG;
  }

  function switchUnit(targetUnit) {
    if (targetUnit === currentUnit) return;

    if (targetUnit === "imperial") {
      const cmVal = parseFloat(heightCmInput.value);
      if (!Number.isNaN(cmVal) && cmVal > 0) {
        const { feet, inches } = cmToFeetAndInches(cmVal);
        heightFtInput.value = String(feet);
        heightInInput.value = String(inches);
      }

      const kgVal = parseFloat(weightKgInput.value);
      if (!Number.isNaN(kgVal) && kgVal > 0) {
        weightLbsInput.value = String(kgToLbs(kgVal));
      }

      metricHeightGroup.classList.add("hidden");
      metricWeightGroup.classList.add("hidden");
      imperialHeightGroup.classList.remove("hidden");
      imperialWeightGroup.classList.remove("hidden");

      unitImperialBtn.classList.add("active");
      unitImperialBtn.setAttribute("aria-pressed", "true");
      unitMetricBtn.classList.remove("active");
      unitMetricBtn.setAttribute("aria-pressed", "false");
    } else {
      const ftVal = parseFloat(heightFtInput.value);
      const inVal = parseFloat(heightInInput.value);
      if ((!Number.isNaN(ftVal) && ftVal > 0) || (!Number.isNaN(inVal) && inVal > 0)) {
        const cmConverted = feetAndInchesToCm(ftVal, inVal);
        heightCmInput.value = String(Number(cmConverted.toFixed(1)));
      }

      const lbsVal = parseFloat(weightLbsInput.value);
      if (!Number.isNaN(lbsVal) && lbsVal > 0) {
        const kgConverted = lbsToKg(lbsVal);
        weightKgInput.value = String(Number(kgConverted.toFixed(1)));
      }

      imperialHeightGroup.classList.add("hidden");
      imperialWeightGroup.classList.add("hidden");
      metricHeightGroup.classList.remove("hidden");
      metricWeightGroup.classList.remove("hidden");

      unitMetricBtn.classList.add("active");
      unitMetricBtn.setAttribute("aria-pressed", "true");
      unitImperialBtn.classList.remove("active");
      unitImperialBtn.setAttribute("aria-pressed", "false");
    }

    currentUnit = targetUnit;
    clearFieldErrors();
    if (hasCalculatedOnce) {
      runCalculation({ silentIfUnder18: false });
    }
  }

  unitMetricBtn.addEventListener("click", () => switchUnit("metric"));
  unitImperialBtn.addEventListener("click", () => switchUnit("imperial"));

  function updateActivityDescription() {
    const key = activitySelect.value;
    const cfg = ACTIVITY_CONFIG[key] || ACTIVITY_CONFIG["1.55"];
    activityDescEl.textContent = cfg.description;
  }

  activitySelect.addEventListener("change", () => {
    updateActivityDescription();
    if (hasCalculatedOnce) {
      runCalculation({ silentIfUnder18: false });
    }
  });

  function clearFieldErrors() {
    [ageErrorEl, sexErrorEl, heightErrorEl, weightErrorEl, activityErrorEl].forEach((el) => {
      if (el) el.textContent = "";
    });
    [
      ageInput,
      sexSelect,
      heightCmInput,
      heightFtInput,
      heightInInput,
      weightKgInput,
      weightLbsInput,
      activitySelect
    ].forEach((el) => {
      if (el) el.classList.remove("invalid");
    });
  }

  function showPanel(panelName) {
    resultsPlaceholder.classList.toggle("hidden", panelName !== "placeholder");
    under18Notice.classList.toggle("hidden", panelName !== "under18");
    resultsDashboard.classList.toggle("hidden", panelName !== "dashboard");
  }

  function getNormalizedMeasurements() {
    let heightCm = NaN;
    let weightKg = NaN;

    if (currentUnit === "metric") {
      heightCm = parseFloat(heightCmInput.value);
      weightKg = parseFloat(weightKgInput.value);
    } else {
      const ft = parseFloat(heightFtInput.value);
      const inches = parseFloat(heightInInput.value || "0");
      if (!Number.isNaN(ft) || !Number.isNaN(inches)) {
        const safeFt = Number.isNaN(ft) ? 0 : ft;
        const safeIn = Number.isNaN(inches) ? 0 : inches;
        if (safeFt > 0 || safeIn > 0) {
          heightCm = feetAndInchesToCm(safeFt, safeIn);
        }
      }
      const lbs = parseFloat(weightLbsInput.value);
      if (!Number.isNaN(lbs)) {
        weightKg = lbsToKg(lbs);
      }
    }

    return { heightCm, weightKg };
  }

  function validateInputs() {
    clearFieldErrors();
    let isValid = true;

    const ageRaw = ageInput.value.trim();
    const ageVal = Number(ageRaw);
    if (!ageRaw || Number.isNaN(ageVal) || !Number.isInteger(ageVal) || ageVal < 1 || ageVal > 120) {
      ageErrorEl.textContent = "Please enter a valid whole-number age between 1 and 120.";
      ageInput.classList.add("invalid");
      isValid = false;
    }

    const sexVal = sexSelect.value;
    if (sexVal !== "male" && sexVal !== "female") {
      sexErrorEl.textContent = "Please select Male or Female for the Mifflin-St Jeor formula.";
      sexSelect.classList.add("invalid");
      isValid = false;
    }

    const { heightCm, weightKg } = getNormalizedMeasurements();

    if (Number.isNaN(heightCm) || heightCm < 80 || heightCm > 260) {
      heightErrorEl.textContent =
        currentUnit === "metric"
          ? "Please enter a valid height between 80 cm and 260 cm."
          : "Please enter a valid height between 2 ft 8 in and 8 ft 6 in.";
      if (currentUnit === "metric") {
        heightCmInput.classList.add("invalid");
      } else {
        heightFtInput.classList.add("invalid");
        heightInInput.classList.add("invalid");
      }
      isValid = false;
    }

    if (Number.isNaN(weightKg) || weightKg < 25 || weightKg > 350) {
      weightErrorEl.textContent =
        currentUnit === "metric"
          ? "Please enter a valid weight between 25 kg and 350 kg."
          : "Please enter a valid weight between 55 lbs and 770 lbs.";
      if (currentUnit === "metric") {
        weightKgInput.classList.add("invalid");
      } else {
        weightLbsInput.classList.add("invalid");
      }
      isValid = false;
    }

    const actKey = activitySelect.value;
    if (!ACTIVITY_CONFIG[actKey]) {
      activityErrorEl.textContent = "Please select an activity level.";
      activitySelect.classList.add("invalid");
      isValid = false;
    }

    return { isValid, ageVal, sexVal, heightCm, weightKg, actKey };
  }

  function calculateMifflinStJeor({ ageVal, sexVal, heightCm, weightKg, actKey }) {
    const sexOffset = sexVal === "male" ? 5 : -161;
    const rawBmr = 10 * weightKg + 6.25 * heightCm - 5 * ageVal + sexOffset;
    const cfg = ACTIVITY_CONFIG[actKey];
    const rawTdee = rawBmr * cfg.multiplier;

    const bmr = Math.max(0, Math.round(rawBmr));
    const tdee = Math.max(0, Math.round(rawTdee));
    const activityKcal = Math.max(0, tdee - bmr);

    return {
      bmr,
      tdee,
      activityKcal,
      activityLabel: cfg.label,
      multiplier: cfg.multiplier
    };
  }

  function animateCounter(el, targetValue, duration = 450) {
    if (!el) return;
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startValue = Number(el.textContent.replace(/[^0-9]/g, "")) || 0;

    if (prefersReduced || duration <= 0) {
      el.textContent = targetValue.toLocaleString();
      return;
    }

    const startTime = performance.now();
    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startValue + (targetValue - startValue) * eased);
      el.textContent = current.toLocaleString();

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = targetValue.toLocaleString();
      }
    }

    requestAnimationFrame(step);
  }

  function updateVisualBreakdown({ bmr, tdee, activityKcal }) {
    const safeTotal = tdee > 0 ? tdee : 1;
    const bmrShare = Math.min(Math.max(bmr / safeTotal, 0), 1);
    const bmrPercent = Math.round(bmrShare * 100);
    const actPercent = Math.max(0, 100 - bmrPercent);

    const totalSvgWidth = 400;
    const gap = 4;
    const usableWidth = totalSvgWidth - gap;
    const bmrWidth = Math.round(usableWidth * bmrShare);
    const actWidth = Math.max(0, usableWidth - bmrWidth);

    if (svgBmrBar) {
      svgBmrBar.setAttribute("width", String(bmrWidth));
    }
    if (svgActBar) {
      svgActBar.setAttribute("x", String(bmrWidth + gap));
      svgActBar.setAttribute("width", String(actWidth));
    }

    if (resBreakdownRatio) {
      resBreakdownRatio.textContent = `${bmrPercent}% Resting / ${actPercent}% Activity`;
    }
    if (resBmrPct) resBmrPct.textContent = `${bmrPercent}%`;
    if (resActPct) resActPct.textContent = `${actPercent}%`;
    if (resBmrKcal) resBmrKcal.textContent = bmr.toLocaleString();
    if (resActKcal) resActKcal.textContent = activityKcal.toLocaleString();
  }

  function renderResults(data) {
    showPanel("dashboard");

    animateCounter(resTdeeMain, data.tdee, 500);
    animateCounter(resTdeeCard, data.tdee, 500);
    animateCounter(resBmr, data.bmr, 450);

    resActivity.textContent = data.activityLabel;
    resActivityInline.textContent = data.activityLabel;
    resMultiplier.textContent = `Multiplier: ${data.multiplier}×`;

    resExplanation.textContent =
      `Your estimated Basal Metabolic Rate (BMR) is ${data.bmr.toLocaleString()} kcal/day at rest. ` +
      `Multiplying by ${data.multiplier} (${data.activityLabel}) gives an estimated Total Daily Energy Expenditure (TDEE) ` +
      `of ${data.tdee.toLocaleString()} kcal/day—an educational estimate of daily maintenance energy needs, not medical advice.`;

    updateVisualBreakdown(data);
  }

  function runCalculation({ silentIfUnder18 = false } = {}) {
    const check = validateInputs();
    if (!check.isValid) {
      return false;
    }

    if (check.ageVal < 18) {
      hasCalculatedOnce = true;
      showPanel("under18");
      if (!silentIfUnder18) {
        under18Notice.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      return true;
    }

    const result = calculateMifflinStJeor(check);
    hasCalculatedOnce = true;
    renderResults(result);
    return true;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const ok = runCalculation();
    if (ok && window.innerWidth < 961) {
      resultsDashboard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  [ageInput, sexSelect, heightCmInput, heightFtInput, heightInInput, weightKgInput, weightLbsInput].forEach(
    (inputEl) => {
      if (!inputEl) return;
      inputEl.addEventListener("input", () => {
        if (hasCalculatedOnce) {
          runCalculation({ silentIfUnder18: true });
        }
      });
    }
  );

  function resetCalculator() {
    form.reset();
    currentUnit = "metric";
    imperialHeightGroup.classList.add("hidden");
    imperialWeightGroup.classList.add("hidden");
    metricHeightGroup.classList.remove("hidden");
    metricWeightGroup.classList.remove("hidden");
    unitMetricBtn.classList.add("active");
    unitMetricBtn.setAttribute("aria-pressed", "true");
    unitImperialBtn.classList.remove("active");
    unitImperialBtn.setAttribute("aria-pressed", "false");
    activitySelect.value = "1.55";
    updateActivityDescription();
    clearFieldErrors();
    hasCalculatedOnce = false;
    showPanel("placeholder");
  }

  if (resetBtn) resetBtn.addEventListener("click", resetCalculator);
  if (under18ResetBtn) under18ResetBtn.addEventListener("click", resetCalculator);
  if (resultsResetBtn) resultsResetBtn.addEventListener("click", resetCalculator);

  if (recalculateBtn) {
    recalculateBtn.addEventListener("click", () => {
      ageInput.focus();
      ageInput.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }

  const accordionTriggers = document.querySelectorAll(".accordion-trigger");
  accordionTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const expanded = trigger.getAttribute("aria-expanded") === "true";
      const panelId = trigger.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;

      trigger.setAttribute("aria-expanded", String(!expanded));
      if (panel) {
        panel.hidden = expanded;
      }
    });
  });

  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  initTheme();
  updateActivityDescription();
})();

import { SITE } from "./data.js";

/* ==========================================================
   FREQUENCY DISPLAY + DECORATIVE DIAL

   The dial follows the existing slider.
   It cannot be clicked, dragged, or keyboard-focused.
   ========================================================== */

function initializeRadioControls() {
  const radio = document.getElementById("radio");
  const range = document.getElementById("tuning-range");

  if (!radio || !range) return;

  // Remove an existing instance before creating this version.
  radio.querySelector(".radio-controls")?.remove();

  const suppliedMin = Number(SITE.receiver?.frequencyMin);
  const suppliedMax = Number(SITE.receiver?.frequencyMax);

  const frequencyMin = Number.isFinite(suppliedMin)
    ? suppliedMin
    : 88;

  const frequencyMax = Number.isFinite(suppliedMax)
    ? suppliedMax
    : 108;

  const controls = document.createElement("div");
  controls.className = "radio-controls";

  /*
    Both visuals duplicate the accessible native slider,
    so they do not need additional screen-reader announcements.
  */
  controls.setAttribute("aria-hidden", "true");

  const display = document.createElement("div");
  display.className = "radio-frequency-display";

  const value = document.createElement("span");
  value.className = "radio-frequency-value";

  const suffix = document.createElement("span");
  suffix.className = "radio-frequency-suffix";
  suffix.textContent = "MHz";

  display.append(value, suffix);

  const knob = document.createElement("div");
  knob.className = "radio-knob radio-knob-decorative";

  const pointer = document.createElement("span");
  pointer.className = "radio-knob-pointer";

  knob.append(pointer);
  controls.append(display, knob);

  const footer = radio.querySelector(".radio-footer");

  if (footer) {
    footer.before(controls);
  } else {
    radio.append(controls);
  }

  function update() {
    const min = Number(range.min) || 0;
    const max = Number(range.max) || 1;
    const current = Number(range.value) || 0;

    const fraction = Math.max(
      0,
      Math.min(
        1,
        (current - min) / Math.max(0.001, max - min)
      )
    );

    const frequency =
      frequencyMin + (frequencyMax - frequencyMin) * fraction;

    value.textContent = frequency.toFixed(1);

    knob.style.setProperty(
      "--knob-angle",
      `${-135 + fraction * 270}deg`
    );
  }

  range.addEventListener("input", update);
  range.addEventListener("change", update);
  window.addEventListener("portfolio:highlight", update);

  const observer = new MutationObserver(update);

  observer.observe(range, {
    attributes: true,
    attributeFilter: ["max", "min", "aria-valuetext"],
  });

  update();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeRadioControls,
    { once: true }
  );
} else {
  initializeRadioControls();
}

import { SITE } from "./data.js";

/* ==========================================================
   FREQUENCY READOUT AND TUNING KNOB

   Drag up/right to increase.
   Drag down/left to decrease.
   Arrow keys also work.

   This display is an interface frequency, not actual RF tuning.
   ========================================================== */

function initializeRadioControls() {
  const radio = document.getElementById("radio");
  const range = document.getElementById("tuning-range");

  if (!radio || !range || radio.querySelector(".radio-controls")) {
    return;
  }

  const suppliedMin = Number(SITE.receiver?.frequencyMin);
  const suppliedMax = Number(SITE.receiver?.frequencyMax);

  const frequencyMin = Number.isFinite(suppliedMin) ? suppliedMin : 88;
  const frequencyMax = Number.isFinite(suppliedMax) ? suppliedMax : 108;

  const controls = document.createElement("div");
  controls.className = "radio-controls";

  const displayUnit = document.createElement("div");
  displayUnit.className = "radio-frequency-unit";

  const displayLabel = document.createElement("span");
  displayLabel.className = "radio-frequency-label";
  displayLabel.textContent = "TUNING";

  const display = document.createElement("div");
  display.className = "radio-frequency-display";
  display.setAttribute("aria-hidden", "true");

  const value = document.createElement("span");
  value.className = "radio-frequency-value";

  const suffix = document.createElement("span");
  suffix.className = "radio-frequency-suffix";
  suffix.textContent = "MHz";

  display.append(value, suffix);
  displayUnit.append(displayLabel, display);

  const knobUnit = document.createElement("div");
  knobUnit.className = "radio-knob-unit";

  const knob = document.createElement("div");
  knob.className = "radio-knob";
  knob.tabIndex = 0;
  knob.setAttribute("role", "slider");
  knob.setAttribute("aria-label", "Radio tuning knob");
  knob.setAttribute("aria-orientation", "horizontal");

  const pointer = document.createElement("span");
  pointer.className = "radio-knob-pointer";
  pointer.setAttribute("aria-hidden", "true");

  const knobLabel = document.createElement("span");
  knobLabel.className = "radio-frequency-label";
  knobLabel.textContent = "TUNE";

  knob.append(pointer);
  knobUnit.append(knob, knobLabel);
  controls.append(displayUnit, knobUnit);

  // Put the controls before the section readout and Select button.
  const footer = radio.querySelector(".radio-footer");

  if (footer) {
    footer.before(controls);
  } else {
    radio.append(controls);
  }

  let drag = null;

  function limits() {
    return {
      min: Number(range.min) || 0,
      max: Number(range.max) || 1,
    };
  }

  function update() {
    const { min, max } = limits();
    const current = Number(range.value) || 0;
    const fraction = Math.max(
      0,
      Math.min(1, (current - min) / Math.max(0.001, max - min))
    );

    const frequency =
      frequencyMin + (frequencyMax - frequencyMin) * fraction;

    value.textContent = frequency.toFixed(1);

    knob.style.setProperty(
      "--knob-angle",
      `${-135 + fraction * 270}deg`
    );

    knob.setAttribute("aria-valuemin", String(min));
    knob.setAttribute("aria-valuemax", String(max));
    knob.setAttribute("aria-valuenow", String(current));

    knob.setAttribute(
      "aria-valuetext",
      `${frequency.toFixed(1)} megahertz. ${
        range.getAttribute("aria-valuetext") || ""
      }`
    );
  }

  function setValue(next, released = false) {
    const { min, max } = limits();

    range.value = String(Math.max(min, Math.min(max, next)));

    // Uses the existing main.js preview behavior.
    range.dispatchEvent(new Event("input", { bubbles: true }));

    if (released) {
      // Uses the existing snap-on-release behavior.
      range.dispatchEvent(new Event("change", { bubbles: true }));
    }

    update();
  }

  function finishDrag() {
    if (!drag) return;

    const previous = drag;
    drag = null;
    knob.classList.remove("is-dragging");

    try {
      if (knob.hasPointerCapture(previous.id)) {
        knob.releasePointerCapture(previous.id);
      }
    } catch {
      // Capture may already be released.
    }

    setValue(Number(range.value), true);
  }

  knob.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || drag) return;

    event.preventDefault();
    knob.focus({ preventScroll: true });

    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      value: Number(range.value),
    };

    knob.classList.add("is-dragging");

    try {
      knob.setPointerCapture(event.pointerId);
    } catch {
      // Window listeners still handle the drag.
    }
  });

  window.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;

    const { min, max } = limits();

    const movement =
      event.clientX - drag.x + drag.y - event.clientY;

    setValue(drag.value + movement / 260 * (max - min));
  });

  window.addEventListener("pointerup", (event) => {
    if (drag && event.pointerId === drag.id) finishDrag();
  });

  window.addEventListener("pointercancel", (event) => {
    if (drag && event.pointerId === drag.id) finishDrag();
  });

  knob.addEventListener("lostpointercapture", finishDrag);
  window.addEventListener("blur", finishDrag);

  knob.addEventListener("keydown", (event) => {
    const { min, max } = limits();
    let next = Number(range.value);

    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        next += event.shiftKey ? 1 : 0.1;
        break;

      case "ArrowLeft":
      case "ArrowDown":
        next -= event.shiftKey ? 1 : 0.1;
        break;

      case "Home":
        next = min;
        break;

      case "End":
        next = max;
        break;

      case "Enter":
      case " ":
        event.preventDefault();
        setValue(next, true);
        document.getElementById("open-station")?.click();
        return;

      default:
        return;
    }

    event.preventDefault();
    setValue(next);
  });

  range.addEventListener("input", update);
  range.addEventListener("change", update);

  window.addEventListener("portfolio:highlight", update);

  const observer = new MutationObserver(update);

  observer.observe(range, {
    attributes: true,
    attributeFilter: ["max", "aria-valuetext"],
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

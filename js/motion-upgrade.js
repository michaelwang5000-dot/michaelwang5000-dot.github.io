/* ==========================================================
   LIVE CLOCK AND DECORATIVE PARALLAX
   ========================================================== */

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

/*
  Conservative touch-device exclusion.
  Hybrid touch-screen laptops also get steady decorative layers.
*/
const hasTouch = navigator.maxTouchPoints > 0;

function initializeClock() {
  const panel = document.querySelector(".year-module");
  if (!panel) return;

  const label = panel.querySelector(".instrument-label");
  if (label) label.textContent = "Portfolio";

  const clock = document.createElement("div");
  clock.className = "portfolio-clock";
  clock.setAttribute("role", "img");

  const digits = [];

  [3, 2, 2, 2].forEach((length, groupIndex) => {
    if (groupIndex > 0) {
      const separator = document.createElement("span");
      separator.className = "clock-separator";
      separator.textContent = ":";
      separator.setAttribute("aria-hidden", "true");
      clock.append(separator);
    }

    const group = document.createElement("span");
    group.className = "clock-group";
    group.setAttribute("aria-hidden", "true");

    for (let i = 0; i < length; i += 1) {
      const digit = document.createElement("span");
      digit.className = "clock-digit";
      digit.textContent = "0";
      digits.push(digit);
      group.append(digit);
    }

    clock.append(group);
  });

  const explanation = document.createElement("p");
  explanation.className = "clock-label";
  explanation.textContent = "Day / Local time";

  panel.append(clock, explanation);

  let timer = 0;

  function update() {
    clearTimeout(timer);

    const now = new Date();

    /*
      UTC arithmetic on local calendar components avoids
      daylight-saving changes affecting the day-of-year count.
    */
    const day = Math.floor(
      (
        Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
        Date.UTC(now.getFullYear(), 0, 1)
      ) / 86400000
    ) + 1;

    const parts = [
      String(day).padStart(3, "0"),
      String(now.getHours()).padStart(2, "0"),
      String(now.getMinutes()).padStart(2, "0"),
      String(now.getSeconds()).padStart(2, "0"),
    ];

    const value = parts.join("");

    digits.forEach((digit, index) => {
      if (digit.textContent !== value[index]) {
        digit.textContent = value[index];
      }
    });

    /*
      No aria-live: announcing every second would be disruptive.
      The complete current value remains available to screen readers.
    */
    clock.setAttribute(
      "aria-label",
      `Day ${day} of the year. Local time ${parts[1]}:${parts[2]}:${parts[3]}.`
    );

    if (!document.hidden) {
      timer = window.setTimeout(update, 1000 - Date.now() % 1000 + 10);
    }
  }

  document.addEventListener("visibilitychange", update);

  window.addEventListener("pagehide", () => {
    clearTimeout(timer);
  });

  window.addEventListener("pageshow", update);

  update();
}

function initializeParallax() {
  const root = document.documentElement;

  let frame = 0;
  let enabled = false;

  let pointerX = 0;
  let pointerY = 0;
  let currentX = 0;
  let currentY = 0;
  let currentScroll = 0;

  function reset() {
    root.style.setProperty("--parallax-art-x", "0px");
    root.style.setProperty("--parallax-art-y", "0px");
    root.style.setProperty("--parallax-margin-x", "0px");
    root.style.setProperty("--parallax-margin-y", "0px");
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  function schedule() {
    if (!enabled || document.hidden || frame) return;
    frame = requestAnimationFrame(render);
  }

  function render() {
    frame = 0;

    if (!enabled || document.hidden) return;

    /*
      Bound scroll displacement so the artwork does not drift
      out of its field on long pages.
    */
    const targetScroll = Math.min(22, window.scrollY * 0.018);

    currentX += (pointerX - currentX) * 0.12;
    currentY += (pointerY - currentY) * 0.12;
    currentScroll += (targetScroll - currentScroll) * 0.12;

    root.style.setProperty(
      "--parallax-art-x",
      `${currentX * 9}px`
    );

    root.style.setProperty(
      "--parallax-art-y",
      `${currentY * 6 - currentScroll}px`
    );

    root.style.setProperty(
      "--parallax-margin-x",
      `${currentX * 3}px`
    );

    root.style.setProperty(
      "--parallax-margin-y",
      `${currentY * 3 - currentScroll * 0.35}px`
    );

    const moving =
      Math.abs(pointerX - currentX) > 0.001 ||
      Math.abs(pointerY - currentY) > 0.001 ||
      Math.abs(targetScroll - currentScroll) > 0.01;

    if (moving) schedule();
  }

  function updateEnabled() {
    enabled =
      !hasTouch &&
      finePointer.matches &&
      !reducedMotion.matches;

    root.classList.toggle("parallax-enabled", enabled);

    if (enabled) {
      schedule();
    } else {
      stop();
      reset();
    }
  }

  window.addEventListener("pointermove", (event) => {
    if (!enabled || event.pointerType === "touch") return;

    pointerX = event.clientX / Math.max(1, innerWidth) * 2 - 1;
    pointerY = event.clientY / Math.max(1, innerHeight) * 2 - 1;
    schedule();
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => {
    pointerX = 0;
    pointerY = 0;
    schedule();
  });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else schedule();
  });

  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", updateEnabled);

  reducedMotion.addEventListener("change", updateEnabled);
  finePointer.addEventListener("change", updateEnabled);

  updateEnabled();
}

function initialize() {
  initializeClock();
  initializeParallax();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialize, { once: true });
} else {
  initialize();
}

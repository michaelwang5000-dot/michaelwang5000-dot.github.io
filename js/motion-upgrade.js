/* ==========================================================
   ALIGNED ARTWORK, LIVE CLOCK, AND PARALLAX
   ========================================================== */

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
const hasTouch = navigator.maxTouchPoints > 0;

function initializeArtworkGroup() {
  const memory = document.getElementById("memory-field");
  const art = document.getElementById("art-field");
  const disk = memory?.querySelector(".disk-stage");
  const wave = document.getElementById("signal-field");

  if (!memory || !art || !disk || !wave) return;

  let group = memory.querySelector(".artwork-group");

  if (!group) {
    group = document.createElement("div");
    group.className = "artwork-group";

    const viewport = document.createElement("div");
    viewport.className = "artwork-viewport";

    viewport.append(art, wave, disk);
    group.append(viewport);

    const topRule = memory.querySelector(".leader-one");
    const channel = memory.querySelector(".memory-readout-top");
    const corner = document.getElementById("calibration-mark");

    if (topRule) group.append(topRule);
    if (channel) group.append(channel);
    if (corner) group.append(corner);

    memory.append(group);
  }

  function sizeDisk() {
    const bounds = group.getBoundingClientRect();

    /*
      A rotating square's diagonal is size × sqrt(2).
      0.64 leaves clearance inside the panel on every angle.
    */
    const size = Math.max(
      40,
      Math.min(310, bounds.width * 0.4, bounds.height * 0.64)
    );

    group.style.setProperty("--aligned-disk-size", `${size}px`);
  }

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(sizeDisk);
    observer.observe(group);
  } else {
    window.addEventListener("resize", sizeDisk);
  }

  sizeDisk();
}

function initializeClock() {
  const panel = document.querySelector(".year-module");
  if (!panel) return;

  const label = panel.querySelector(".instrument-label");
  if (label) label.textContent = "Portfolio";

  const year = document.getElementById("year-counter");

  if (year) {
    /*
      Remove accidental empty digit cells.
      CSS also prevents the counter stretching to clock width.
    */
    [...year.children].forEach((child) => {
      if (!child.textContent.trim()) child.remove();
    });
  }

  panel.querySelectorAll(".portfolio-clock, .clock-label")
    .forEach((element) => element.remove());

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

    clock.setAttribute(
      "aria-label",
      `Day ${day}. Local time ${parts[1]}:${parts[2]}:${parts[3]}.`
    );

    if (!document.hidden) {
      timer = window.setTimeout(update, 1000 - Date.now() % 1000 + 10);
    }
  }

  document.addEventListener("visibilitychange", update);
  window.addEventListener("pagehide", () => clearTimeout(timer));
  window.addEventListener("pageshow", update);

  update();
}

function initializeParallax() {
  const root = document.documentElement;

  let enabled = false;
  let frame = 0;

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let scrollOffset = 0;

  function reset() {
    [
      "--parallax-art-x",
      "--parallax-art-y",
      "--parallax-margin-x",
      "--parallax-margin-y",
    ].forEach((name) => root.style.setProperty(name, "0px"));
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

    const targetScroll = Math.min(32, window.scrollY * 0.026);

    currentX += (targetX - currentX) * 0.14;
    currentY += (targetY - currentY) * 0.14;
    scrollOffset += (targetScroll - scrollOffset) * 0.14;

    /*
      Artwork group moves noticeably.
      Margin instruments are a deeper layer.
      Text, navigation, and folder controls do not move.
    */
    root.style.setProperty("--parallax-art-x", `${currentX * 13}px`);
    root.style.setProperty(
      "--parallax-art-y",
      `${currentY * 9 - scrollOffset}px`
    );

    root.style.setProperty("--parallax-margin-x", `${currentX * 19}px`);
    root.style.setProperty(
      "--parallax-margin-y",
      `${currentY * 13 - scrollOffset * 0.7}px`
    );

    if (
      Math.abs(targetX - currentX) > 0.001 ||
      Math.abs(targetY - currentY) > 0.001 ||
      Math.abs(targetScroll - scrollOffset) > 0.01
    ) {
      schedule();
    }
  }

  function updateEnabled() {
    enabled =
      !hasTouch &&
      finePointer.matches &&
      !reducedMotion.matches;

    root.classList.toggle("parallax-enabled", enabled);

    if (enabled) schedule();
    else {
      stop();
      reset();
    }
  }

  window.addEventListener("pointermove", (event) => {
    if (!enabled || event.pointerType === "touch") return;

    targetX = event.clientX / Math.max(1, innerWidth) * 2 - 1;
    targetY = event.clientY / Math.max(1, innerHeight) * 2 - 1;
    schedule();
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => {
    targetX = 0;
    targetY = 0;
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
  initializeArtworkGroup();
  initializeClock();
  initializeParallax();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialize, { once: true });
} else {
  initialize();
}

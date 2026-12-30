/* ==========================================================
   VERTICAL RADIO AND AUTOMATIC SPINNING

   Works alongside the existing main.js.

   - Positions the red marker vertically.
   - Sizes the station column automatically.
   - Restarts the disk when a folder closes.
   - Restarts it when returning to the browser tab.
   - Does not restart while a folder is open.
   - Respects reduced motion.
   ========================================================== */

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

let initialized = false;
let resumeFrame = 0;

function initializeVerticalRadio() {
  if (initialized) {
    return;
  }

  const radio = document.getElementById("radio");
  const range = document.getElementById("tuning-range");
  const marker = document.getElementById("tuning-marker");
  const stations = document.getElementById("station-list");
  const dialog = document.getElementById("folder-dialog");
  const spinButton = document.getElementById("spin-toggle");
  const receiver = document.getElementById("receiver");

  if (
    !radio ||
    !range ||
    !marker ||
    !stations ||
    !dialog ||
    !spinButton ||
    !receiver
  ) {
    console.warn(
      "Vertical radio could not initialize: required elements are missing."
    );
    return;
  }

  initialized = true;

  function updateMarker() {
    const track = marker.parentElement;

    if (!track) {
      return;
    }

    const min = Number(range.min) || 0;
    const max = Number(range.max) || 1;
    const value = Number(range.value) || 0;

    const fraction = Math.max(
      0,
      Math.min(1, (value - min) / Math.max(0.001, max - min))
    );

    const availableHeight = Math.max(
      0,
      track.clientHeight - marker.offsetHeight
    );

    radio.style.setProperty(
      "--vertical-marker-y",
      `${fraction * availableHeight}px`
    );
  }

  function updateStationLayout() {
    const count = stations.querySelectorAll(
      ".station-button"
    ).length;

    /*
      Every station keeps at least a 44px target.
      Additional sections increase the tuner height automatically.
    */
    const height = Math.max(320, count * 48);

    radio.style.setProperty(
      "--vertical-station-count",
      String(Math.max(1, count))
    );

    radio.style.setProperty(
      "--vertical-scale-height",
      `${height}px`
    );

    updateMarker();
  }

  function resumeDisk() {
    if (
      reducedMotion.matches ||
      document.hidden ||
      dialog.open ||
      receiver.hidden
    ) {
      return;
    }

    /*
      The existing main.js owns the motion engine.
      Its control says "Spin disk" when stopped, and clicking it
      starts the existing gradual acceleration.
    */
    if (spinButton.textContent.trim() === "Spin disk") {
      spinButton.click();
    }
  }

  function scheduleResume() {
    if (resumeFrame) {
      cancelAnimationFrame(resumeFrame);
    }

    /*
      Wait until the existing close/visibility handlers finish.
      This also avoids interrupting their cleanup.
    */
    resumeFrame = requestAnimationFrame(() => {
      resumeFrame = 0;
      resumeDisk();
    });
  }

  range.addEventListener("input", updateMarker);

  /*
    Station clicks update the native range in main.js.
    This listener runs after that update has bubbled up.
  */
  stations.addEventListener("click", updateMarker);

  /*
    Programmatic changes, such as direct section links,
    update aria-valuetext in main.js.
  */
  const rangeObserver = new MutationObserver(updateMarker);

  rangeObserver.observe(range, {
    attributes: true,
    attributeFilter: ["aria-valuetext", "max"],
  });

  const stationObserver = new MutationObserver(
    updateStationLayout
  );

  stationObserver.observe(stations, {
    childList: true,
  });

  if ("ResizeObserver" in window) {
    const resizeObserver = new ResizeObserver(updateMarker);

    resizeObserver.observe(marker.parentElement);
  } else {
    window.addEventListener("resize", updateMarker);
  }

  dialog.addEventListener("close", scheduleResume);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      scheduleResume();
    }
  });

  window.addEventListener("pageshow", scheduleResume);

  reducedMotion.addEventListener("change", () => {
    if (!reducedMotion.matches) {
      scheduleResume();
    }
  });

  window.addEventListener("pagehide", () => {
    if (resumeFrame) {
      cancelAnimationFrame(resumeFrame);
      resumeFrame = 0;
    }
  });

  updateStationLayout();
  scheduleResume();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeVerticalRadio,
    { once: true }
  );
} else {
  initializeVerticalRadio();
}

/* ==========================================================
   CONFIGURATION

   All image paths are relative to index.html.
   Supply your own background image; no artwork is generated.

   Example:
   enabled: true,
   image: "assets/background.jpg",
   ========================================================== */

const ENHANCEMENTS = {
  background: {
    enabled: false,
    image: "assets/background.jpg",

    // Width is always restricted to the disk workspace.
    height: 260,

    // Image opacity: lower values blend more into the theme.
    imageOpacity: 0.38,

    // Additional theme-color veil: higher values tint more.
    tintOpacity: 0.35,

    // Examples: "center", "center 30%", "left center".
    position: "center",
  },

  radio: {
    minimumStationHeight: 48,
  },

  folder: {
    minimumWidth: 340,
    maximumWidth: 1200,
    screenMargin: 60,
    keyboardStep: 32,
  },
};

/* ==========================================================
   1. LONGER AND MORE DETAILED RADIO
   ========================================================== */

function enhanceRadio() {
  const radio = document.getElementById("radio");
  const stations = document.getElementById("station-list");
  const ticks = document.getElementById("scale-ticks");
  const frequencyRow = document.querySelector(".frequency-row");

  if (!radio || !stations) {
    return;
  }

  function decorateStations() {
    const buttons = [...stations.querySelectorAll(".station-button")];

    radio.style.setProperty(
      "--station-space",
      `${buttons.length * ENHANCEMENTS.radio.minimumStationHeight}px`
    );

    const labels = frequencyRow
      ? [...frequencyRow.children].map((node) => Number(node.textContent))
      : [];

    const minimum = Number.isFinite(labels[0]) ? labels[0] : 88;
    const last = labels[labels.length - 1];
    const maximum = Number.isFinite(last) ? last : 108;

    buttons.forEach((button, index) => {
      if (button.querySelector(".station-name")) {
        return;
      }

      const name = button.textContent.trim();

      const nameNode = document.createElement("span");
      nameNode.className = "station-name";
      nameNode.textContent = name;

      const frequency = minimum +
        (maximum - minimum) * index / Math.max(1, buttons.length - 1);

      const detail = document.createElement("span");
      detail.className = "station-frequency";
      detail.textContent = `${frequency.toFixed(1)} / SECTION`;
      detail.setAttribute("aria-hidden", "true");

      button.replaceChildren(nameNode, detail);
    });
  }

  function decorateTicks() {
    if (!ticks) {
      return;
    }

    [...ticks.children].forEach((tick, index) => {
      if (
        !tick.classList.contains("is-major") &&
        index % 3 === 0
      ) {
        tick.classList.add("is-medium");
      }
    });
  }

  if (!radio.querySelector(".radio-serial")) {
    const serial = document.createElement("div");
    serial.className = "radio-serial";
    serial.setAttribute("aria-hidden", "true");

    const left = document.createElement("span");
    left.textContent = "PORTFOLIO RECEIVER";

    const right = document.createElement("span");
    right.textContent = "BROWSE → TUNE";

    serial.append(left, right);
    radio.append(serial);
  }

  const observer = new MutationObserver(() => {
    decorateStations();
    decorateTicks();
  });

  /*
    Observe direct list changes only.
    Decorating each button does not recursively retrigger this.
  */
  observer.observe(stations, { childList: true });

  if (ticks) {
    observer.observe(ticks, { childList: true });
  }

  decorateStations();
  decorateTicks();
}

/* ==========================================================
   2. OPTIONAL TINTED BACKGROUND BAND
   ========================================================== */

function addBackgroundBand() {
  const config = ENHANCEMENTS.background;
  const bay = document.querySelector(".disk-bay");

  if (!config.enabled || !config.image || !bay) {
    return;
  }

  let url;

  try {
    url = new URL(config.image, document.baseURI);

    if (!["http:", "https:"].includes(url.protocol)) {
      return;
    }
  } catch {
    return;
  }

  const band = document.createElement("div");
  band.className = "background-band";
  band.setAttribute("aria-hidden", "true");
  band.hidden = true;

  band.style.setProperty(
    "--background-band-height",
    `${Math.max(80, Number(config.height) || 260)}px`
  );

  band.style.setProperty(
    "--background-image-opacity",
    String(Math.max(0, Math.min(1, config.imageOpacity)))
  );

  band.style.setProperty(
    "--background-tint-opacity",
    String(Math.max(0, Math.min(1, config.tintOpacity)))
  );

  band.style.setProperty(
    "--background-position",
    config.position || "center"
  );

  const image = document.createElement("img");
  image.className = "background-band-image";
  image.alt = "";
  image.decoding = "async";

  const tint = document.createElement("div");
  tint.className = "background-band-tint";

  image.addEventListener("load", () => {
    band.hidden = false;
  }, { once: true });

  image.addEventListener("error", () => {
    band.remove();
    console.warn("Background band image could not load:", url.href);
  }, { once: true });

  band.append(image, tint);
  bay.prepend(band);

  image.src = url.href;
}

/* ==========================================================
   3. RESIZABLE SIDE FOLDER

   Pointer:
     Drag left to widen; right to narrow.

   Keyboard:
     Left arrow widens.
     Right arrow narrows.
     Home selects minimum width.
     End selects maximum width.

   Width is constrained to the visible viewport.
   ========================================================== */

function addFolderResizing() {
  const dialog = document.getElementById("folder-dialog");
  const frame = document.querySelector(".folder-frame");
  const footer = document.querySelector(".folder-footer");

  if (!dialog || !frame) {
    return;
  }

  const config = ENHANCEMENTS.folder;
  let drag = null;
  let preferredWidth = null;

  const handle = document.createElement("div");
  handle.className = "folder-resizer";
  handle.tabIndex = 0;
  handle.setAttribute("role", "separator");
  handle.setAttribute("aria-orientation", "vertical");
  handle.setAttribute("aria-label", "Resize section folder");

  frame.append(handle);

  if (footer) {
    const note = document.createElement("span");
    note.className = "folder-resize-note";
    note.textContent = "Drag the left edge to resize";
    footer.append(note);
  }

  function limits() {
    const maximum = Math.max(
      180,
      Math.min(
        config.maximumWidth,
        window.innerWidth - config.screenMargin
      )
    );

    return {
      minimum: Math.min(config.minimumWidth, maximum),
      maximum,
    };
  }

  function updateAccessibility(width) {
    const { minimum, maximum } = limits();

    handle.setAttribute("aria-valuemin", String(Math.round(minimum)));
    handle.setAttribute("aria-valuemax", String(Math.round(maximum)));
    handle.setAttribute("aria-valuenow", String(Math.round(width)));
    handle.setAttribute(
      "aria-valuetext",
      `${Math.round(width)} pixels wide`
    );
  }

  function applyWidth(value, remember = true) {
    const { minimum, maximum } = limits();
    const width = Math.max(minimum, Math.min(maximum, value));

    dialog.style.width = `${width}px`;

    if (remember) {
      preferredWidth = width;
    }

    updateAccessibility(width);
  }

  function currentWidth() {
    return dialog.getBoundingClientRect().width ||
      Math.min(850, limits().maximum);
  }

  function endDrag() {
    if (!drag) {
      return;
    }

    const pointerId = drag.pointerId;
    drag = null;

    document.body.classList.remove("folder-resizing");

    try {
      if (handle.hasPointerCapture(pointerId)) {
        handle.releasePointerCapture(pointerId);
      }
    } catch {
      // Capture may already have been released.
    }
  }

  handle.addEventListener("pointerdown", (event) => {
    if (
      !dialog.open ||
      !event.isPrimary ||
      event.button !== 0
    ) {
      return;
    }

    event.preventDefault();
    handle.focus({ preventScroll: true });

    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: currentWidth(),
    };

    document.body.classList.add("folder-resizing");

    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      // Window listeners still handle the drag.
    }
  });

  window.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }

    applyWidth(
      drag.startWidth + drag.startX - event.clientX
    );
  });

  window.addEventListener("pointerup", (event) => {
    if (drag && event.pointerId === drag.pointerId) {
      endDrag();
    }
  });

  window.addEventListener("pointercancel", (event) => {
    if (drag && event.pointerId === drag.pointerId) {
      endDrag();
    }
  });

  handle.addEventListener("lostpointercapture", endDrag);
  window.addEventListener("blur", endDrag);
  dialog.addEventListener("close", endDrag);

  handle.addEventListener("keydown", (event) => {
    const { minimum, maximum } = limits();
    const step = config.keyboardStep * (event.shiftKey ? 3 : 1);

    let width = currentWidth();

    switch (event.key) {
      case "ArrowLeft":
        width += step;
        break;

      case "ArrowRight":
        width -= step;
        break;

      case "Home":
        width = minimum;
        break;

      case "End":
        width = maximum;
        break;

      default:
        return;
    }

    event.preventDefault();
    applyWidth(width);
  });

  const dialogObserver = new MutationObserver(() => {
    if (!dialog.open) {
      return;
    }

    if (preferredWidth !== null) {
      applyWidth(preferredWidth, false);
    } else {
      updateAccessibility(currentWidth());
    }
  });

  dialogObserver.observe(dialog, {
    attributes: true,
    attributeFilter: ["open"],
  });

  window.addEventListener("resize", () => {
    if (preferredWidth !== null) {
      applyWidth(preferredWidth, false);
    } else if (dialog.open) {
      updateAccessibility(currentWidth());
    }
  });

  updateAccessibility(Math.min(850, limits().maximum));
}

/* ==========================================================
   4. REMOVE BACK TO TOP
   ========================================================== */

function removeBackToTop() {
  document.querySelectorAll(
    '.site-footer a[href="#home"]'
  ).forEach((link) => link.remove());
}

/* ==========================================================
   5. INITIALIZE
   ========================================================== */

function initializeEnhancements() {
  enhanceRadio();
  addBackgroundBand();
  addFolderResizing();
  removeBackToTop();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeEnhancements,
    { once: true }
  );
} else {
  initializeEnhancements();
}

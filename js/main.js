import { SITE, assets } from "./data.js";
import { GUI } from "./gui-config.js";
import { instrumentSequence } from "./instrument-sequence.js";
import { installSectionBoxes } from "./section-boxes.js";
/* ==========================================================
   1. HELPERS
   ========================================================== */

const get = (id) => document.getElementById(id);
const list = (value) => Array.isArray(value) ? value : [];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const modulo = (value, divisor) => ((value % divisor) + divisor) % divisor;

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

function createElement(tag, className = "", text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = String(text ?? "");
  return node;
}

function setText(id, value) {
  const node = get(id);
  if (node) node.textContent = String(value ?? "");
}

function token(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function numberToken(name, fallback = 0) {
  const number = parseFloat(token(name));
  return Number.isFinite(number) ? number : fallback;
}

function duration(name) {
  const value = token(name);
  const number = parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.endsWith("ms") ? number : number * 1000;
}

function safeUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    const url = new URL(value, document.baseURI);

    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function createLink(link, className = "") {
  const url = safeUrl(link?.url);
  if (!url) return null;

  const anchor = createElement("a", className, link.label);
  anchor.href = url;

  if (link.newTab && /^https?:/.test(url)) {
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
  }

  return anchor;
}

function createTags(values) {
  const tags = createElement("ul", "tags");
  list(values).forEach((value) => {
    tags.append(createElement("li", "", value));
  });
  return tags;
}

function announce(text) {
  setText("navigation-status", text);
}

/* ==========================================================
   2. SECTION REGISTRY
   Existing custom sections retain their render() function.
   ========================================================== */

const registry = new Map();

export function registerSection(type, renderer) {
  if (typeof type !== "string" || typeof renderer !== "function") {
    throw new TypeError("Provide a section type and renderer function.");
  }

  registry.set(type, renderer);
}

registerSection("prose", (section) => {
  const card = createElement("div", "card prose");
  list(section.paragraphs).forEach((text) => {
    card.append(createElement("p", "", text));
  });
  return card;
});

registerSection("entries", (section) => {
  const stack = createElement("div", "stack");

  list(section.entries).forEach((entry) => {
    const card = createElement("article", "card");
    card.append(createElement("h3", "", entry.title));

    const details = [entry.organization, entry.dates]
      .filter(Boolean)
      .join(" · ");

    if (details) card.append(createElement("p", "meta", details));

    if (entry.description) {
      card.append(createElement("p", "", entry.description));
    }

    if (list(entry.points).length) {
      const points = createElement("ul", "experience-points");

      entry.points.forEach((point) => {
        points.append(createElement("li", "", point));
      });

      card.append(points);
    }

    stack.append(card);
  });

  return stack;
});

registerSection("projects", (section) => {
  const grid = createElement("div", "grid");

  list(section.projects).forEach((project) => {
    const card = createElement("article", "card project-card");

    card.append(
      createElement("h3", "", project.title),
      createElement("p", "", project.description)
    );

    if (list(project.tags).length) {
      card.append(createTags(project.tags));
    }

    const links = createElement("div", "project-links");

    list(project.links).forEach((link) => {
      const anchor = createLink(link);

      if (anchor) {
        anchor.setAttribute(
          "aria-label",
          `${link.label}: ${project.title}`
        );
        links.append(anchor);
      }
    });

    if (links.childElementCount) card.append(links);
    grid.append(card);
  });

  return grid;
});

registerSection("keyvalue", (section) => {
  const definitionList = createElement("dl", "keyvalue-list");

  list(section.items).forEach((item) => {
    const row = createElement("div", "keyvalue-row");
    const term = createElement("dt", "", item.key);
    const definition = createElement("dd");

    if (Array.isArray(item.values)) {
      definition.append(createTags(item.values));
    } else {
      definition.textContent = String(item.value ?? "");
    }

    row.append(term, definition);
    definitionList.append(row);
  });

  return definitionList;
});

registerSection("links", (section) => {
  const card = createElement("div", "card");

  if (section.message) {
    card.append(createElement("p", "contact-message", section.message));
  }

  const links = createElement("div", "button-row");

  list(section.links).forEach((link) => {
    const anchor = createLink(
      link,
      link.primary ? "button button-primary" : "button"
    );

    if (anchor) links.append(anchor);
  });

  card.append(links);
  return card;
});

registerSection("custom", (section) => {
  const wrapper = createElement("div", "custom-content");

  if (typeof section.render !== "function") {
    throw new Error(`"${section.title}" has no custom render function.`);
  }

  /*
    Calling as section.render() preserves this.artworks
    in the existing Illustrating gallery.
  */
  const result = section.render({
    createElement,
    createLink,
    createTags,
  });

  if (!(result instanceof Node)) {
    throw new TypeError("Custom renderers must return a DOM Node.");
  }

  wrapper.append(result);
  return wrapper;
});

/* Add additional registerSection() calls above initialize(). */
/* Personal combines clickable boxes with the illustration gallery. */
registerSection("personal", (section) => {
  const wrapper = createElement("div", "personal-section");

  const boxesRenderer = registry.get("boxes");

  if (typeof boxesRenderer !== "function") {
    throw new Error("The boxes renderer has not been installed.");
  }

  wrapper.append(
    boxesRenderer({
      ...section,
      type: "boxes",
    })
  );

  if (typeof section.render === "function") {
    const gallery = section.render({
      createElement,
      createLink,
      createTags,
    });

    if (!(gallery instanceof Node)) {
      throw new TypeError(
        "The Personal gallery must return a DOM Node."
      );
    }

    wrapper.append(gallery);
  }

  return wrapper;
});

/* ==========================================================
   3. ELEMENTS AND SINGLE CONTROLLER STATE
   ========================================================== */

const UI = {
  receiver: get("receiver"),
  radio: get("radio"),
  range: get("tuning-range"),
  marker: get("tuning-marker"),
  stations: get("station-list"),
  bracket: get("station-bracket"),
  select: get("open-station"),
  rotor: get("disk-rotor"),
  surface: get("disk-surface"),
  diskImage: get("disk-image"),
  logo: get("brand-logo"),
  art: get("art-field"),
  artImage: get("background-image"),
  signal: get("signal-field"),
  layers: get("signal-layers"),
  dialog: get("folder-dialog"),
  frame: get("folder-frame"),
  sheet: get("folder-sheet"),
  title: get("folder-title"),
  body: get("folder-body"),
  close: get("folder-close"),
  closeBottom: get("folder-close-bottom"),
  resizer: get("folder-resizer"),
  error: get("error-dialog"),
};

let sections = [];
let stationButtons = [];
let signalLayers = [];
let resizeDrag = null;
let preferredFolderWidth = null;
let lastYear = null;
let retryAction = null;

const state = {
  phase: "idle",
  version: 0,
  target: null,
  position: 0,
  preview: 0,
  angle: 0,
  velocity: 0,
  intensity: 0,
  frame: 0,
  animations: new Set(),
  returnFocus: null,
  lastCalibration: 0,
};

function normalizeIndex(value) {
  return clamp(Math.round(Number(value) || 0), 0, sections.length - 1);
}

function cancelAll(nextPhase = "idle") {
  state.version += 1;

  if (state.frame) cancelAnimationFrame(state.frame);
  state.frame = 0;

  state.animations.forEach((animation) => animation.cancel());
  state.animations.clear();

  state.phase = nextPhase;
   UI.frame?.classList.remove("sequence-opening", "sequence-closing");
  return state.version;
}

function animate(node, frames, options = {}) {
  if (!node || typeof node.animate !== "function") return null;

  const sequence = instrumentSequence(
    frames,
    options.duration || 260
  );

  const animation = node.animate(sequence.frames, {
    ...options,
    duration: sequence.duration,
    easing: "linear",
    fill: "both",
  });

  state.animations.add(animation);

  animation.finished.then(() => {
    state.animations.delete(animation);
    animation.cancel();
  }).catch(() => {
    state.animations.delete(animation);
  });

  return animation;
}


function applyAccent() {
  document.documentElement.style.setProperty("--accent", "#E9A93B");
  document.documentElement.style.setProperty("--red", "#E05245");
}

/* ==========================================================
   4. VALIDATION AND PROFILE
   ========================================================== */

function validate() {
  const required = [
    "receiver", "radio", "range", "marker", "stations", "bracket",
    "select", "rotor", "surface", "signal", "layers", "dialog",
    "frame", "sheet", "title", "body", "close", "closeBottom",
    "resizer", "error",
  ];

  required.forEach((key) => {
    if (!UI[key]) throw new Error(`Missing interface element: ${key}.`);
  });

  if (typeof UI.dialog.showModal !== "function") {
    throw new Error("This interface requires a current browser with dialog support.");
  }

  sections = list(SITE.sections).filter((section) => section.enabled === true);

  if (sections.length < 3 || sections.length > 12) {
    throw new Error("Enable between 3 and 12 portfolio sections.");
  }

  const ids = new Set();

  sections.forEach((section) => {
    if (
      !/^[a-z][a-z0-9-]*$/.test(section.id || "") ||
      ["home", "main", "receiver"].includes(section.id) ||
      ids.has(section.id)
    ) {
      throw new Error(`Invalid or duplicate section id: ${section.id}.`);
    }

    if (!section.nav || !section.title || !registry.has(section.type)) {
      throw new Error(`Check the labels and renderer for "${section.id}".`);
    }

    ids.add(section.id);
  });
}

function updateYear() {
  const year = new Date().getFullYear();
  if (year === lastYear) return;
  lastYear = year;

  const counter = get("year-counter");

  if (counter) {
    counter.setAttribute("aria-label", `Current year: ${year}`);
    counter.replaceChildren(
      ...String(year).split("").map((digit) => {
        const cell = createElement("span", "year-digit", digit);
        cell.setAttribute("aria-hidden", "true");
        return cell;
      })
    );
  }

  setText("copyright", `© ${year} ${SITE.name}`);
}

function populateProfile() {
  setText("brand-name", SITE.name);
  setText("hero-name", SITE.name);
  setText("hero-eyebrow", SITE.hero?.eyebrow);
  setText("hero-role", SITE.hero?.role);
  setText("hero-summary", SITE.hero?.summary);

  document.title = SITE.meta?.title || `${SITE.name} | Portfolio`;

  const description = document.querySelector('meta[name="description"]');
  if (description && SITE.meta?.description) {
    description.content = SITE.meta.description;
  }

  const explore = get("explore-link");
  if (explore) {
    const target = sections.find(
      (section) => section.id === SITE.hero?.exploreSection
    );
    explore.href = `#${target?.id || sections[0].id}`;
  }

  const resume = get("resume-link");
  const url = safeUrl(SITE.hero?.resumeUrl);

  if (resume) {
    resume.hidden = !url;
    if (url) resume.href = url;
  }

  updateYear();
}

/* ==========================================================
   5. ASSETS AND REAL ERROR RECOVERY
   ========================================================== */

function loadAsset(image, path, onSuccess, label) {
  if (!image || !path) return;

  const url = safeUrl(path);

  if (!url || !/^https?:/.test(url)) {
    showError(
      new Error(`Invalid image path for ${label}.`),
      () => loadAsset(image, path, onSuccess, label)
    );
    return;
  }

  const preload = new Image();

  preload.onload = () => {
    image.src = url;
    image.hidden = false;
    onSuccess?.();
  };

  preload.onerror = () => {
    showError(
      new Error(`Could not load ${label}: ${path}`),
      () => loadAsset(image, path, onSuccess, label)
    );
  };

  preload.src = url;
}

function loadAssets() {
  loadAsset(
    UI.diskImage,
    assets.diskDark || assets.diskLight,
    () => UI.surface.classList.add("has-image"),
    "the floppy disk image"
  );

  loadAsset(UI.logo, assets.logo, null, "the seal logo");

  const background = GUI.background || {};

  if (background.enabled && background.image && UI.art && UI.artImage) {
    UI.art.style.setProperty(
      "--art-opacity",
      String(clamp(Number(background.imageOpacity) || 0, 0, 1))
    );

    UI.art.style.setProperty(
      "--art-tint",
      String(clamp(Number(background.tintOpacity) || 0, 0, 1))
    );

    UI.art.style.setProperty(
      "--art-position",
      background.position || "center"
    );

    UI.artImage.style.objectFit = background.fit === "contain"
      ? "contain"
      : "cover";

    loadAsset(
      UI.artImage,
      background.image,
      () => { UI.art.hidden = false; },
      "the background artwork"
    );
  }
}

function showError(error, retry = null) {
  console.error(error);
  cancelAll("error");
  endResize();

  state.velocity = 0;
  state.intensity = 0;
  paintMotion(performance.now());

  retryAction = retry;
  setText("error-message", error.message || String(error));

  const retryButton = get("error-retry");
  if (retryButton) retryButton.disabled = typeof retry !== "function";

  if (UI.error && !UI.error.open) UI.error.showModal();
}

function dismissError() {
  if (UI.error?.open) UI.error.close();

  if (UI.dialog?.open) {
    state.phase = "open";
  } else if (sections.length) {
    startIdle();
  }
}

function setupErrors() {
  get("error-retry")?.addEventListener("click", () => {
    const action = retryAction;
    dismissError();
    action?.();
  });

  get("error-return")?.addEventListener("click", dismissError);

  UI.error.addEventListener("cancel", (event) => {
    event.preventDefault();
    dismissError();
  });

  /*
    Catch actual gallery image failures.
    Initial GUI assets use their own preload error handler.
  */
  UI.body.addEventListener("error", (event) => {
    const image = event.target;

    if (!(image instanceof HTMLImageElement)) return;

    const source = image.currentSrc || image.src;

    showError(
      new Error(`An illustration could not load: ${source}`),
      () => {
        if (state.target !== null) {
          commitSection(state.target, {
            force: true,
            instant: true,
            syncHash: false,
          });
        }
      }
    );
  }, true);
}

/* ==========================================================
   6. SIGNAL MODULE AND IDLE ROTATION
   ========================================================== */

function buildSignal() {
  const layers = clamp(
    Math.round(numberToken("--signal-layer-count", 3)), 1, 4
  );
  const samples = clamp(
    Math.round(numberToken("--signal-sample-count", 65)), 24, 100
  );

  signalLayers = [];
  UI.layers.replaceChildren();

  for (let layerIndex = 0; layerIndex < layers; layerIndex += 1) {
    const layer = createElement("div", "signal-layer");
    const bars = [];

    for (let i = 0; i < samples; i += 1) {
      const bar = createElement("span", "signal-bar");
      bars.push(bar);
      layer.append(bar);
    }

    signalLayers.push(bars);
    UI.layers.append(layer);
  }
}

function paintMotion(time) {
  UI.rotor.style.transform = `rotate(${state.angle}deg)`;
  const maximumSpeed =
  Math.max(0, numberToken("--idle-spin-speed", 1800)) / 1000;
   
   const atMaximum =
     !reducedMotion.matches &&
     state.phase === "idle" &&
     maximumSpeed > 0 &&
     Math.abs(state.velocity - maximumSpeed) < 0.001;
   
   UI.rotor.style.opacity = atMaximum ? "0.5" : "1";
  UI.signal.style.opacity = String(state.intensity * 0.5);

  if (state.intensity < 0.001) return;

  const t = time / 1000;

  signalLayers.forEach((bars, layer) => {
    bars.forEach((bar, i) => {
      const x = i / Math.max(1, bars.length - 1);
      const phase = layer * 1.9;

      const carrier =
        Math.sin(x * 117 + t * 7.3 + phase) * 0.4 +
        Math.sin(x * 243 - t * 11.1) * 0.3 +
        Math.sin(x * 61 + t * 4.7 + phase) * 0.2;

      const envelope =
        0.2 + 0.8 * Math.abs(Math.sin(x * 13.7 - t * 1.3 + phase));

      const height = clamp(Math.abs(carrier) * envelope, 0.02, 1);
      const strength = state.intensity / (1 + layer * 0.6);

      bar.style.transform = `scaleY(${height * strength})`;
      bar.style.opacity = String(strength * 0.65);
    });
  });
}

function startIdle() {
  if (UI.dialog.open || UI.error.open || document.hidden) return;

  const version = cancelAll("idle");
  state.target = null;

  if (reducedMotion.matches) {
    state.velocity = 0;
    state.intensity = 0;
    paintMotion(performance.now());
    setText("receiver-status", "Standby");
    return;
  }

  const started = performance.now();
  let previous = started;

  const initialVelocity = state.velocity;
  const maximum = numberToken("--idle-spin-speed", 1800) / 1000;
  const ramp = Math.max(1, duration("--duration-startup"));

  setText("receiver-status", "Standby / Spinning");

  function frame(now) {
    if (version !== state.version) return;

    const dt = Math.min(50, Math.max(0, now - previous));
    previous = now;

    const t = clamp((now - started) / ramp, 0, 1);
    const easing = t * t * (3 - 2 * t);

    state.velocity = initialVelocity + (maximum - initialVelocity) * easing;
    state.angle += state.velocity * dt;
    state.intensity = clamp(state.velocity / Math.max(0.001, maximum), 0, 1);

    paintMotion(now);

    if (
      GUI.calibration?.enabled &&
      now - state.lastCalibration > (GUI.calibration.interval || 6500)
    ) {
      state.lastCalibration = now;

      animate(
        get("calibration-mark"),
        [
          { transform: "translateX(0)" },
          { transform: "translateX(3px)", offset: 0.3 },
          { transform: "translateX(0)" },
        ],
        { duration: 120 }
      );
    }

    state.frame = requestAnimationFrame(frame);
  }

  state.frame = requestAnimationFrame(frame);
}

/* ==========================================================
   7. TUNER, ANCHORED BRACKET, AND LEADER LINES
   ========================================================== */

function buildRadio() {
  const minimum = Number(SITE.receiver?.frequencyMin) || 88;
  const maximum = Number(SITE.receiver?.frequencyMax) || 108;

  get("frequency-row").replaceChildren(
    ...Array.from({ length: 6 }, (_, i) =>
      createElement("span", "", Math.round(minimum + (maximum - minimum) * i / 5))
    )
  );

  const tickCount = Math.max(60, sections.length * 12);

  get("scale-ticks").replaceChildren(
    ...Array.from({ length: tickCount + 1 }, (_, i) =>
      createElement(
        "span",
        i % 12 === 0
          ? "scale-tick is-major"
          : i % 3 === 0
            ? "scale-tick is-medium"
            : "scale-tick"
      )
    )
  );

  UI.range.max = String(sections.length - 1);

  stationButtons = sections.map((section, index) => {
    const button = createElement("button", "station-button");
    button.type = "button";

    const frequency =
      minimum + (maximum - minimum) * index / (sections.length - 1);

    button.append(
      createElement("span", "station-name", section.nav),
      createElement("span", "station-frequency", `${frequency.toFixed(1)} / SECTION`)
    );

    button.addEventListener("click", () => {
      commitSection(index, { opener: button });
    });

    return button;
  });

  UI.stations.replaceChildren(...stationButtons);
  setText("station-count", `${sections.length} SECTIONS`);
}

function placeMarker() {
  const track = UI.marker.parentElement;
  const travel = Math.max(0, track.clientHeight - UI.marker.offsetHeight);
  const y = travel * state.position / (sections.length - 1);
  UI.marker.style.transform = `translateY(${y}px)`;
}

function placeBracket() {
  const button = stationButtons[state.preview];
  if (!button) return;

  UI.bracket.style.height = `${button.offsetHeight}px`;
  UI.bracket.style.transform = `translateY(${button.offsetTop}px)`;
}

function animateInstrumentFrame() {
  /*
    Cancel only the previous instrument-frame animations.
    Do not interrupt the floppy or folder transition.
  */
  if (!animateInstrumentFrame.running) {
    animateInstrumentFrame.running = new Set();
  }

  const running = animateInstrumentFrame.running;

  running.forEach((animation) => animation.cancel());
  running.clear();

  const first = document.querySelector(".leader-one");
  const second = document.querySelector(".leader-two");

  if (first) {
    first.style.width = `${34 + (state.preview % 3) * 8}%`;
  }

  if (second) {
    second.style.left = `${8 + (state.preview % 4) * 4}%`;
  }

  if (reducedMotion.matches) {
    return;
  }

  function smoothAnimation(element, frames, time, delay = 0) {
    if (!element || typeof element.animate !== "function") {
      return;
    }

    /*
      Deliberately bypass instrumentSequence:
      these lines should have no terminal jitter or flicker.
    */
    const animation = element.animate(frames, {
      duration: time,
      delay,
      easing: "cubic-bezier(.16,1,.3,1)",
      fill: "both",
    });

    running.add(animation);

    // Preserve cancellation through the main controller.
    state.animations.add(animation);

    function cleanup() {
      running.delete(animation);
      state.animations.delete(animation);
      animation.cancel();
    }

    animation.finished.then(cleanup).catch(() => {
      running.delete(animation);
      state.animations.delete(animation);
    });
  }

  UI.bracket.querySelectorAll(".bracket-edge").forEach(
    (edge, index) => {
      const vertical =
        edge.classList.contains("bracket-left") ||
        edge.classList.contains("bracket-right");

      smoothAnimation(
        edge,
        [
          {
            transform: vertical ? "scaleY(0)" : "scaleX(0)",
          },
          {
            transform: vertical ? "scaleY(1)" : "scaleX(1)",
          },
        ],
        300,
        index * 20
      );
    }
  );

  document.querySelectorAll(".leader span").forEach(
    (line, index) => {
      smoothAnimation(
        line,
        [
          { transform: "scaleX(0)" },
          { transform: "scaleX(1)" },
        ],
        480,
        index * 45
      );
    }
  );
}

function preview(position, snap = false) {
  const previousIndex = state.preview;

  state.position = clamp(
    Number(position) || 0,
    0,
    sections.length - 1
  );

  state.preview = normalizeIndex(state.position);

  if (snap) {
    state.position = state.preview;
  }

  UI.range.value = String(state.position);

  UI.range.setAttribute(
    "aria-valuetext",
    `${sections[state.preview].nav}. Select opens this section.`
  );

  setText("station-readout", sections[state.preview].nav);

  setText(
    "channel-readout",
    String(state.preview + 1).padStart(2, "0")
  );

  stationButtons.forEach((button, index) => {
    if (index === state.preview) {
      button.setAttribute("aria-current", "location");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  applyAccent();
  placeMarker();
  placeBracket();

  /*
    Crossing into another section triggers the instrument response.
    Moving within the same section does not replay it.
  */
  if (previousIndex !== state.preview) {
    animateInstrumentFrame();
  }

  window.dispatchEvent(new CustomEvent("portfolio:highlight", {
    detail: {
      index: state.preview,
      changed: previousIndex !== state.preview,
      section: sections[state.preview],
    },
  }));
}
function setupRadio() {
  UI.range.addEventListener("input", () => {
    if (state.phase === "braking") startIdle();
    preview(UI.range.value);
  });

   UI.range.addEventListener("change", () => {
     preview(UI.range.value, true);
   });

  UI.range.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      preview(UI.range.value, true);
      commitSection(state.preview, { opener: UI.range });
    }
  });

  UI.select.addEventListener("click", () => {
    preview(UI.range.value, true);
    commitSection(state.preview, { opener: UI.select });
  });

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => {
      placeMarker();
      placeBracket();
    });
    observer.observe(UI.stations);
    observer.observe(UI.marker.parentElement);
  } else {
    window.addEventListener("resize", () => {
      placeMarker();
      placeBracket();
    });
  }
}

/* ==========================================================
   8. RENDERING THE REUSABLE SECTION FRAME
   ========================================================== */

function renderFolder(index) {
  const section = sections[index];
  const content = registry.get(section.type)(section);

  if (!(content instanceof Node)) {
    throw new TypeError(`"${section.title}" did not return a DOM Node.`);
  }

  setText("folder-title", section.title);
  setText("folder-tab-label", section.nav);
  setText("folder-eyebrow", section.eyebrow);
  setText("folder-description", section.description);
  setText(
    "folder-reference",
    `${String(index + 1).padStart(2, "0")} / ${String(sections.length).padStart(2, "0")}`
  );

  const eyebrow = get("folder-eyebrow");
  const description = get("folder-description");
  if (eyebrow) eyebrow.hidden = !section.eyebrow;
  if (description) description.hidden = !section.description;

  UI.body.replaceChildren(content);
  UI.sheet.scrollTop = 0;
  UI.dialog.dataset.section = section.id;

  window.dispatchEvent(new CustomEvent("portfolio:rendered", {
    detail: { section },
  }));
}

function revealFolder(index, version, opener) {
  if (version !== state.version) return;

  try {
    renderFolder(index);
  } catch (error) {
    showError(
      error,
      () => commitSection(index, { force: true, instant: true })
    );
    return;
  }

  const wasOpen = UI.dialog.open;

  if (!wasOpen) {
    state.returnFocus = opener instanceof HTMLElement
      ? opener
      : document.activeElement;
    UI.dialog.showModal();
  }

  document.body.classList.add("folder-open");
  state.phase = "opening";
   UI.frame.classList.remove("sequence-closing", "sequence-opening");
void UI.frame.offsetWidth;
UI.frame.classList.add("sequence-opening");
  UI.title.focus({ preventScroll: true });

  const time = duration("--duration-folder-in");

  /*
    Translation is a hard-edged side reveal: no opacity fade.
    Existing open folders reuse the same sheet.
  */
  const animation = animate(
    UI.frame,
    reducedMotion.matches
      ? [{ transform: "none" }, { transform: "none" }]
      : [
          { transform: wasOpen ? "translateX(24px)" : "translateX(110%)" },
          { transform: "translateX(0)" },
        ],
    { duration: time }
  );



  const finish = () => {
    if (version !== state.version) return;
    state.phase = "open";
    setText("receiver-status", `Open / ${sections[index].nav}`);
    announce(`${sections[index].title} opened.`);
  };

  if (animation) animation.finished.then(finish).catch(() => {});
  else finish();
}

/* ==========================================================
   9. LATEST-CHOICE-WINS TRANSITION

   Nominal timeline:
   - 280 ms landing.
   - 220 ms folder reveal.
   No timers and no extra settling stage.
   ========================================================== */

function commitSection(index, options = {}) {
  const {
    opener = UI.select,
    syncHash = true,
    instant = false,
    force = false,
  } = options;

  index = normalizeIndex(index);

  if (
    !force &&
    state.target === index &&
    ["braking", "opening", "open"].includes(state.phase)
  ) {
    return;
  }

  const version = cancelAll("braking");
  state.target = index;

  preview(index, true);

  if (syncHash) writeHash(sections[index].id);

  setText("receiver-status", `Reading / ${sections[index].nav}`);

  const startAngle = state.angle;
  const startSpeed = state.velocity;
  const canonical = -index * 360 / sections.length;

  if (instant || reducedMotion.matches) {
    state.angle += modulo(canonical - state.angle + 180, 360) - 180;
    state.velocity = 0;
    state.intensity = 0;

    paintMotion(performance.now());
    revealFolder(index, version, opener);
    return;
  }

  const landingTime = 1080;
  const totalTime = 1200;

  let target;
  let tangent;

  if (Math.abs(startSpeed) > 0.03) {
    const direction = Math.sign(startSpeed);

    let distance = direction > 0
      ? modulo(canonical - startAngle, 360)
      : modulo(startAngle - canonical, 360);

    /*
      Enough travel to preserve current velocity without reversing.
      Full rotations affect distance, not duration.
    */
    const minimumDistance =
      Math.abs(startSpeed) * landingTime / 2;

    if (distance < minimumDistance) {
      distance += Math.ceil(
        (minimumDistance - distance) / 360
      ) * 360;
    }

    distance = Math.max(distance, 1);
    target = startAngle + direction * distance;
    tangent = startSpeed * landingTime;
  } else {
    target =
      startAngle +
      modulo(canonical - startAngle + 180, 360) - 180;

    tangent = 0;
  }

  const travel = target - startAngle;
  const started = performance.now();
  const initialIntensity = state.intensity;

  function frame(now) {
    if (version !== state.version) return;

    const elapsed = now - started;
    const t = clamp(elapsed / landingTime, 0, 1);

    const t2 = t * t;
    const t3 = t2 * t;

    if (elapsed < landingTime) {
      state.angle =
        startAngle +
        travel * (-2 * t3 + 3 * t2) +
        tangent * (t3 - 2 * t2 + t);

      state.velocity =
        (
          travel * (-6 * t2 + 6 * t) +
          tangent * (3 * t2 - 4 * t + 1)
        ) / landingTime;

      state.intensity =
        initialIntensity * (1 - t2 * (3 - 2 * t));
    } else {
      state.angle = target;
      state.velocity = 0;
      state.intensity = 0;
      setText("receiver-status", `Settling / ${sections[index].nav}`);
    }

    paintMotion(now);

    if (elapsed < totalTime) {
      state.frame = requestAnimationFrame(frame);
    } else {
      state.frame = 0;
      state.angle = target;
      state.velocity = 0;
      state.intensity = 0;

      paintMotion(now);
      revealFolder(index, version, opener);
    }
  }

  state.frame = requestAnimationFrame(frame);
}

/* ==========================================================
   10. CLOSE FOLDER AND AUTOMATIC RESUME
   ========================================================== */

function closeFolder(syncHash = true, immediate = false) {
  endResize();

  const version = cancelAll("closing");
   UI.frame.classList.remove("sequence-opening", "sequence-closing");
void UI.frame.offsetWidth;
UI.frame.classList.add("sequence-closing");
  state.target = null;

  if (!UI.dialog.open) {
    if (syncHash) writeHash("home");
    startIdle();
    return;
  }

  const finish = () => {
    if (version !== state.version) return;

    UI.dialog.close();
    document.body.classList.remove("folder-open");

    if (syncHash) writeHash("home");

    if (
      state.returnFocus instanceof HTMLElement &&
      state.returnFocus.isConnected
    ) {
      state.returnFocus.focus({ preventScroll: true });
    }

    startIdle();
  };

  const animation = immediate
    ? null
    : animate(
        UI.frame,
        reducedMotion.matches
          ? [{ transform: "none" }, { transform: "none" }]
          : [
              { transform: "translateX(0)" },
              { transform: "translateX(110%)" },
            ],
        { duration: duration("--duration-folder-out") }
      );

  if (animation) animation.finished.then(finish).catch(() => {});
  else finish();
}

function setupFolder() {
  UI.close.addEventListener("click", () => closeFolder());
  UI.closeBottom.addEventListener("click", () => closeFolder());

  UI.dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeFolder();
  });

  UI.dialog.addEventListener("click", (event) => {
    if (event.target !== UI.dialog) return;
    const bounds = UI.dialog.getBoundingClientRect();

    if (event.clientX < bounds.left || event.clientX > bounds.right) {
      closeFolder();
    }
  });
}

/* ==========================================================
   11. RESIZABLE FOLDER
   ========================================================== */

function folderLimits() {
  const config = GUI.folder || {};
  const maximum = Math.max(
    180,
    Math.min(
      config.maximumWidth || 1100,
      window.innerWidth - (config.screenMargin || 56)
    )
  );

  return {
    minimum: Math.min(config.minimumWidth || 340, maximum),
    maximum,
  };
}

function setFolderWidth(value) {
  const { minimum, maximum } = folderLimits();
  const width = clamp(value, minimum, maximum);

  preferredFolderWidth = width;
  UI.dialog.style.width = `${width}px`;

  UI.resizer.setAttribute("aria-valuemin", String(Math.round(minimum)));
  UI.resizer.setAttribute("aria-valuemax", String(Math.round(maximum)));
  UI.resizer.setAttribute("aria-valuenow", String(Math.round(width)));
  UI.resizer.setAttribute("aria-valuetext", `${Math.round(width)} pixels wide`);
}

function endResize() {
  if (!resizeDrag) return;

  const pointerId = resizeDrag.id;
  resizeDrag = null;
  document.body.classList.remove("folder-resizing");

  try {
    if (UI.resizer.hasPointerCapture(pointerId)) {
      UI.resizer.releasePointerCapture(pointerId);
    }
  } catch {
    // Capture may already be released.
  }
}

function setupResize() {
  UI.resizer.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !UI.dialog.open) return;

    event.preventDefault();
    UI.resizer.focus({ preventScroll: true });

    resizeDrag = {
      id: event.pointerId,
      x: event.clientX,
      width: UI.dialog.getBoundingClientRect().width,
    };

    document.body.classList.add("folder-resizing");

    try {
      UI.resizer.setPointerCapture(event.pointerId);
    } catch {
      // Window listeners still handle pointer movement.
    }
  });

  window.addEventListener("pointermove", (event) => {
    if (!resizeDrag || event.pointerId !== resizeDrag.id) return;

    setFolderWidth(
      resizeDrag.width + resizeDrag.x - event.clientX
    );
  });

  window.addEventListener("pointerup", endResize);
  window.addEventListener("pointercancel", endResize);
  window.addEventListener("blur", endResize);
  UI.resizer.addEventListener("lostpointercapture", endResize);

  UI.resizer.addEventListener("keydown", (event) => {
    const { minimum, maximum } = folderLimits();
    const step = (GUI.folder?.keyboardStep || 32) *
      (event.shiftKey ? 3 : 1);

    let width = UI.dialog.getBoundingClientRect().width;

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
    setFolderWidth(width);
  });

  window.addEventListener("resize", () => {
    if (preferredFolderWidth !== null) {
      setFolderWidth(preferredFolderWidth);
    }
  });
}

/* ==========================================================
   12. HASH SYNC AND INTERNAL LINKS
   ========================================================== */

function readHash() {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return "";
  }
}

function writeHash(id) {
  const url = new URL(location.href);
  url.hash = id;

  if (url.hash !== location.hash) {
    history.pushState(null, "", url);
  }
}

function setupNavigation() {
  function synchronize() {
    const index = sections.findIndex(
      (section) => section.id === readHash()
    );

    if (index >= 0) {
      commitSection(index, {
        syncHash: false,
        opener: stationButtons[index],
      });
    } else if (UI.dialog.open || state.phase === "braking") {
      closeFolder(false);
    }
  }

  window.addEventListener("hashchange", synchronize);
  window.addEventListener("popstate", synchronize);

  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
      !(event.target instanceof Element)
    ) return;

    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;

    let id;

    try {
      id = decodeURIComponent(anchor.getAttribute("href").slice(1));
    } catch {
      return;
    }

    const index = sections.findIndex((section) => section.id === id);
    if (index < 0) return;

    event.preventDefault();
    commitSection(index, { opener: anchor });
  });
}

/* ==========================================================
   13. MOTION PREFERENCE AND PAGE LIFECYCLE
   ========================================================== */

function setupLifecycle() {
  reducedMotion.addEventListener("change", () => {
    const target = state.target;

    if (
      target !== null &&
      ["braking", "opening"].includes(state.phase)
    ) {
      commitSection(target, {
        force: true,
        instant: true,
        syncHash: false,
      });
    } else if (!UI.dialog.open && !UI.error.open) {
      startIdle();
    } else {
      cancelAll(UI.error.open ? "error" : "open");
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      const target = state.target;

      if (
        target !== null &&
        ["braking", "opening"].includes(state.phase)
      ) {
        commitSection(target, {
          force: true,
          instant: true,
          syncHash: false,
        });
      } else if (state.phase === "closing") {
        closeFolder(false, true);
      } else {
        cancelAll(UI.dialog.open ? "open" : "idle");
        state.velocity = 0;
        state.intensity = 0;
        paintMotion(performance.now());
      }
    } else {
      updateYear();

      if (!UI.dialog.open && !UI.error.open) {
        startIdle();
      }
    }
  });

  window.addEventListener("pagehide", () => {
    cancelAll(UI.dialog.open ? "open" : "idle");
    state.velocity = 0;
    state.intensity = 0;
    endResize();
  });

  window.addEventListener("pageshow", (event) => {
    if (event.persisted && !UI.dialog.open && !UI.error.open) {
      startIdle();
    }
    updateYear();
  });
}

/* ==========================================================
   14. INITIALIZE
   ========================================================== */

function initialize() {
  try {
    validate();
    populateProfile();
    buildSignal();
    buildRadio();

    UI.receiver.hidden = false;
    preview(0, true);

    setupErrors();
    setupRadio();
    setupFolder();
    setupResize();
    setupNavigation();
    setupLifecycle();

    loadAssets();

    const index = sections.findIndex(
      (section) => section.id === readHash()
    );

    if (index >= 0) {
      commitSection(index, {
        instant: true,
        syncHash: false,
        opener: stationButtons[index],
      });
    } else {
      startIdle();
    }
  } catch (error) {
    console.error(error);

    if (UI.receiver) UI.receiver.hidden = false;

    if (UI.error && typeof UI.error.showModal === "function") {
      setText("error-message", error.message);
      get("error-retry")?.setAttribute("disabled", "");
      if (!UI.error.open) UI.error.showModal();
    }
  }
}

installSectionBoxes(registerSection);
initialize();

import { SITE, assets } from "./data.js";

/* ==========================================================
   1. HELPERS AND ELEMENTS
   ========================================================== */

const get = (id) => document.getElementById(id);

const UI = {
  shell: get("site-shell"),
  receiver: get("receiver"),
  rotor: get("disk-rotor"),
  surface: get("disk-surface"),
  image: get("disk-image"),
  logo: get("brand-logo"),
  range: get("tuning-range"),
  marker: get("tuning-marker"),
  stations: get("station-list"),
  readout: get("station-readout"),
  status: get("receiver-status"),
  announcement: get("navigation-status"),
  spin: get("spin-toggle"),
  tune: get("open-station"),
  dialog: get("folder-dialog"),
  frame: document.querySelector(".folder-frame"),
  sheet: get("folder-sheet"),
  title: get("folder-title"),
  eyebrow: get("folder-eyebrow"),
  description: get("folder-description"),
  body: get("folder-body"),
  reference: get("folder-reference"),
  tabLabel: get("folder-tab-label"),
  close: get("folder-close"),
  closeBottom: get("folder-close-bottom"),
  error: get("site-error"),
};

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

const systemTheme = window.matchMedia(
  "(prefers-color-scheme: dark)"
);

function createElement(tag, className = "", text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = String(text ?? "");
  return node;
}

function setText(id, text) {
  const node = get(id);

  if (node) {
    node.textContent = String(text ?? "");
  }
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function safeUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    const url = new URL(value, document.baseURI);

    return ["http:", "https:", "mailto:", "tel:"].includes(
      url.protocol
    ) ? url.href : null;
  } catch {
    return null;
  }
}

function createLink(link, className = "") {
  const url = safeUrl(link?.url);

  if (!url) {
    return null;
  }

  const anchor = createElement("a", className, link.label);
  anchor.href = url;

  if (link.newTab && /^https?:/.test(url)) {
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
  }

  return anchor;
}

function createTags(values) {
  const list = createElement("ul", "tags");

  asArray(values).forEach((value) => {
    list.append(createElement("li", "", value));
  });

  return list;
}

function token(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function duration(name) {
  const value = token(name);
  const number = parseFloat(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return value.endsWith("ms") ? number : number * 1000;
}

function modulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function shortestDelta(from, to) {
  return modulo(to - from + 180, 360) - 180;
}

function announce(message) {
  if (UI.announcement) {
    UI.announcement.textContent = message;
  }
}

function showError(error) {
  console.error(error);

  if (UI.receiver) {
    UI.receiver.hidden = false;
  }

  if (UI.error) {
    UI.error.textContent =
      `The portfolio could not start: ${error.message}`;
    UI.error.hidden = false;
  }
}

/* ==========================================================
   2. SECTION REGISTRY

   A renderer returns a DOM Node.
   SITE content is never inserted with innerHTML.
   ========================================================== */

const registry = new Map();

export function registerSection(type, renderFn) {
  if (typeof type !== "string" || typeof renderFn !== "function") {
    throw new TypeError(
      "registerSection requires a type name and renderer function."
    );
  }

  registry.set(type, renderFn);
}

registerSection("prose", (section) => {
  const card = createElement("div", "card prose");

  asArray(section.paragraphs).forEach((paragraph) => {
    card.append(createElement("p", "", paragraph));
  });

  return card;
});

registerSection("entries", (section) => {
  const stack = createElement("div", "stack");

  asArray(section.entries).forEach((entry) => {
    const card = createElement("article", "card card-lift");
    card.append(createElement("h3", "", entry.title));

    const details = [entry.organization, entry.dates]
      .filter(Boolean)
      .join(" · ");

    if (details) {
      card.append(createElement("p", "meta", details));
    }

    if (entry.description) {
      card.append(createElement("p", "", entry.description));
    }

    if (asArray(entry.points).length) {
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

  asArray(section.projects).forEach((project) => {
    const card = createElement(
      "article",
      "card card-lift project-card"
    );

    card.append(
      createElement("h3", "", project.title),
      createElement("p", "", project.description)
    );

    if (asArray(project.tags).length) {
      card.append(createTags(project.tags));
    }

    const links = createElement("div", "project-links");

    asArray(project.links).forEach((link) => {
      const anchor = createLink(link);

      if (anchor) {
        anchor.setAttribute(
          "aria-label",
          `${link.label}: ${project.title}`
        );

        links.append(anchor);
      }
    });

    if (links.childElementCount) {
      card.append(links);
    }

    grid.append(card);
  });

  return grid;
});

registerSection("keyvalue", (section) => {
  const list = createElement("dl", "keyvalue-list");

  asArray(section.items).forEach((item) => {
    const row = createElement("div", "keyvalue-row");
    const term = createElement("dt", "", item.key);
    const definition = createElement("dd");

    if (Array.isArray(item.values)) {
      definition.append(createTags(item.values));
    } else {
      definition.textContent = String(item.value ?? "");
    }

    row.append(term, definition);
    list.append(row);
  });

  return list;
});

registerSection("links", (section) => {
  const card = createElement("div", "card");

  if (section.message) {
    card.append(
      createElement("p", "contact-message", section.message)
    );
  }

  const links = createElement("div", "button-row");

  asArray(section.links).forEach((link) => {
    const className = link.primary
      ? "button button-primary"
      : "button";

    const anchor = createLink(link, className);

    if (anchor) {
      links.append(anchor);
    }
  });

  card.append(links);
  return card;
});

registerSection("custom", (section) => {
  const wrapper = createElement("div", "custom-content");

  if (typeof section.render !== "function") {
    wrapper.append(
      createElement("p", "", "This custom section has no renderer yet.")
    );

    return wrapper;
  }

  const result = section.render({
    createElement,
    createLink,
    createTags,
  });

  if (!(result instanceof Node)) {
    throw new TypeError(
      `Custom section "${section.id}" must return a DOM Node.`
    );
  }

  wrapper.append(result);
  return wrapper;
});

/*
  Add additional renderers here, before initialize().

  Example:

  registerSection("quote", (section) => {
    return createElement("blockquote", "card", section.quote);
  });
*/

/* ==========================================================
   3. STATE AND VALIDATION
   ========================================================== */

let sections = [];
let stationButtons = [];

const state = {
  previewIndex: 0,
  activeIndex: null,
  angle: 0,
  velocity: 0,
  diskFrame: 0,
  motion: "paused",
  tuneVersion: 0,
  folderVersion: 0,
  folderAnimation: null,
  itemAnimations: new Set(),
  markerAnimation: null,
  returnFocus: null,
  year: null,
};

function validate() {
  const required = [
    "shell",
    "receiver",
    "rotor",
    "surface",
    "range",
    "marker",
    "stations",
    "readout",
    "spin",
    "tune",
    "dialog",
    "frame",
    "sheet",
    "title",
    "body",
    "close",
    "closeBottom",
  ];

  required.forEach((key) => {
    if (!UI[key]) {
      throw new Error(`Missing required page element: ${key}.`);
    }
  });

  if (typeof UI.dialog.showModal !== "function") {
    throw new Error(
      "This browser needs native dialog support. Please use a current browser."
    );
  }

  sections = asArray(SITE.sections).filter(
    (section) => section.enabled === true
  );

  if (sections.length < 3 || sections.length > 12) {
    throw new Error("Enable between 3 and 12 sections.");
  }

  const ids = new Set();

  sections.forEach((section) => {
    if (
      typeof section.id !== "string" ||
      !/^[a-z][a-z0-9-]*$/.test(section.id) ||
      ["home", "main", "receiver"].includes(section.id)
    ) {
      throw new Error(`Invalid section id: "${section.id}".`);
    }

    if (ids.has(section.id)) {
      throw new Error(`Duplicate section id: "${section.id}".`);
    }

    if (!section.nav || !section.title) {
      throw new Error(
        `Section "${section.id}" needs nav and title values.`
      );
    }

    if (!registry.has(section.type)) {
      throw new Error(
        `No renderer registered for type "${section.type}".`
      );
    }

    ids.add(section.id);
  });
}

function normalizeIndex(index) {
  const value = Number(index);

  return Math.max(
    0,
    Math.min(
      sections.length - 1,
      Number.isFinite(value) ? Math.round(value) : 0
    )
  );
}

/* ==========================================================
   4. PROFILE AND LIVE YEAR

   Update on load, once a minute, and when returning to the tab.
   No hardcoded year.
   ========================================================== */

function updateYear() {
  const year = new Date().getFullYear();

  if (state.year === year) {
    return;
  }

  state.year = year;

  const counter = get("year-counter");

  if (counter) {
    counter.setAttribute("aria-label", `Current year: ${year}`);

    const digits = String(year).split("").map((digit) => {
      const cell = createElement("span", "year-digit", digit);
      cell.setAttribute("aria-hidden", "true");
      return cell;
    });

    counter.replaceChildren(...digits);
  }

  setText("copyright", `© ${year} ${SITE.name}`);
}

function renderProfile() {
  setText("brand-name", SITE.name);
  setText("hero-name", SITE.name);
  setText("hero-eyebrow", SITE.hero?.eyebrow);
  setText("hero-role", SITE.hero?.role);
  setText("hero-summary", SITE.hero?.summary);

  setText(
    "receiver-title",
    SITE.receiver?.title || "Portfolio receiver"
  );

  setText(
    "radio-help",
    SITE.receiver?.help ||
      "Move the tuner or select a station to open its folder."
  );

  setText(
    "open-station",
    SITE.receiver?.tuneButton || "Tune in"
  );

  const band = document.querySelector(".radio-band");

  if (band) {
    band.textContent = SITE.receiver?.band || "FM / INDEX";
  }

  const tabAction = document.querySelector(".folder-tab-action");

  if (tabAction) {
    tabAction.textContent = SITE.folder?.closeAction || "Tuck away";
  }

  setText(
    "folder-close-bottom",
    SITE.folder?.returnButton || "Return to tuner"
  );

  const folderFooter = document.querySelector(
    ".folder-footer .instrument-label"
  );

  if (folderFooter) {
    folderFooter.textContent =
      SITE.folder?.footerLabel || "Portfolio / Section file";
  }

  document.title = SITE.meta?.title || `${SITE.name} | Portfolio`;

  const description = document.querySelector(
    'meta[name="description"]'
  );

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
  const resumeUrl = safeUrl(SITE.hero?.resumeUrl);

  if (resume) {
    resume.hidden = !resumeUrl;

    if (resumeUrl) {
      resume.href = resumeUrl;
    }
  }

  const footerLink = document.querySelector(".site-footer a");

  if (footerLink && SITE.footer?.backToTop) {
    footerLink.textContent = SITE.footer.backToTop;
  }

  updateYear();
}

/* ==========================================================
   5. ASSET LOADING AND THEME

   Preload images before revealing.
   Ignore outdated image requests after theme changes.
   ========================================================== */

const imageRequests = new WeakMap();

function loadImage(image, path, container, loadedClass) {
  if (!image || !container) {
    return;
  }

  const request = (imageRequests.get(image) || 0) + 1;
  imageRequests.set(image, request);

  image.hidden = true;
  image.removeAttribute("src");
  container.classList.remove(loadedClass);

  const url = safeUrl(path);

  if (!url || !/^https?:/.test(url)) {
    return;
  }

  const preload = new Image();

  preload.onload = () => {
    if (imageRequests.get(image) !== request) {
      return;
    }

    image.src = url;
    image.hidden = false;
    container.classList.add(loadedClass);
  };

  preload.onerror = () => {
    if (imageRequests.get(image) === request) {
      image.hidden = true;
      container.classList.remove(loadedClass);
    }
  };

  preload.src = url;
}

function setupTheme() {
  const button = get("theme-toggle");
  let override = null;

  try {
    const saved = localStorage.getItem("portfolio-theme");

    if (saved === "light" || saved === "dark") {
      override = saved;
    }
  } catch {
    // Storage is optional.
  }

  function apply() {
    const theme = override ||
      (systemTheme.matches ? "dark" : "light");

    if (override) {
      document.documentElement.dataset.theme = override;
    } else {
      delete document.documentElement.dataset.theme;
    }

    button?.setAttribute(
      "aria-pressed",
      String(theme === "dark")
    );

    const diskPath = theme === "dark"
      ? assets.diskDark || assets.diskLight
      : assets.diskLight || assets.diskDark;

    loadImage(
      UI.image,
      diskPath,
      UI.surface,
      "has-image"
    );
  }

  apply();

  loadImage(
    UI.logo,
    assets.logo,
    UI.logo?.closest(".brand-logo-slot"),
    "has-logo"
  );

  if (button) {
    button.hidden = false;

    button.addEventListener("click", () => {
      const current = override ||
        (systemTheme.matches ? "dark" : "light");

      override = current === "dark" ? "light" : "dark";

      try {
        localStorage.setItem("portfolio-theme", override);
      } catch {
        // The toggle still works without storage.
      }

      apply();
    });
  }

  systemTheme.addEventListener("change", () => {
    if (!override) {
      apply();
    }
  });
}

/* ==========================================================
   6. RADIO SCALE AND SIGNAL EFFECTS
   ========================================================== */

function buildInstruments() {
  const ticks = get("scale-ticks");

  if (ticks) {
    const marks = [];

    for (let i = 0; i <= 60; i += 1) {
      marks.push(
        createElement(
          "span",
          i % 5 === 0 ? "scale-tick is-major" : "scale-tick"
        )
      );
    }

    ticks.replaceChildren(...marks);
  }

  const frequencyRow = document.querySelector(".frequency-row");

  if (frequencyRow) {
    const suppliedMin = Number(SITE.receiver?.frequencyMin);
    const suppliedMax = Number(SITE.receiver?.frequencyMax);

    const min = Number.isFinite(suppliedMin) ? suppliedMin : 88;
    const max = Number.isFinite(suppliedMax) ? suppliedMax : 108;

    const labels = [];

    for (let i = 0; i < 6; i += 1) {
      const value = min + (max - min) * i / 5;
      labels.push(createElement("span", "", Math.round(value)));
    }

    frequencyRow.replaceChildren(...labels);
  }

  const signal = get("signal-bars");

  if (signal) {
    const bars = [];

    for (let i = 0; i < 81; i += 1) {
      const bar = createElement("span", "signal-bar");

      const envelope = (
        0.2 + 0.8 * Math.abs(Math.sin(i * 0.095))
      );

      const height = 30 + 170 * envelope;

      bar.style.setProperty("--wave-height", `${height}px`);
      bar.style.setProperty("--wave-delay", `${-i * 31}ms`);

      bars.push(bar);
    }

    signal.replaceChildren(...bars);
  }

  UI.range.max = String(sections.length - 1);

  UI.stations.style.setProperty(
    "--station-count",
    String(sections.length)
  );

  stationButtons = sections.map((section, index) => {
    const button = createElement(
      "button",
      "station-button",
      section.nav
    );

    button.type = "button";
    button.setAttribute(
      "aria-label",
      `Tune in to ${section.nav}`
    );

    button.addEventListener("click", () => {
      tuneSection(index, { opener: button });
    });

    return button;
  });

  UI.stations.replaceChildren(...stationButtons);
}

function moveMarker(animate = true) {
  const track = UI.marker.parentElement;

  if (!track) {
    return;
  }

  const width = Math.max(
    0,
    track.clientWidth - UI.marker.offsetWidth
  );

  const position = width * state.previewIndex /
    (sections.length - 1);

  const target = `translateX(${position}px)`;
  const current = getComputedStyle(UI.marker).transform;

  state.markerAnimation?.cancel();
  state.markerAnimation = null;

  UI.marker.style.transform = target;

  if (
    !animate ||
    reducedMotion.matches ||
    typeof UI.marker.animate !== "function"
  ) {
    return;
  }

  const animation = UI.marker.animate(
    [
      { transform: current },
      { transform: target },
    ],
    {
      duration: duration("--duration-tuner"),
      easing: token("--ease-in-out"),
    }
  );

  state.markerAnimation = animation;

  animation.finished.then(() => {
    if (state.markerAnimation === animation) {
      state.markerAnimation = null;
    }
  }).catch(() => {
    if (state.markerAnimation === animation) {
      state.markerAnimation = null;
    }
  });
}

function previewSection(index, animate = true) {
  state.previewIndex = normalizeIndex(index);

  const section = sections[state.previewIndex];

  UI.range.value = String(state.previewIndex);

  UI.range.setAttribute(
    "aria-valuetext",
    `${section.nav}, station ${state.previewIndex + 1} of ${sections.length}`
  );

  UI.readout.textContent = section.nav;

  stationButtons.forEach((button, buttonIndex) => {
    if (buttonIndex === state.previewIndex) {
      button.setAttribute("aria-current", "location");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  moveMarker(animate);
}

function setTuning(active) {
  UI.receiver.classList.toggle("is-tuning", active);
}

function setupTuner() {
  UI.range.addEventListener("input", () => {
    previewSection(UI.range.value);
    setTuning(true);
    setText("receiver-status", "Searching");
  });

  /*
    Mouse/touch release commits a selection.
    Keyboard changes also work through the native range control.
  */
  UI.range.addEventListener("change", () => {
    tuneSection(UI.range.value, { opener: UI.range });
  });

  UI.range.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      tuneSection(UI.range.value, { opener: UI.range });
    }

    if (event.key === "Escape") {
      event.preventDefault();

      state.tuneVersion += 1;
      pauseDisk();

      previewSection(state.activeIndex ?? state.previewIndex);
      setTuning(false);
    }
  });

  UI.tune.addEventListener("click", () => {
    tuneSection(state.previewIndex, { opener: UI.tune });
  });

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => {
      moveMarker(false);
    });

    observer.observe(UI.marker.parentElement);
  } else {
    window.addEventListener("resize", () => {
      moveMarker(false);
    });
  }
}

/* ==========================================================
   7. DISK ANIMATION ENGINE

   One continuously stored angle makes spins interruptible.

   Idle speed:
     --idle-spin-speed, in degrees per second.

   Braking:
     Fixed duration from --duration-brake.
     Enough full turns are added to preserve forward motion.
     A Hermite curve starts at the current velocity and ends at zero.

   Ordinary section changes:
     Shortest path with CSS ease-in-out.
   ========================================================== */

function setAngle(angle) {
  state.angle = angle;
  UI.rotor.style.transform = `rotate(${angle}deg)`;
}

function cancelDiskFrame() {
  if (state.diskFrame) {
    cancelAnimationFrame(state.diskFrame);
  }

  state.diskFrame = 0;
}

function updateSpinControl() {
  UI.spin.hidden = reducedMotion.matches;

  UI.spin.textContent = state.motion === "idle"
    ? "Pause disk"
    : "Spin disk";
}

function pauseDisk() {
  cancelDiskFrame();

  state.motion = "paused";
  state.velocity = 0;

  setText("receiver-status", "Paused");
  updateSpinControl();
}

function startSpin() {
  if (reducedMotion.matches || document.hidden) {
    pauseDisk();
    return;
  }

  cancelDiskFrame();

  const speed = Math.max(
    0,
    parseFloat(token("--idle-spin-speed")) || 0
  ) / 1000;

  state.motion = "idle";
  state.velocity = speed;

  setText("receiver-status", "Standby / Spinning");
  updateSpinControl();

  let previousTime = performance.now();

  function frame(now) {
    const elapsed = Math.min(64, Math.max(0, now - previousTime));
    previousTime = now;

    setAngle(state.angle + speed * elapsed);

    state.diskFrame = requestAnimationFrame(frame);
  }

  state.diskFrame = requestAnimationFrame(frame);
}

function cubicBezier(progress, x1, y1, x2, y2) {
  function coordinate(t, a, b) {
    const inverse = 1 - t;

    return (
      3 * inverse * inverse * t * a +
      3 * inverse * t * t * b +
      t * t * t
    );
  }

  let low = 0;
  let high = 1;
  let t = progress;

  for (let i = 0; i < 16; i += 1) {
    const x = coordinate(t, x1, x2);

    if (Math.abs(x - progress) < 0.00001) {
      break;
    }

    if (x < progress) {
      low = t;
    } else {
      high = t;
    }

    t = (low + high) / 2;
  }

  return coordinate(t, y1, y2);
}

function getEasing(name) {
  const values = token(name).match(/-?\d*\.?\d+/g);

  if (!values || values.length !== 4) {
    return (progress) => progress;
  }

  const numbers = values.map(Number);

  return (progress) => cubicBezier(progress, ...numbers);
}

function landDisk(index, complete, immediate = false) {
  const start = state.angle;
  const initialVelocity = state.velocity;
  const previousMotion = state.motion;

  cancelDiskFrame();

  const canonical = -index * 360 / sections.length;

  const shouldBrake = (
    previousMotion === "idle" ||
    previousMotion === "braking"
  ) && Math.abs(initialVelocity) > 0.03;

  const totalDuration = duration(
    shouldBrake ? "--duration-brake" : "--duration-spin"
  );

  if (immediate || reducedMotion.matches || totalDuration <= 0) {
    setAngle(start + shortestDelta(start, canonical));
    state.velocity = 0;
    state.motion = "paused";
    updateSpinControl();
    complete();
    return;
  }

  let target;
  let positionAt;
  let velocityAt;

  if (shouldBrake) {
    const direction = Math.sign(initialVelocity);
    const speed = Math.abs(initialVelocity);

    let distance = direction > 0
      ? modulo(canonical - start, 360)
      : modulo(start - canonical, 360);

    /*
      This lower bound keeps the Hermite curve monotonic.
      Unlike the older version, duration stays fixed.
    */
    const minimumDistance = speed * totalDuration / 2;

    if (distance < minimumDistance) {
      distance += Math.ceil(
        (minimumDistance - distance) / 360
      ) * 360;
    }

    distance = Math.max(distance, 1);
    target = start + direction * distance;

    const tangent = speed * totalDuration / distance;

    positionAt = (t) => {
      const t2 = t * t;
      const t3 = t2 * t;

      const fraction = (
        (-2 * t3 + 3 * t2) +
        tangent * (t3 - 2 * t2 + t)
      );

      return start + direction * distance * fraction;
    };

    velocityAt = (t) => {
      const derivative = (
        (-6 * t * t + 6 * t) +
        tangent * (3 * t * t - 4 * t + 1)
      );

      return direction * distance * derivative / totalDuration;
    };

    state.motion = "braking";
  } else {
    target = start + shortestDelta(start, canonical);

    const ease = getEasing("--ease-in-out");

    positionAt = (t) => start + (target - start) * ease(t);
    velocityAt = null;

    state.motion = "landing";
  }

  const started = performance.now();

  let previousTime = started;
  let previousAngle = start;

  updateSpinControl();

  function frame(now) {
    const progress = Math.min(1, (now - started) / totalDuration);
    const angle = positionAt(progress);

    state.velocity = velocityAt
      ? velocityAt(progress)
      : (angle - previousAngle) / Math.max(1, now - previousTime);

    previousAngle = angle;
    previousTime = now;

    setAngle(angle);

    if (progress < 1) {
      state.diskFrame = requestAnimationFrame(frame);
    } else {
      state.diskFrame = 0;
      state.velocity = 0;
      state.motion = "paused";

      setAngle(target);
      updateSpinControl();
      complete();
    }
  }

  state.diskFrame = requestAnimationFrame(frame);
}

/* ==========================================================
   8. FOLDER CONTENT AND STAGGER
   ========================================================== */

function cancelItemAnimations() {
  state.itemAnimations.forEach((animation) => {
    animation.cancel();
  });

  state.itemAnimations.clear();
}

function cancelFolderAnimation() {
  state.folderAnimation?.cancel();
  state.folderAnimation = null;
}

function renderFolder(index) {
  const section = sections[index];

  cancelItemAnimations();

  if (UI.eyebrow) {
    UI.eyebrow.textContent = section.eyebrow || "";
    UI.eyebrow.hidden = !section.eyebrow;
  }

  UI.title.textContent = section.title;

  if (UI.description) {
    UI.description.textContent = section.description || "";
    UI.description.hidden = !section.description;
  }

  if (UI.tabLabel) {
    UI.tabLabel.textContent = section.nav;
  }

  if (UI.reference) {
    UI.reference.textContent =
      `${String(index + 1).padStart(2, "0")} / ` +
      `${String(sections.length).padStart(2, "0")}`;
  }

  UI.dialog.dataset.section = section.id;

  let content;

  try {
    content = registry.get(section.type)(section);

    if (!(content instanceof Node)) {
      throw new TypeError("A renderer must return a DOM Node.");
    }
  } catch (error) {
    console.error(error);

    content = createElement(
      "p",
      "site-error",
      `The "${section.title}" section could not be displayed. Check its data and renderer.`
    );
  }

  UI.body.replaceChildren(content);
  UI.sheet.scrollTop = 0;
}

function animateFolderItems() {
  const root = UI.body.firstElementChild;

  if (!root || typeof root.animate !== "function") {
    return;
  }

  const items = root.matches(".stack, .grid, .keyvalue-list")
    ? [...root.children]
    : [root];

  items.forEach((item, index) => {
    const frames = reducedMotion.matches
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [
          { opacity: 0, transform: "translateX(16px)" },
          { opacity: 1, transform: "translateX(0)" },
        ];

    const animation = item.animate(frames, {
      duration: duration("--duration-item"),
      delay: reducedMotion.matches
        ? 0
        : index * duration("--duration-stagger"),
      easing: token("--ease-out"),
      fill: "both",
    });

    state.itemAnimations.add(animation);

    animation.finished.then(() => {
      state.itemAnimations.delete(animation);
      animation.cancel();
    }).catch(() => {
      state.itemAnimations.delete(animation);
    });
  });
}

/* ==========================================================
   9. MODAL FOLDER OPEN/CLOSE

   Native dialog keeps the background inert.
   Escape, the tab, bottom button, and backdrop can close it.
   Focus returns to the control that opened the folder.
   ========================================================== */

async function openFolder(index, opener) {
  const version = ++state.folderVersion;

  cancelFolderAnimation();

  if (!UI.dialog.open) {
    state.returnFocus = opener instanceof HTMLElement
      ? opener
      : document.activeElement;
  }

  renderFolder(index);

  UI.dialog.classList.remove("is-closing");
  UI.dialog.classList.add("is-opening");

  if (!UI.dialog.open) {
    UI.dialog.showModal();
  }

  document.body.classList.add("folder-open");
  UI.title.focus({ preventScroll: true });

  animateFolderItems();

  if (typeof UI.frame.animate !== "function") {
    UI.dialog.classList.remove("is-opening");
    return;
  }

  const frames = reducedMotion.matches
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [
        { opacity: 0, transform: "translateX(100%)" },
        { opacity: 1, transform: "translateX(0)" },
      ];

  const animation = UI.frame.animate(frames, {
    duration: duration("--duration-folder-in"),
    easing: token("--ease-out"),
    fill: "both",
  });

  state.folderAnimation = animation;

  try {
    await animation.finished;
  } catch {
    return;
  }

  if (version !== state.folderVersion) {
    return;
  }

  state.folderAnimation = null;
  animation.cancel();
  UI.dialog.classList.remove("is-opening");
}

async function closeFolder(options = {}) {
  const {
    syncHash = true,
    restoreFocus = true,
    immediate = false,
  } = options;

  state.tuneVersion += 1;
  const version = ++state.folderVersion;

  setTuning(false);

  if (!UI.dialog.open) {
    if (syncHash) {
      writeHash("home");
    }

    return;
  }

  /*
    Capture the current visual position before cancelling an
    interrupted opening animation.
  */
  const computed = getComputedStyle(UI.frame);
  const currentTransform = computed.transform;
  const currentOpacity = computed.opacity;

  cancelFolderAnimation();
  cancelItemAnimations();

  UI.dialog.classList.remove("is-opening");
  UI.dialog.classList.add("is-closing");

  if (!immediate && typeof UI.frame.animate === "function") {
    const frames = reducedMotion.matches
      ? [
          { opacity: currentOpacity },
          { opacity: 0 },
        ]
      : [
          {
            opacity: currentOpacity,
            transform: currentTransform,
          },
          {
            opacity: 0,
            transform: "translateX(100%)",
          },
        ];

    const animation = UI.frame.animate(frames, {
      duration: duration("--duration-folder-out"),
      easing: token("--ease-in-out"),
      fill: "both",
    });

    state.folderAnimation = animation;

    try {
      await animation.finished;
    } catch {
      return;
    }

    if (version !== state.folderVersion) {
      return;
    }

    state.folderAnimation = null;
    animation.cancel();
  }

  UI.dialog.classList.remove("is-opening", "is-closing");
  UI.dialog.close();

  document.body.classList.remove("folder-open");

  if (syncHash) {
    writeHash("home");
  }

  setText("receiver-status", "Standby / Tuned");

  if (
    restoreFocus &&
    state.returnFocus instanceof HTMLElement &&
    state.returnFocus.isConnected
  ) {
    state.returnFocus.focus({ preventScroll: true });
  }

  announce("Folder tucked away. Returned to the tuner.");
}

function setupFolder() {
  UI.close.addEventListener("click", () => {
    void closeFolder();
  });

  UI.closeBottom.addEventListener("click", () => {
    void closeFolder();
  });

  UI.dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    void closeFolder();
  });

  UI.dialog.addEventListener("click", (event) => {
    if (event.target !== UI.dialog) {
      return;
    }

    const bounds = UI.dialog.getBoundingClientRect();

    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      void closeFolder();
    }
  });

  UI.dialog.addEventListener("close", () => {
    document.body.classList.remove("folder-open");
  });
}

/* ==========================================================
   10. TUNING A SECTION

   Preview moves the radio marker.
   Committing a station brakes the disk, then opens its folder.
   Version checks prevent stale selections from opening.
   ========================================================== */

function tuneSection(index, options = {}) {
  const {
    syncHash = true,
    immediate = false,
    opener = UI.tune,
  } = options;

  index = normalizeIndex(index);

  const version = ++state.tuneVersion;

  previewSection(index, !immediate);
  setTuning(true);

  setText(
    "receiver-status",
    `Tuning / ${sections[index].nav}`
  );

  if (syncHash) {
    writeHash(sections[index].id);
  }

  landDisk(index, () => {
    if (version !== state.tuneVersion) {
      return;
    }

    state.activeIndex = index;

    setTuning(false);
    setText(
      "receiver-status",
      `Tuned / ${sections[index].nav}`
    );

    announce(`${sections[index].title} folder opened.`);

    void openFolder(index, opener);
  }, immediate);
}

/* ==========================================================
   11. HASH NAVIGATION
   ========================================================== */

function readHash() {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return "";
  }
}

function writeHash(id) {
  const url = new URL(window.location.href);
  url.hash = id;

  if (url.hash === window.location.hash) {
    return;
  }

  try {
    history.pushState(null, "", url);
  } catch {
    window.location.hash = id;
  }
}

function setupNavigation() {
  function synchronizeHash() {
    const id = readHash();

    const index = sections.findIndex(
      (section) => section.id === id
    );

    if (index >= 0) {
      /*
        popstate and hashchange may both run for one navigation.
        Do not restart the same pending or already-open selection.
      */
      const pending = (
        state.motion === "braking" ||
        state.motion === "landing"
      ) && state.previewIndex === index;

      const alreadyOpen = UI.dialog.open &&
        UI.dialog.dataset.section === id &&
        !UI.dialog.classList.contains("is-closing");

      if (pending || alreadyOpen) {
        return;
      }

      tuneSection(index, {
        syncHash: false,
        immediate: true,
        opener: stationButtons[index],
      });
    } else {
      state.tuneVersion += 1;
      pauseDisk();
      setTuning(false);

      void closeFolder({ syncHash: false });
    }
  }

  window.addEventListener("popstate", synchronizeHash);
  window.addEventListener("hashchange", synchronizeHash);

  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !(event.target instanceof Element)
    ) {
      return;
    }

    const anchor = event.target.closest('a[href^="#"]');

    if (!anchor || anchor.hasAttribute("download")) {
      return;
    }

    let id;

    try {
      id = decodeURIComponent(
        anchor.getAttribute("href").slice(1)
      );
    } catch {
      return;
    }

    const index = sections.findIndex(
      (section) => section.id === id
    );

    if (index < 0) {
      return;
    }

    event.preventDefault();

    tuneSection(index, { opener: anchor });
  });
}

/* ==========================================================
   12. MOTION CONTROLS AND LIFECYCLE
   ========================================================== */

function setupMotionControls() {
  UI.spin.addEventListener("click", () => {
    state.tuneVersion += 1;
    setTuning(false);

    if (state.motion === "idle") {
      pauseDisk();
      announce("Disk paused.");
    } else {
      startSpin();
      announce("Disk spinning.");
    }
  });

  reducedMotion.addEventListener("change", () => {
    state.tuneVersion += 1;
    pauseDisk();
    setTuning(false);

    state.markerAnimation?.cancel();
    state.markerAnimation = null;
    moveMarker(false);

    /*
      Finish current folder transitions rather than leaving the
      modal visually halfway open.
    */
    try {
      state.folderAnimation?.finish();

      state.itemAnimations.forEach((animation) => {
        animation.finish();
      });
    } catch {
      // A transition may already have completed.
    }

    updateSpinControl();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      state.tuneVersion += 1;
      pauseDisk();
      setTuning(false);

      try {
        state.folderAnimation?.finish();

        state.itemAnimations.forEach((animation) => {
          animation.finish();
        });
      } catch {
        // No active transition requires cleanup.
      }
    } else {
      updateYear();
    }
  });

  window.addEventListener("pagehide", () => {
    state.tuneVersion += 1;
    cancelDiskFrame();

    state.markerAnimation?.cancel();
    state.markerAnimation = null;

    try {
      state.folderAnimation?.finish();

      state.itemAnimations.forEach((animation) => {
        animation.finish();
      });
    } catch {
      // Animations may already be settled.
    }
  });

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      pauseDisk();
      updateYear();
      moveMarker(false);
    }
  });

  window.setInterval(updateYear, 60000);
}

/* ==========================================================
   13. INITIALIZE
   ========================================================== */

function initialize() {
  try {
    validate();
    renderProfile();
    setupTheme();
    buildInstruments();

    UI.receiver.hidden = false;

    previewSection(0, false);

    setupTuner();
    setupFolder();
    setupNavigation();
    setupMotionControls();

    const index = sections.findIndex(
      (section) => section.id === readHash()
    );

    if (index >= 0) {
      tuneSection(index, {
        syncHash: false,
        immediate: true,
        opener: stationButtons[index],
      });
    } else if (reducedMotion.matches) {
      pauseDisk();
    } else {
      startSpin();
    }
  } catch (error) {
    showError(error);
  }
}

initialize();

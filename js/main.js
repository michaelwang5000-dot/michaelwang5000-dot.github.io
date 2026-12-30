import { SITE, assets } from "./data.js";

/* ==========================================================
   1. HELPERS
   ========================================================== */

const get = (id) => document.getElementById(id);

const elements = {
  workspace: get("workspace"),
  stage: get("disk-stage"),
  rotor: get("disk-rotor"),
  notches: get("disk-notches"),
  image: get("disk-image"),
  counter: get("index-counter"),
  readout: get("selector-readout"),
  status: get("navigation-status"),
  panel: get("section-panel"),
  eyebrow: get("panel-eyebrow"),
  title: get("panel-title"),
  description: get("panel-description"),
  body: get("panel-body"),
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

  const node = createElement("a", className, link.label);
  node.href = url;

  if (link.newTab && /^https?:/.test(url)) {
    node.target = "_blank";
    node.rel = "noopener noreferrer";
  }

  return node;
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

function reportError(error) {
  console.error(error);

  if (elements.workspace) {
    elements.workspace.hidden = false;
  }

  if (elements.error) {
    elements.error.textContent =
      `The portfolio could not start: ${error.message}`;
    elements.error.hidden = false;
  }
}

/* ==========================================================
   2. SECTION REGISTRY
   ========================================================== */

const registry = new Map();

export function registerSection(type, renderFn) {
  if (typeof type !== "string" || typeof renderFn !== "function") {
    throw new TypeError(
      "registerSection requires a name and a renderer function."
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
      : "button button-secondary";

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

  const content = section.render({
    createElement,
    createLink,
    createTags,
  });

  if (!(content instanceof Node)) {
    throw new TypeError(
      `Custom section "${section.id}" must return a DOM Node.`
    );
  }

  wrapper.append(content);
  return wrapper;
});

/*
  Register additional types above initialize(), for example:

  registerSection("quote", (section) => {
    return createElement("blockquote", "card", section.quote);
  });
*/

/* ==========================================================
   3. STATE AND VALIDATION
   ========================================================== */

let sections = [];
let selectedIndex = 0;
let notchButtons = [];
let spinButton = null;
let displayedId = null;

const state = {
  angle: 0,
  velocity: 0,
  frame: 0,
  motion: "stopped",
  selectionVersion: 0,
  panelVersion: 0,
  panelAnimations: new Set(),
  panelExit: null,
  drag: null,
  suppressClickUntil: 0,
  layoutAnimation: null,
};

function validate() {
  const required = [
    "workspace",
    "stage",
    "rotor",
    "notches",
    "panel",
    "eyebrow",
    "title",
    "description",
    "body",
  ];

  required.forEach((key) => {
    if (!elements[key]) {
      throw new Error(`Missing required element: ${key}.`);
    }
  });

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
      ["home", "main", "workspace"].includes(section.id)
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
        `No renderer registered for "${section.type}".`
      );
    }

    ids.add(section.id);
  });
}

function sectionAngle(index) {
  return -index * (360 / sections.length);
}

function nearestIndex() {
  return modulo(
    Math.round(-state.angle / (360 / sections.length)),
    sections.length
  );
}

/* ==========================================================
   4. PROFILE, THEME, AND IMAGES
   ========================================================== */

function renderProfile() {
  setText("brand", SITE.name);
  setText("hero-name", SITE.name);
  setText("hero-eyebrow", SITE.hero?.eyebrow);
  setText("hero-role", SITE.hero?.role);
  setText("hero-summary", SITE.hero?.summary);

  const year = new Date().getFullYear();

  setText("hero-year", year);
  setText("copyright", `© ${year} ${SITE.name}`);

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
}

let imageRequest = 0;

function updateImage(theme) {
  const image = elements.image;

  if (!image) {
    return;
  }

  const request = ++imageRequest;

  const preferred = theme === "dark"
    ? assets.diskDark
    : assets.diskLight;

  const alternate = theme === "dark"
    ? assets.diskLight
    : assets.diskDark;

  image.hidden = true;
  image.removeAttribute("src");
  elements.stage.classList.remove("has-disk-image");

  const url = safeUrl(preferred || alternate);

  if (!url || !/^https?:/.test(url)) {
    return;
  }

  const preload = new Image();

  preload.onload = () => {
    if (request !== imageRequest) {
      return;
    }

    image.src = url;
    image.hidden = false;
    elements.stage.classList.add("has-disk-image");
  };

  preload.onerror = () => {
    if (request === imageRequest) {
      image.hidden = true;
      elements.stage.classList.remove("has-disk-image");
    }
  };

  preload.src = url;
}

function setupTheme() {
  const button = get("theme-toggle");
  let override = null;

  try {
    const stored = localStorage.getItem("portfolio-theme");

    if (stored === "dark" || stored === "light") {
      override = stored;
    }
  } catch {
    // Local storage is optional.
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

    updateImage(theme);
  }

  apply();

  if (button) {
    button.hidden = false;

    button.addEventListener("click", () => {
      const current = override ||
        (systemTheme.matches ? "dark" : "light");

      override = current === "dark" ? "light" : "dark";

      try {
        localStorage.setItem("portfolio-theme", override);
      } catch {
        // The toggle still works without saving.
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
   5. PANEL ANIMATIONS
   ========================================================== */

function cancelPanelEntries() {
  state.panelAnimations.forEach((animation) => {
    animation.cancel();
  });

  state.panelAnimations.clear();
}

function cancelPanelExit() {
  if (!state.panelExit) {
    return;
  }

  const style = getComputedStyle(elements.panel);
  const opacity = style.opacity;
  const transform = style.transform;

  state.panelExit.cancel();
  state.panelExit = null;

  elements.panel.style.opacity = opacity;
  elements.panel.style.transform = transform;
}

function resetPanelStyles() {
  elements.panel.style.removeProperty("opacity");
  elements.panel.style.removeProperty("transform");
}

function animatePanelItem(node, delay = 0) {
  if (typeof node.animate !== "function") {
    return;
  }

  const frames = reducedMotion.matches
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [
        { opacity: 0, transform: "translateY(18px)" },
        { opacity: 1, transform: "translateY(0)" },
      ];

  const animation = node.animate(frames, {
    duration: duration("--duration-in"),
    delay: reducedMotion.matches ? 0 : delay,
    easing: token("--ease-out"),
    fill: "both",
  });

  state.panelAnimations.add(animation);

  animation.finished.then(() => {
    state.panelAnimations.delete(animation);
    animation.cancel();
  }).catch(() => {
    state.panelAnimations.delete(animation);
  });
}

function buildContent(section) {
  try {
    const content = registry.get(section.type)(section);

    if (!(content instanceof Node)) {
      throw new TypeError("The renderer must return a DOM Node.");
    }

    return content;
  } catch (error) {
    console.error(error);

    return createElement(
      "p",
      "site-error",
      `The "${section.title}" section could not be displayed. Check its data and renderer.`
    );
  }
}

function commitPanel(section, animate = true) {
  const active = document.activeElement;

  if (
    active &&
    active !== elements.panel &&
    elements.panel.contains(active)
  ) {
    elements.panel.focus({ preventScroll: true });
  }

  cancelPanelEntries();
  resetPanelStyles();

  elements.eyebrow.textContent = section.eyebrow || "";
  elements.eyebrow.hidden = !section.eyebrow;

  elements.title.textContent = section.title;
  elements.description.textContent = section.description || "";
  elements.description.hidden = !section.description;

  elements.body.replaceChildren(buildContent(section));
  elements.panel.dataset.section = section.id;

  displayedId = section.id;

  const root = elements.body.firstElementChild;

  const items = root
    ? (
        root.matches(".stack, .grid, .keyvalue-list") &&
        root.children.length
          ? [...root.children]
          : [root]
      )
    : [];

  items.forEach((item, index) => {
    item.setAttribute("data-panel-item", "");
    item.style.setProperty("--item-index", String(index));
  });

  if (animate) {
    const heading = elements.panel.querySelector(".panel-heading");

    if (heading) {
      animatePanelItem(heading);
    }

    const stagger = duration("--duration-stagger");

    items.forEach((item, index) => {
      animatePanelItem(item, (index + 1) * stagger);
    });
  }

  elements.panel.setAttribute("aria-busy", "false");

  if (elements.status) {
    elements.status.textContent =
      `${section.title} section selected.`;
  }
}

async function showPanel(section, immediate = false) {
  const version = ++state.panelVersion;

  cancelPanelExit();

  if (
    immediate ||
    !displayedId ||
    typeof elements.panel.animate !== "function"
  ) {
    commitPanel(section, !immediate);
    return;
  }

  elements.panel.setAttribute("aria-busy", "true");

  const style = getComputedStyle(elements.panel);

  const frames = reducedMotion.matches
    ? [
        { opacity: style.opacity },
        { opacity: 0 },
      ]
    : [
        {
          opacity: style.opacity,
          transform: style.transform,
        },
        {
          opacity: 0,
          transform: "translateY(-12px)",
        },
      ];

  const animation = elements.panel.animate(frames, {
    duration: duration("--duration-out"),
    easing: token("--ease-in-out"),
    fill: "both",
  });

  state.panelExit = animation;

  try {
    await animation.finished;
  } catch {
    return;
  }

  if (version !== state.panelVersion) {
    return;
  }

  state.panelExit = null;
  animation.cancel();

  commitPanel(section, true);
}

/* ==========================================================
   6. ROTATION ENGINE

   All rotation uses one continuously updated angle.

   Idle:
     Constant high-speed rotation.

   Brake:
     Continues in the current direction.
     Preserves the starting velocity and decelerates to zero.

   Section-to-section:
     Shortest path with the CSS ease-in-out curve.
   ========================================================== */

function setAngle(angle) {
  state.angle = angle;

  elements.stage.style.setProperty(
    "--rotation",
    `${angle}deg`
  );
}

function cancelRotation() {
  if (state.frame) {
    cancelAnimationFrame(state.frame);
  }

  state.frame = 0;
}

function stopRotation() {
  cancelRotation();
  state.velocity = 0;
  state.motion = "stopped";
}

function cubicBezier(progress, x1, y1, x2, y2) {
  const coordinate = (t, a, b) => {
    const inverse = 1 - t;

    return (
      3 * inverse * inverse * t * a +
      3 * inverse * t * t * b +
      t * t * t
    );
  };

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

function easingFunction(name) {
  const values = token(name).match(/-?\d*\.?\d+/g);

  if (!values || values.length !== 4) {
    return (progress) => progress;
  }

  const numbers = values.map(Number);

  return (progress) => cubicBezier(progress, ...numbers);
}

function rotateShortest(index, onComplete, immediate = false) {
  cancelRotation();

  const start = state.angle;
  const target = start + shortestDelta(start, sectionAngle(index));
  const totalDuration = duration("--duration-spin");

  if (
    immediate ||
    reducedMotion.matches ||
    totalDuration <= 0 ||
    Math.abs(target - start) < 0.01
  ) {
    setAngle(target);
    state.velocity = 0;
    state.motion = "stopped";
    onComplete?.();
    return;
  }

  const ease = easingFunction("--ease-in-out");
  const started = performance.now();
  let previousTime = started;
  let previousAngle = start;

  state.motion = "snapping";

  function frame(now) {
    const progress = Math.min(1, (now - started) / totalDuration);
    const angle = start + (target - start) * ease(progress);

    state.velocity = (angle - previousAngle) /
      Math.max(1, now - previousTime);

    previousAngle = angle;
    previousTime = now;

    setAngle(angle);

    if (progress < 1) {
      state.frame = requestAnimationFrame(frame);
    } else {
      state.frame = 0;
      state.velocity = 0;
      state.motion = "stopped";
      setAngle(target);
      onComplete?.();
    }
  }

  state.frame = requestAnimationFrame(frame);
}

function brakeToSection(index, onComplete) {
  const initialVelocity = state.velocity;

  if (
    reducedMotion.matches ||
    Math.abs(initialVelocity) < 0.03
  ) {
    rotateShortest(index, onComplete);
    return;
  }

  cancelRotation();

  const direction = Math.sign(initialVelocity);
  const speed = Math.abs(initialVelocity);
  const start = state.angle;
  const canonical = sectionAngle(index);

  /*
    Choose an equivalent landing angle ahead of the disk.

    Full turns are allowed while braking from a fast spin.
    This avoids abruptly reversing direction.
  */
  let distance = direction > 0
    ? modulo(canonical - start, 360)
    : modulo(start - canonical, 360);

  const minimumDistance =
    speed * duration("--duration-brake") / 2;

  if (distance < minimumDistance) {
    distance += Math.ceil(
      (minimumDistance - distance) / 360
    ) * 360;
  }

  distance = Math.max(distance, 1);

  const target = start + direction * distance;

  /*
    position(t) = distance * (2t - t²)

    Its starting speed matches the current speed, and its
    ending speed is zero. No bounce or direction reversal.
  */
  const totalDuration = 2 * distance / speed;
  const started = performance.now();

  state.motion = "braking";

  function frame(now) {
    const progress = Math.min(1, (now - started) / totalDuration);
    const travel = distance * (2 * progress - progress * progress);

    setAngle(start + direction * travel);
    state.velocity = initialVelocity * (1 - progress);

    if (progress < 1) {
      state.frame = requestAnimationFrame(frame);
    } else {
      state.frame = 0;
      state.velocity = 0;
      state.motion = "stopped";
      setAngle(target);
      onComplete?.();
    }
  }

  state.frame = requestAnimationFrame(frame);
}

function updateSpinButton() {
  if (!spinButton) {
    return;
  }

  const inIntro = document.body.classList.contains("disk-idle");

  spinButton.textContent = inIntro
    ? "Stop spinning"
    : "Spin disk";

  spinButton.hidden = reducedMotion.matches;
}

function startIdleSpin() {
  if (reducedMotion.matches) {
    selectSection(selectedIndex, { immediate: true });
    return;
  }

  releaseDrag();
  cancelRotation();

  state.selectionVersion += 1;
  state.panelVersion += 1;

  cancelPanelExit();
  cancelPanelEntries();
  resetPanelStyles();

  state.layoutAnimation?.cancel();
  state.layoutAnimation = null;

  document.body.classList.add("disk-idle");

  const speed = Math.max(
    0,
    parseFloat(token("--idle-spin-speed")) || 0
  ) / 1000;

  state.motion = "idle";
  state.velocity = speed;

  setText("selector-readout", "Select a section");
  setText("index-counter", "SPINNING");

  const help = get("disk-help");

  if (help) {
    help.textContent =
      "Select a numbered notch or use the arrow keys to slow the disk and open a section.";
  }

  updateSpinButton();

  let previousTime = performance.now();

  function frame(now) {
    const elapsed = Math.min(64, Math.max(0, now - previousTime));
    previousTime = now;

    setAngle(state.angle + speed * elapsed);

    state.frame = requestAnimationFrame(frame);
  }

  state.frame = requestAnimationFrame(frame);
}

/* ==========================================================
   7. CENTERED INTRO TO PAGE LAYOUT

   FLIP animation keeps the selector visually continuous when
   it moves from the viewport center into the page layout.
   Only transform is animated.
   ========================================================== */

function exitCenteredIntro() {
  if (!document.body.classList.contains("disk-idle")) {
    return;
  }

  const selector = elements.stage.closest(".selector");

  if (!selector) {
    document.body.classList.remove("disk-idle");
    return;
  }

  const before = selector.getBoundingClientRect();

  document.body.classList.remove("disk-idle");

  const after = selector.getBoundingClientRect();

  if (
    !reducedMotion.matches &&
    typeof selector.animate === "function"
  ) {
    state.layoutAnimation?.cancel();

    const animation = selector.animate(
      [
        {
          transform: `translate(
            ${before.left - after.left}px,
            ${before.top - after.top}px
          )`,
        },
        { transform: "translate(0, 0)" },
      ],
      {
        duration: duration("--duration-in"),
        easing: token("--ease-in-out"),
      }
    );

    state.layoutAnimation = animation;

    animation.finished.then(() => {
      if (state.layoutAnimation === animation) {
        state.layoutAnimation = null;
      }

      animation.cancel();
    }).catch(() => {
      if (state.layoutAnimation === animation) {
        state.layoutAnimation = null;
      }
    });
  }

  const help = get("disk-help");

  if (help) {
    help.textContent =
      "Select a notch, drag or swipe the disk, or use the arrow keys.";
  }

  updateSpinButton();
}

/* ==========================================================
   8. SELECTION AND HASH SYNC
   ========================================================== */

function updateSelectionUI() {
  const section = sections[selectedIndex];
  const number = String(selectedIndex + 1).padStart(2, "0");
  const total = String(sections.length).padStart(2, "0");

  setText("disk-title", section.nav);
  setText("disk-number", `${number} / ${total}`);
  setText("index-counter", `${number} / ${total}`);
  setText("selector-readout", section.nav);

  elements.stage.setAttribute(
    "aria-label",
    `Rotating section selector. ${section.nav}, ${number} of ${total}.`
  );

  notchButtons.forEach((button, index) => {
    if (index === selectedIndex) {
      button.setAttribute("aria-current", "location");
    } else {
      button.removeAttribute("aria-current");
    }
  });
}

function readHash() {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return "";
  }
}

function writeHash(id, replace = false) {
  const url = new URL(window.location.href);
  url.hash = id;

  if (window.location.hash === url.hash) {
    return;
  }

  try {
    history[replace ? "replaceState" : "pushState"](
      null,
      "",
      url
    );
  } catch {
    window.location.hash = id;
  }
}

function selectSection(index, options = {}) {
  const {
    syncHash = true,
    immediate = false,
    focusNotch = false,
  } = options;

  releaseDrag();

  selectedIndex = modulo(index, sections.length);
  const section = sections[selectedIndex];
  const version = ++state.selectionVersion;
  const wasIntro = document.body.classList.contains("disk-idle");

  updateSelectionUI();

  if (syncHash) {
    writeHash(section.id);
  }

  if (focusNotch) {
    notchButtons[selectedIndex]?.focus({ preventScroll: true });
  }

  /*
    A new selection invalidates an unfinished panel exit.
    The final selected section is rendered after its disk lands.
  */
  state.panelVersion += 1;
  cancelPanelExit();

  const complete = () => {
    if (version !== state.selectionVersion) {
      return;
    }

    exitCenteredIntro();

    if (
      wasIntro ||
      displayedId !== section.id ||
      immediate
    ) {
      void showPanel(section, immediate);
    } else {
      resetPanelStyles();
      elements.panel.setAttribute("aria-busy", "false");
    }

    updateSpinButton();
  };

  if (immediate || reducedMotion.matches) {
    rotateShortest(selectedIndex, complete, true);
  } else if (
    state.motion === "idle" ||
    state.motion === "braking" ||
    state.motion === "inertia"
  ) {
    brakeToSection(selectedIndex, complete);
  } else {
    rotateShortest(selectedIndex, complete);
  }
}

function buildNotches() {
  /*
    Move the notch navigation OUT of the spinning rotor.
    The existing HTML needs no changes.
  */
  elements.stage.append(elements.notches);
  elements.notches.replaceChildren();

  notchButtons = sections.map((section, index) => {
    const button = createElement("button", "disk-notch");
    button.type = "button";

    button.style.setProperty(
      "--angle",
      `${index * (360 / sections.length)}deg`
    );

    button.setAttribute(
      "aria-label",
      `Select ${section.nav} section`
    );

    const label = createElement(
      "span",
      "notch-label",
      String(index + 1).padStart(2, "0")
    );

    label.setAttribute("aria-hidden", "true");
    button.append(label);

    button.addEventListener("click", (event) => {
      if (
        event.detail !== 0 &&
        performance.now() < state.suppressClickUntil
      ) {
        event.preventDefault();
        return;
      }

      selectSection(index);
    });

    elements.notches.append(button);
    return button;
  });

  const controls = createElement("div", "button-row");

  spinButton = createElement(
    "button",
    "button button-secondary",
    "Stop spinning"
  );

  spinButton.type = "button";

  spinButton.addEventListener("click", () => {
    if (document.body.classList.contains("disk-idle")) {
      selectSection(selectedIndex);
    } else {
      startIdleSpin();
    }
  });

  controls.append(spinButton);
  elements.stage.closest(".selector")?.append(controls);

  updateSpinButton();
}

function setupHashNavigation() {
  function synchronize() {
    const id = readHash();
    const index = sections.findIndex(
      (section) => section.id === id
    );

    if (index >= 0) {
      /*
        popstate and hashchange can both fire for one navigation.
        Avoid restarting an already-targeted animation.
      */
      if (
        index === selectedIndex &&
        !document.body.classList.contains("disk-idle")
      ) {
        return;
      }

      selectSection(index, { syncHash: false });
    } else if (id && id !== "home" && id !== "main") {
      selectSection(0, { syncHash: false });
      writeHash(sections[0].id, true);
    }
  }

  window.addEventListener("hashchange", synchronize);
  window.addEventListener("popstate", synchronize);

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
    selectSection(index);

    if (anchor.id === "explore-link") {
      elements.workspace.scrollIntoView({
        behavior: reducedMotion.matches ? "auto" : "smooth",
        block: "start",
      });
    }
  });
}

/* ==========================================================
   9. KEYBOARD
   ========================================================== */

function setupKeyboard() {
  elements.stage.addEventListener("keydown", (event) => {
    let index = selectedIndex;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        index += 1;
        break;

      case "ArrowLeft":
      case "ArrowUp":
        index -= 1;
        break;

      case "Home":
        index = 0;
        break;

      case "End":
        index = sections.length - 1;
        break;

      case "Escape":
        selectSection(selectedIndex, { immediate: true });
        event.preventDefault();
        return;

      default:
        return;
    }

    event.preventDefault();

    selectSection(index, {
      focusNotch: event.target !== elements.stage,
    });
  });
}

/* ==========================================================
   10. DRAG, SWIPE, INERTIA, AND SNAP
   ========================================================== */

function pointerAngle(event, center) {
  return Math.atan2(
    event.clientY - center.y,
    event.clientX - center.x
  ) * 180 / Math.PI;
}

function releaseDrag() {
  const drag = state.drag;

  if (!drag) {
    return null;
  }

  state.drag = null;
  elements.stage.classList.remove("is-dragging");

  try {
    if (elements.stage.hasPointerCapture(drag.pointerId)) {
      elements.stage.releasePointerCapture(drag.pointerId);
    }
  } catch {
    // Capture may already have been released.
  }

  return drag;
}

function startInertia(velocity) {
  cancelRotation();

  if (reducedMotion.matches || Math.abs(velocity) < 0.02) {
    state.motion = "stopped";
    selectSection(nearestIndex());
    return;
  }

  state.velocity = Math.max(-0.8, Math.min(0.8, velocity));
  state.motion = "inertia";

  let previousTime = performance.now();
  const started = previousTime;
  const decayTime = 150;

  function frame(now) {
    const elapsed = Math.max(0, now - previousTime);
    previousTime = now;

    const decay = Math.exp(-elapsed / decayTime);
    const movement = state.velocity * decayTime * (1 - decay);

    setAngle(state.angle + movement);
    state.velocity *= decay;

    if (
      Math.abs(state.velocity) < 0.02 ||
      now - started > 900
    ) {
      state.frame = 0;
      state.motion = "stopped";
      state.velocity = 0;

      selectSection(nearestIndex());
      return;
    }

    state.frame = requestAnimationFrame(frame);
  }

  state.frame = requestAnimationFrame(frame);
}

function setupPointerControls() {
  elements.stage.addEventListener("pointerdown", (event) => {
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      state.drag ||
      (
        event.target instanceof Element &&
        event.target.closest("button, a")
      )
    ) {
      return;
    }

    const rect = elements.stage.getBoundingClientRect();
    const rotorRect = elements.rotor.getBoundingClientRect();

    const center = {
      x: rotorRect.left,
      y: rotorRect.top,
    };

    state.drag = {
      pointerId: event.pointerId,
      type: event.pointerType,
      center,
      width: rect.width,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastAngle: pointerAngle(event, center),
      lastTime: performance.now(),
      intent: event.pointerType === "touch" ? null : "horizontal",
      moved: false,
      movement: 0,
      virtualAngle: state.angle,
      velocity: 0,
    };

    /*
      Do not interrupt idle rotation on a simple tap.
      A real drag takes ownership after the movement threshold.
    */
    elements.stage.focus({ preventScroll: true });

    if (event.pointerType !== "touch") {
      try {
        elements.stage.setPointerCapture(event.pointerId);
      } catch {
        // Capture is optional.
      }
    }
  });

  elements.stage.addEventListener("pointermove", (event) => {
    const drag = state.drag;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const totalX = event.clientX - drag.startX;
    const totalY = event.clientY - drag.startY;
    const distance = Math.hypot(totalX, totalY);

    if (drag.intent === null) {
      if (distance < 8) {
        return;
      }

      if (Math.abs(totalY) > Math.abs(totalX)) {
        releaseDrag();
        return;
      }

      drag.intent = "horizontal";

      try {
        elements.stage.setPointerCapture(event.pointerId);
      } catch {
        // Continue without capture if necessary.
      }
    }

    if (!drag.moved) {
      if (distance < 8) {
        return;
      }

      drag.moved = true;
      drag.virtualAngle = state.angle;

      cancelRotation();
      state.selectionVersion += 1;
      state.motion = "dragging";
      state.velocity = 0;

      elements.stage.classList.add("is-dragging");
    }

    const now = performance.now();
    const elapsed = Math.max(1, now - drag.lastTime);

    let delta;

    if (drag.type === "touch") {
      delta = (event.clientX - drag.lastX) *
        (180 / Math.max(240, drag.width));
    } else {
      const angle = pointerAngle(event, drag.center);
      const radius = Math.hypot(
        event.clientX - drag.center.x,
        event.clientY - drag.center.y
      );

      delta = radius < 35
        ? (event.clientX - drag.lastX) * 0.6
        : shortestDelta(drag.lastAngle, angle);

      drag.lastAngle = angle;
    }

    drag.virtualAngle += delta;
    drag.movement += delta;

    drag.velocity =
      drag.velocity * 0.65 + (delta / elapsed) * 0.35;

    drag.lastX = event.clientX;
    drag.lastTime = now;

    if (event.cancelable) {
      event.preventDefault();
    }

    if (!reducedMotion.matches) {
      setAngle(drag.virtualAngle);
    }
  }, { passive: false });

  function finish(event, cancelled = false) {
    if (
      !state.drag ||
      state.drag.pointerId !== event.pointerId
    ) {
      return;
    }

    const drag = releaseDrag();

    if (!drag.moved) {
      return;
    }

    state.suppressClickUntil = performance.now() + 400;

    if (cancelled) {
      selectSection(selectedIndex);
      return;
    }

    if (reducedMotion.matches) {
      let steps = Math.round(
        -drag.movement / (360 / sections.length)
      );

      if (steps === 0) {
        steps = drag.movement > 0 ? -1 : 1;
      }

      selectSection(selectedIndex + steps);
      return;
    }

    const stale = performance.now() - drag.lastTime > 100;

    startInertia(stale ? 0 : drag.velocity);
  }

  elements.stage.addEventListener("pointerup", (event) => {
    finish(event);
  });

  elements.stage.addEventListener("pointercancel", (event) => {
    finish(event, true);
  });

  window.addEventListener("pointerup", (event) => {
    finish(event);
  });

  window.addEventListener("pointercancel", (event) => {
    finish(event, true);
  });

  elements.stage.addEventListener("lostpointercapture", (event) => {
    if (
      state.drag &&
      state.drag.pointerId === event.pointerId
    ) {
      const drag = releaseDrag();

      if (drag.moved) {
        selectSection(selectedIndex);
      }
    }
  });
}

/* ==========================================================
   11. LIFECYCLE AND MOTION PREFERENCES
   ========================================================== */

function settleImmediately() {
  releaseDrag();
  stopRotation();

  state.layoutAnimation?.cancel();
  state.layoutAnimation = null;

  selectSection(selectedIndex, {
    syncHash: false,
    immediate: true,
  });
}

function setupLifecycle() {
  reducedMotion.addEventListener("change", () => {
    settleImmediately();
    updateSpinButton();
  });

  window.addEventListener("blur", () => {
    if (state.drag) {
      settleImmediately();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      /*
        Stop background animation and leave a stable selected
        section when the visitor returns.
      */
      settleImmediately();
    }
  });

  window.addEventListener("pagehide", () => {
    settleImmediately();
    cancelPanelEntries();
  });
}

/* ==========================================================
   12. INITIALIZE
   ========================================================== */

function initialize() {
  try {
    validate();
    renderProfile();
    setupTheme();
    buildNotches();

    elements.workspace.hidden = false;

    setupKeyboard();
    setupPointerControls();
    setupHashNavigation();
    setupLifecycle();

    const id = readHash();
    const index = sections.findIndex(
      (section) => section.id === id
    );

    selectedIndex = index >= 0 ? index : 0;
    updateSelectionUI();

    if (index >= 0 || reducedMotion.matches || id === "main") {
      selectSection(selectedIndex, {
        syncHash: false,
        immediate: true,
      });
    } else {
      /*
        A fresh visit shows the centered spinning selector.
        No hash is written until a section is selected.
      */
      startIdleSpin();
    }
  } catch (error) {
    document.body.classList.remove("disk-idle");
    reportError(error);
  }
}

initialize();

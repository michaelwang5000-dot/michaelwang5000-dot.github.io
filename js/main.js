import { SITE, assets } from "./data.js";

/* ==========================================================
   1. DOM AND SAFETY HELPERS
   ========================================================== */

const get = (id) => document.getElementById(id);

const elements = {
  workspace: get("workspace"),
  stage: get("disk-stage"),
  rotor: get("disk-rotor"),
  notches: get("disk-notches"),
  diskImage: get("disk-image"),
  diskTitle: get("disk-title"),
  diskNumber: get("disk-number"),
  counter: get("index-counter"),
  readout: get("selector-readout"),
  status: get("navigation-status"),
  panel: get("section-panel"),
  panelEyebrow: get("panel-eyebrow"),
  panelTitle: get("panel-title"),
  panelDescription: get("panel-description"),
  panelBody: get("panel-body"),
  error: get("site-error"),
};

function createElement(tag, className = "", text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = String(text ?? "");
  return element;
}

function setText(id, text) {
  const element = get(id);

  if (element) {
    element.textContent = String(text ?? "");
  }
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

/*
  Allow website, email, and phone links.
  Relative website paths work on both user and project Pages sites.
*/
function safeUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    const url = new URL(value, document.baseURI);
    const allowed = ["http:", "https:", "mailto:", "tel:"];

    return allowed.includes(url.protocol) ? url.href : null;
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

function showError(message) {
  if (elements.error) {
    elements.error.textContent = message;
    elements.error.hidden = false;
  }

  console.error(message);
}

/* ==========================================================
   2. SECTION REGISTRY

   A renderer receives a section and returns a DOM Node.
   No content from SITE is inserted using innerHTML.
   ========================================================== */

const sectionRegistry = new Map();

export function registerSection(type, renderFn) {
  if (typeof type !== "string" || typeof renderFn !== "function") {
    throw new TypeError(
      "registerSection requires a type name and a renderer function."
    );
  }

  sectionRegistry.set(type, renderFn);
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

    const details = [
      entry.organization,
      entry.dates,
    ].filter(Boolean).join(" · ");

    if (details) {
      card.append(createElement("p", "meta", details));
    }

    if (entry.description) {
      card.append(createElement("p", "", entry.description));
    }

    if (asArray(entry.points).length) {
      const list = createElement("ul", "experience-points");

      entry.points.forEach((point) => {
        list.append(createElement("li", "", point));
      });

      card.append(list);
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

/*
  Custom sections use a render function stored in SITE.

  Example content:
  render({ createElement }) {
    return createElement("p", "", "Custom content.");
  }

  Return DOM nodes, not HTML strings.
*/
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
  Register additional types here, before initialize() runs.

  Example:

  registerSection("quote", (section) => {
    return createElement("blockquote", "card", section.quote);
  });
*/

/* ==========================================================
   3. VALIDATION AND STATE
   ========================================================== */

let sections = [];
let selectedIndex = -1;
let displayedId = null;
let notchButtons = [];

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

const systemTheme = window.matchMedia(
  "(prefers-color-scheme: dark)"
);

const state = {
  rotation: 0,
  rotationFrame: 0,
  panelVersion: 0,
  exitAnimation: null,
  entryAnimations: new Set(),
  drag: null,
  suppressClickUntil: 0,
};

function validateSite() {
  const required = [
    "workspace",
    "stage",
    "rotor",
    "notches",
    "panel",
    "panelEyebrow",
    "panelTitle",
    "panelDescription",
    "panelBody",
  ];

  for (const key of required) {
    if (!elements[key]) {
      throw new Error(`Missing required page element: ${key}.`);
    }
  }

  sections = asArray(SITE.sections).filter(
    (section) => section.enabled === true
  );

  if (sections.length < 3 || sections.length > 12) {
    throw new Error("Enable between 3 and 12 portfolio sections.");
  }

  const ids = new Set();

  sections.forEach((section) => {
    if (
      typeof section.id !== "string" ||
      !/^[a-z][a-z0-9-]*$/.test(section.id) ||
      section.id === "home" ||
      section.id === "main" ||
      section.id === "workspace"
    ) {
      throw new Error(
        `Invalid section id: "${section.id}". Use a unique lowercase slug.`
      );
    }

    if (ids.has(section.id)) {
      throw new Error(`Duplicate section id: "${section.id}".`);
    }

    ids.add(section.id);

    if (!section.nav || !section.title) {
      throw new Error(
        `Section "${section.id}" needs nav and title values.`
      );
    }

    if (!sectionRegistry.has(section.type)) {
      throw new Error(
        `No renderer registered for type "${section.type}".`
      );
    }
  });
}

function cssToken(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function durationToken(name) {
  const value = cssToken(name);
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

function stepAngle() {
  return 360 / sections.length;
}

/* ==========================================================
   4. PROFILE, THEME, AND ASSETS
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
    const desired = sections.find(
      (section) => section.id === SITE.hero?.exploreSection
    );

    explore.href = `#${desired?.id || sections[0].id}`;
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

function updateDiskImage(theme) {
  const image = elements.diskImage;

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

  const path = preferred || alternate;

  image.hidden = true;
  image.removeAttribute("src");

  if (!path) {
    return;
  }

  const url = safeUrl(path);

  if (!url || !/^https?:/.test(url)) {
    return;
  }

  /*
    Preload before revealing. An invalid or missing file leaves
    the plain placeholder visible instead of a broken image.
  */
  const preload = new Image();

  preload.onload = () => {
    if (request !== imageRequest) {
      return;
    }

    image.src = url;
    image.hidden = false;
  };

  preload.onerror = () => {
    if (request === imageRequest) {
      image.hidden = true;
    }
  };

  preload.src = url;
}

function setupTheme() {
  const button = get("theme-toggle");
  let override = null;

  try {
    const saved = localStorage.getItem("portfolio-theme");

    if (saved === "dark" || saved === "light") {
      override = saved;
    }
  } catch {
    // Storage is optional.
  }

  function applyTheme() {
    const theme = override ||
      (systemTheme.matches ? "dark" : "light");

    if (override) {
      document.documentElement.dataset.theme = override;
    } else {
      delete document.documentElement.dataset.theme;
    }

    if (button) {
      button.setAttribute(
        "aria-pressed",
        String(theme === "dark")
      );
    }

    updateDiskImage(theme);
  }

  applyTheme();

  if (button) {
    button.hidden = false;

    button.addEventListener("click", () => {
      const current = override ||
        (systemTheme.matches ? "dark" : "light");

      override = current === "dark" ? "light" : "dark";

      try {
        localStorage.setItem("portfolio-theme", override);
      } catch {
        // Theme switching works without storage.
      }

      applyTheme();
    });
  }

  systemTheme.addEventListener("change", () => {
    if (!override) {
      applyTheme();
    }
  });
}

/* ==========================================================
   5. PANEL RENDERING AND INTERRUPTIBLE TRANSITIONS

   Web Animations reads the CSS timing tokens.

   A version number prevents stale asynchronous transitions
   from rendering old content after a newer selection.
   ========================================================== */

function buildSectionContent(section) {
  try {
    const renderer = sectionRegistry.get(section.type);
    const content = renderer(section);

    if (!(content instanceof Node)) {
      throw new TypeError("A section renderer must return a DOM Node.");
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

function cancelEntryAnimations() {
  state.entryAnimations.forEach((animation) => {
    animation.cancel();
  });

  state.entryAnimations.clear();
}

function cancelExitPreservingPosition() {
  const animation = state.exitAnimation;

  if (!animation) {
    return;
  }

  const style = getComputedStyle(elements.panel);
  const opacity = style.opacity;
  const transform = style.transform;

  animation.cancel();
  state.exitAnimation = null;

  elements.panel.style.opacity = opacity;
  elements.panel.style.transform = transform;
}

function resetPanelStyles() {
  elements.panel.style.removeProperty("opacity");
  elements.panel.style.removeProperty("transform");
}

function animateEntryElement(element, delay) {
  if (typeof element.animate !== "function") {
    return;
  }

  const frames = reducedMotion.matches
    ? [
        { opacity: 0 },
        { opacity: 1 },
      ]
    : [
        { opacity: 0, transform: "translateY(18px)" },
        { opacity: 1, transform: "translateY(0)" },
      ];

  const animation = element.animate(frames, {
    duration: durationToken("--duration-in"),
    delay: reducedMotion.matches ? 0 : delay,
    easing: cssToken("--ease-out"),
    fill: "both",
  });

  state.entryAnimations.add(animation);

  animation.finished.then(() => {
    state.entryAnimations.delete(animation);
    animation.cancel();
  }).catch(() => {
    state.entryAnimations.delete(animation);
  });
}

function commitPanel(section, animate) {
  /*
    If focus was inside replaced content, move it to the
    persistent panel wrapper before removing the old nodes.
  */
  const active = document.activeElement;

  if (
    active &&
    active !== elements.panel &&
    elements.panel.contains(active)
  ) {
    elements.panel.focus({ preventScroll: true });
  }

  cancelEntryAnimations();
  resetPanelStyles();

  elements.panelEyebrow.textContent = section.eyebrow || "";
  elements.panelEyebrow.hidden = !section.eyebrow;

  elements.panelTitle.textContent = section.title;

  elements.panelDescription.textContent = section.description || "";
  elements.panelDescription.hidden = !section.description;

  elements.panelBody.replaceChildren(
    buildSectionContent(section)
  );

  displayedId = section.id;
  elements.panel.dataset.section = section.id;

  /*
    Animate top-level cards/rows instead of nested descendants,
    avoiding compounded fades and transforms.
  */
  const root = elements.panelBody.firstElementChild;
  let items = [];

  if (root) {
    if (
      root.matches(".stack, .grid, .keyvalue-list") &&
      root.children.length
    ) {
      items = [...root.children];
    } else {
      items = [root];
    }
  }

  items.forEach((item, index) => {
    item.setAttribute("data-panel-item", "");
    item.style.setProperty("--item-index", String(index));
  });

  if (animate) {
    const heading = elements.panel.querySelector(".panel-heading");

    if (heading) {
      animateEntryElement(heading, 0);
    }

    const stagger = durationToken("--duration-stagger");

    items.forEach((item, index) => {
      animateEntryElement(item, (index + 1) * stagger);
    });
  }

  elements.panel.setAttribute("aria-busy", "false");

  if (elements.status) {
    elements.status.textContent = `${section.title} section selected.`;
  }
}

async function showPanel(section, immediate = false) {
  const version = ++state.panelVersion;

  cancelExitPreservingPosition();

  if (
    immediate ||
    !displayedId ||
    typeof elements.panel.animate !== "function"
  ) {
    commitPanel(section, !immediate);
    return;
  }

  elements.panel.setAttribute("aria-busy", "true");

  const computed = getComputedStyle(elements.panel);

  const frames = reducedMotion.matches
    ? [
        { opacity: computed.opacity },
        { opacity: 0 },
      ]
    : [
        {
          opacity: computed.opacity,
          transform: computed.transform,
        },
        {
          opacity: 0,
          transform: "translateY(-12px)",
        },
      ];

  const animation = elements.panel.animate(frames, {
    duration: durationToken("--duration-out"),
    easing: cssToken("--ease-in-out"),
    fill: "both",
  });

  state.exitAnimation = animation;

  try {
    await animation.finished;
  } catch {
    // A newer section selection interrupted this exit.
    return;
  }

  if (version !== state.panelVersion) {
    return;
  }

  state.exitAnimation = null;
  animation.cancel();

  commitPanel(section, true);
}

/* ==========================================================
   6. ROTATION

   The current angle is stored continuously, not rounded.
   Interrupting a spin starts the next spin from that angle.

   CSS's cubic-bezier ease-out is evaluated for requestAnimationFrame
   so drag, inertia, snapping, and programmatic spin share one state.
   ========================================================== */

function setRotation(angle) {
  state.rotation = angle;

  elements.stage.style.setProperty(
    "--rotation",
    `${angle}deg`
  );
}

function stopRotation() {
  if (state.rotationFrame) {
    cancelAnimationFrame(state.rotationFrame);
    state.rotationFrame = 0;
  }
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

  for (let i = 0; i < 14; i += 1) {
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

function rotationEasing(progress) {
  const values = cssToken("--ease-out").match(
    /-?\d*\.?\d+/g
  );

  if (!values || values.length !== 4) {
    return progress;
  }

  return cubicBezier(progress, ...values.map(Number));
}

function rotateToSection(index, immediate = false) {
  stopRotation();

  const canonicalTarget = -index * stepAngle();

  const target = state.rotation +
    shortestDelta(state.rotation, canonicalTarget);

  const duration = durationToken("--duration-spin");

  if (
    immediate ||
    reducedMotion.matches ||
    duration <= 0 ||
    Math.abs(target - state.rotation) < 0.01
  ) {
    setRotation(target);
    return;
  }

  const start = state.rotation;
  const startTime = performance.now();

  function frame(now) {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = rotationEasing(progress);

    setRotation(start + (target - start) * eased);

    if (progress < 1) {
      state.rotationFrame = requestAnimationFrame(frame);
    } else {
      state.rotationFrame = 0;
      setRotation(target);
    }
  }

  state.rotationFrame = requestAnimationFrame(frame);
}

/* ==========================================================
   7. SELECTION, NOTCHES, AND HASH SYNC
   ========================================================== */

function updateSelectionUI() {
  const section = sections[selectedIndex];
  const number = String(selectedIndex + 1).padStart(2, "0");
  const total = String(sections.length).padStart(2, "0");

  if (elements.diskTitle) {
    elements.diskTitle.textContent = section.nav;
  }

  if (elements.diskNumber) {
    elements.diskNumber.textContent = `${number} / ${total}`;
  }

  if (elements.counter) {
    elements.counter.textContent = `${number} / ${total}`;
  }

  if (elements.readout) {
    elements.readout.textContent = section.nav;
  }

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

function updateHash(id, replace = false) {
  const url = new URL(window.location.href);
  url.hash = id;

  if (window.location.hash === url.hash) {
    return;
  }

  try {
    const method = replace ? "replaceState" : "pushState";
    history[method](null, "", url);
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

  index = modulo(index, sections.length);

  if (state.drag) {
    releaseDrag();
  }

  const changed = selectedIndex !== index;
  selectedIndex = index;

  updateSelectionUI();
  rotateToSection(index, immediate);

  if (syncHash) {
    updateHash(sections[index].id);
  }

  if (changed || !displayedId) {
    void showPanel(sections[index], immediate);
  }

  if (focusNotch) {
    notchButtons[index]?.focus({ preventScroll: true });
  }
}

function buildNotches() {
  elements.notches.replaceChildren();

  notchButtons = sections.map((section, index) => {
    const button = createElement("button", "disk-notch");

    button.type = "button";
    button.dataset.index = String(index);

    button.style.setProperty(
      "--angle",
      `${index * stepAngle()}deg`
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
      /*
        Keyboard-generated clicks have detail === 0.
        Keep those available after a pointer drag.
      */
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
}

function hashId() {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return "";
  }
}

function synchronizeFromHash() {
  const id = hashId();
  const index = sections.findIndex((section) => section.id === id);

  if (index >= 0) {
    selectSection(index, { syncHash: false });
    return;
  }

  /*
    Home and the skip-link hash are not portfolio sections.
    They retain the current selected section.
  */
  if (!id || id === "home" || id === "main") {
    return;
  }

  // Invalid or disabled section hashes fall back to the first section.
  selectSection(0, { syncHash: false });
  updateHash(sections[0].id, true);
}

function setupHashNavigation() {
  window.addEventListener("hashchange", synchronizeFromHash);
  window.addEventListener("popstate", synchronizeFromHash);

  /*
    Handle internal section links without native anchor scrolling.
    The dynamic panel has a persistent id, not the section slug.
  */
  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const anchor = target.closest('a[href^="#"]');

    if (!anchor || anchor.hasAttribute("download")) {
      return;
    }

    const href = anchor.getAttribute("href");

    let id;

    try {
      id = decodeURIComponent(href.slice(1));
    } catch {
      return;
    }

    const index = sections.findIndex((section) => section.id === id);

    if (index < 0) {
      return;
    }

    event.preventDefault();
    selectSection(index);

    const scrollTarget = anchor.id === "explore-link"
      ? elements.workspace
      : null;

    if (scrollTarget) {
      scrollTarget.scrollIntoView({
        behavior: reducedMotion.matches ? "auto" : "smooth",
        block: "start",
      });
    }
  });
}

/* ==========================================================
   8. KEYBOARD CONTROLS

   All notch buttons remain reachable with Tab.
   Arrow keys work on the stage and on any notch.
   ========================================================== */

function setupKeyboard() {
  elements.stage.addEventListener("keydown", (event) => {
    let next = selectedIndex;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next += 1;
        break;

      case "ArrowLeft":
      case "ArrowUp":
        next -= 1;
        break;

      case "Home":
        next = 0;
        break;

      case "End":
        next = sections.length - 1;
        break;

      default:
        return;
    }

    event.preventDefault();

    selectSection(next, {
      focusNotch: event.target !== elements.stage,
    });
  });
}

/* ==========================================================
   9. POINTER DRAG, SWIPE, INERTIA, AND SNAP

   Mouse / pen: angular dragging around the disk center.
   Touch: horizontal swipe, preserving vertical page scrolling.

   Inertia is time-based and exponentially decays without bounce.
   Reduced motion skips visible drag rotation and inertia.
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
    // Capture may already have been released by the browser.
  }

  return drag;
}

function nearestSection() {
  return modulo(
    Math.round(-state.rotation / stepAngle()),
    sections.length
  );
}

function snapToNearest() {
  selectSection(nearestSection());
}

function startInertia(velocity) {
  stopRotation();

  if (
    reducedMotion.matches ||
    Math.abs(velocity) < 0.015
  ) {
    snapToNearest();
    return;
  }

  let previousTime = performance.now();
  const started = previousTime;

  /*
    Degrees per millisecond.
    Clamp extreme pointer samples to a predictable speed.
  */
  let speed = Math.max(-0.75, Math.min(0.75, velocity));
  const decayTime = 150;

  function frame(now) {
    const elapsed = Math.max(0, now - previousTime);
    previousTime = now;

    const decay = Math.exp(-elapsed / decayTime);
    const movement = speed * decayTime * (1 - decay);

    setRotation(state.rotation + movement);
    speed *= decay;

    if (
      Math.abs(speed) < 0.015 ||
      now - started > 900
    ) {
      state.rotationFrame = 0;
      snapToNearest();
      return;
    }

    state.rotationFrame = requestAnimationFrame(frame);
  }

  state.rotationFrame = requestAnimationFrame(frame);
}

function setupPointerControls() {
  elements.stage.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || state.drag) {
      return;
    }

    stopRotation();

    const stageRect = elements.stage.getBoundingClientRect();
    const rotorRect = elements.rotor.getBoundingClientRect();

    const center = {
      x: rotorRect.left,
      y: rotorRect.top,
    };

    elements.stage.focus({ preventScroll: true });

    state.drag = {
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastAngle: pointerAngle(event, center),
      lastTime: performance.now(),
      center,
      movement: 0,
      velocity: 0,
      intent: event.pointerType === "touch" ? null : "horizontal",
      virtualRotation: state.rotation,
      width: stageRect.width,
      moved: false,
    };

    /*
      Delay touch capture until horizontal intent is established.
      Mouse capture also keeps dragging active outside the disk.
    */
    if (event.pointerType !== "touch") {
      try {
        elements.stage.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is an enhancement.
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

    if (drag.intent === null) {
      if (Math.hypot(totalX, totalY) < 8) {
        return;
      }

      if (Math.abs(totalY) > Math.abs(totalX)) {
        releaseDrag();
        rotateToSection(selectedIndex);
        return;
      }

      drag.intent = "horizontal";

      try {
        elements.stage.setPointerCapture(event.pointerId);
      } catch {
        // Continue within the stage if capture is unavailable.
      }
    }

    const now = performance.now();
    const elapsed = Math.max(1, now - drag.lastTime);

    let delta;

    if (drag.pointerType === "touch") {
      delta = (event.clientX - drag.lastX) *
        (180 / Math.max(240, drag.width));
    } else {
      const angle = pointerAngle(event, drag.center);

      const radius = Math.hypot(
        event.clientX - drag.center.x,
        event.clientY - drag.center.y
      );

      /*
        Near the exact center, angular coordinates are unstable.
        Use horizontal movement there instead.
      */
      delta = radius < 35
        ? (event.clientX - drag.lastX) * 0.6
        : shortestDelta(drag.lastAngle, angle);

      drag.lastAngle = angle;
    }

    drag.virtualRotation += delta;
    drag.movement += delta;

    const sampleVelocity = delta / elapsed;
    drag.velocity = drag.velocity * 0.65 + sampleVelocity * 0.35;

    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastTime = now;

    if (Math.hypot(totalX, totalY) > 7) {
      drag.moved = true;
      elements.stage.classList.add("is-dragging");
    }

    if (drag.moved) {
      if (event.cancelable) {
        event.preventDefault();
      }

      if (!reducedMotion.matches) {
        setRotation(drag.virtualRotation);
      }
    }
  }, { passive: false });

  function finishPointer(event, cancelled) {
    if (
      !state.drag ||
      state.drag.pointerId !== event.pointerId
    ) {
      return;
    }

    const drag = releaseDrag();

    if (cancelled) {
      rotateToSection(selectedIndex);
      return;
    }

    if (!drag.moved) {
      rotateToSection(selectedIndex);
      return;
    }

    state.suppressClickUntil = performance.now() + 400;

    if (reducedMotion.matches) {
      /*
        Select a nearby section without showing rotation.
        A short swipe still moves at least one section.
      */
      let steps = Math.round(-drag.movement / stepAngle());

      if (steps === 0) {
        steps = drag.movement > 0 ? -1 : 1;
      }

      selectSection(selectedIndex + steps, { immediate: false });
      return;
    }

    const stale = performance.now() - drag.lastTime > 100;
    startInertia(stale ? 0 : drag.velocity);
  }

  elements.stage.addEventListener("pointerup", (event) => {
    finishPointer(event, false);
  });

  elements.stage.addEventListener("pointercancel", (event) => {
    finishPointer(event, true);
  });

  elements.stage.addEventListener("lostpointercapture", (event) => {
    if (
      state.drag &&
      state.drag.pointerId === event.pointerId
    ) {
      releaseDrag();
      rotateToSection(selectedIndex);
    }
  });

  /*
    A pointer may leave before capture starts, particularly
    while touch intent is being determined.
  */
  window.addEventListener("pointerup", (event) => {
    finishPointer(event, false);
  });

  window.addEventListener("pointercancel", (event) => {
    finishPointer(event, true);
  });
}

/* ==========================================================
   10. MOTION PREFERENCE AND PAGE LIFECYCLE
   ========================================================== */

function setupLifecycle() {
  reducedMotion.addEventListener("change", () => {
    releaseDrag();
    stopRotation();

    /*
      Recommit the selected panel immediately, cancelling any
      pending exit or stagger if the preference changes.
    */
    state.panelVersion += 1;
    cancelExitPreservingPosition();
    cancelEntryAnimations();

    if (selectedIndex >= 0) {
      rotateToSection(selectedIndex, true);
      commitPanel(sections[selectedIndex], false);
    }
  });

  window.addEventListener("blur", () => {
    if (state.drag) {
      releaseDrag();
      rotateToSection(selectedIndex);
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      releaseDrag();
      stopRotation();

      if (selectedIndex >= 0) {
        rotateToSection(selectedIndex, true);
      }
    }
  });

  window.addEventListener("pagehide", () => {
    releaseDrag();
    stopRotation();

    state.panelVersion += 1;
    cancelExitPreservingPosition();
    cancelEntryAnimations();

    if (selectedIndex >= 0) {
      commitPanel(sections[selectedIndex], false);
    }
  });
}

/* ==========================================================
   11. INITIALIZE
   ========================================================== */

function initialize() {
  try {
    validateSite();
    renderProfile();
    setupTheme();
    buildNotches();

    elements.workspace.hidden = false;

    const requestedId = hashId();
    const requestedIndex = sections.findIndex(
      (section) => section.id === requestedId
    );

    const initialIndex = requestedIndex >= 0 ? requestedIndex : 0;

    selectSection(initialIndex, {
      syncHash: false,
      immediate: true,
    });

    /*
      Preserve #home and #main, but normalize an invalid section
      hash and give a hash-less first visit a useful section URL.
    */
    if (
      !requestedId ||
      (
        requestedIndex < 0 &&
        requestedId !== "home" &&
        requestedId !== "main"
      )
    ) {
      updateHash(sections[initialIndex].id, true);
    }

    setupKeyboard();
    setupPointerControls();
    setupHashNavigation();
    setupLifecycle();
  } catch (error) {
    if (elements.workspace) {
      elements.workspace.hidden = false;
    }

    showError(
      `The portfolio could not start: ${error.message}`
    );
  }
}

initialize();

import { SITE, assets } from "./data.js";

/* ==========================================================
   1. HELPERS AND PAGE ELEMENTS
   ========================================================== */

const get = (id) => document.getElementById(id);
const array = (value) => Array.isArray(value) ? value : [];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const modulo = (value, divisor) => ((value % divisor) + divisor) % divisor;

function shortestDelta(from, to) {
  return modulo(to - from + 180, 360) - 180;
}

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

const systemTheme = window.matchMedia(
  "(prefers-color-scheme: dark)"
);

const UI = {
  receiver: get("receiver"),
  rotor: get("disk-rotor"),
  surface: get("disk-surface"),
  image: get("disk-image"),
  logo: get("brand-logo"),
  signal: get("signal-field"),
  layers: get("signal-layers"),
  range: get("tuning-range"),
  marker: get("tuning-marker"),
  stations: get("station-list"),
  readout: get("station-readout"),
  spin: get("spin-toggle"),
  tune: get("open-station"),
  dialog: get("folder-dialog"),
  frame: document.querySelector(".folder-frame"),
  sheet: get("folder-sheet"),
  title: get("folder-title"),
  body: get("folder-body"),
  close: get("folder-close"),
  closeBottom: get("folder-close-bottom"),
};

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

function safeUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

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

  array(values).forEach((value) => {
    list.append(createElement("li", "", value));
  });

  return list;
}

function token(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function numberToken(name, fallback = 0) {
  const value = parseFloat(token(name));
  return Number.isFinite(value) ? value : fallback;
}

function duration(name) {
  const value = token(name);
  const number = parseFloat(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return value.endsWith("ms") ? number : number * 1000;
}

function announce(message) {
  setText("navigation-status", message);
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

/* Integral of smoothstep from zero to t. */
function integratedSmoothstep(t) {
  return t ** 3 - 0.5 * t ** 4;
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

  array(section.paragraphs).forEach((text) => {
    card.append(createElement("p", "", text));
  });

  return card;
});

registerSection("entries", (section) => {
  const stack = createElement("div", "stack");

  array(section.entries).forEach((entry) => {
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

    if (array(entry.points).length) {
      const list = createElement("ul", "experience-points");

      entry.points.forEach((text) => {
        list.append(createElement("li", "", text));
      });

      card.append(list);
    }

    stack.append(card);
  });

  return stack;
});

registerSection("projects", (section) => {
  const grid = createElement("div", "grid");

  array(section.projects).forEach((project) => {
    const card = createElement(
      "article",
      "card card-lift project-card"
    );

    card.append(
      createElement("h3", "", project.title),
      createElement("p", "", project.description)
    );

    if (array(project.tags).length) {
      card.append(createTags(project.tags));
    }

    const links = createElement("div", "project-links");

    array(project.links).forEach((link) => {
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

  array(section.items).forEach((item) => {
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

  array(section.links).forEach((link) => {
    const anchor = createLink(
      link,
      link.primary ? "button button-primary" : "button"
    );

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
      createElement("p", "", "Add a custom render function.")
    );

    return wrapper;
  }

  const content = section.render({
    createElement,
    createLink,
    createTags,
  });

  if (!(content instanceof Node)) {
    throw new TypeError("Custom renderers must return a DOM Node.");
  }

  wrapper.append(content);
  return wrapper;
});

/* Register additional section types above initialize(). */

/* ==========================================================
   3. STATE AND VALIDATION
   ========================================================== */

let sections = [];
let stationButtons = [];

const state = {
  // Fractional position: the red bar does not snap.
  position: 0,

  // Nearest highlighted section.
  preview: 0,

  // Last opened section.
  active: null,

  pendingIndex: null,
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
    "receiver",
    "rotor",
    "surface",
    "signal",
    "layers",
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
      throw new Error(`Missing page element: ${key}.`);
    }
  });

  if (typeof UI.dialog.showModal !== "function") {
    throw new Error("Use a browser with native dialog support.");
  }

  sections = array(SITE.sections).filter(
    (section) => section.enabled === true
  );

  if (sections.length < 3 || sections.length > 12) {
    throw new Error("Enable between 3 and 12 sections.");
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

    if (
      !section.nav ||
      !section.title ||
      !registry.has(section.type)
    ) {
      throw new Error(`Check the labels and type for "${section.id}".`);
    }

    ids.add(section.id);
  });
}

function normalizeIndex(value) {
  return clamp(
    Math.round(Number(value) || 0),
    0,
    sections.length - 1
  );
}

/* ==========================================================
   4. PROFILE AND LIVE YEAR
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

  // Updated instructions for the new browse-then-commit interaction.
  setText(
    "radio-help",
    "Drag the red bar to browse sections, then press Tune in."
  );

  setText(
    "folder-close-bottom",
    SITE.folder?.returnButton || "Return to tuner"
  );

  const band = document.querySelector(".radio-band");

  if (band) {
    band.textContent = SITE.receiver?.band || "FM / INDEX";
  }

  const action = document.querySelector(".folder-tab-action");

  if (action) {
    action.textContent = SITE.folder?.closeAction || "Tuck away";
  }

  const footer = document.querySelector(
    ".folder-footer .instrument-label"
  );

  if (footer) {
    footer.textContent =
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
    const section = sections.find(
      (item) => item.id === SITE.hero?.exploreSection
    );

    explore.href = `#${section?.id || sections[0].id}`;
  }

  const resume = get("resume-link");
  const resumeUrl = safeUrl(SITE.hero?.resumeUrl);

  if (resume) {
    resume.hidden = !resumeUrl;

    if (resumeUrl) {
      resume.href = resumeUrl;
    }
  }

  const back = document.querySelector(".site-footer a");

  if (back && SITE.footer?.backToTop) {
    back.textContent = SITE.footer.backToTop;
  }

  updateYear();
}

/* ==========================================================
   5. ASSETS AND THEME
   One disk image only. No motion trails.
   ========================================================== */

let diskImageRequest = 0;

function loadDisk(path) {
  if (!UI.image) {
    return;
  }

  const request = ++diskImageRequest;

  UI.surface.classList.remove("has-image");
  UI.image.hidden = true;
  UI.image.removeAttribute("src");

  const url = safeUrl(path);

  if (!url || !/^https?:/.test(url)) {
    return;
  }

  const preload = new Image();

  preload.onload = () => {
    if (request !== diskImageRequest) {
      return;
    }

    UI.image.src = url;
    UI.image.hidden = false;
    UI.surface.classList.add("has-image");
  };

  preload.onerror = () => {
    if (request === diskImageRequest) {
      UI.image.hidden = true;
      UI.surface.classList.remove("has-image");
    }
  };

  preload.src = url;
}

function loadLogo() {
  if (!UI.logo) {
    return;
  }

  const slot = UI.logo.closest(".brand-logo-slot");
  const url = safeUrl(assets.logo);

  if (!slot || !url || !/^https?:/.test(url)) {
    return;
  }

  UI.logo.onload = () => {
    UI.logo.hidden = false;
    slot.classList.add("has-logo");
  };

  UI.logo.onerror = () => {
    UI.logo.hidden = true;
    slot.classList.remove("has-logo");
  };

  UI.logo.src = url;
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
    // Saving the preference is optional.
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

    loadDisk(
      theme === "dark"
        ? assets.diskDark || assets.diskLight
        : assets.diskLight || assets.diskDark
    );
  }

  apply();
  loadLogo();

  if (button) {
    button.hidden = false;

    button.addEventListener("click", () => {
      const current = override ||
        (systemTheme.matches ? "dark" : "light");

      override = current === "dark" ? "light" : "dark";

      try {
        localStorage.setItem("portfolio-theme", override);
      } catch {
        // Theme switching still works.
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
   6. SIGNAL MODULE
   Chaotic overlapping layers, synchronized with disk speed.
   ========================================================== */

const Signal = {
  layers: [],

  build() {
    const layerCount = clamp(
      Math.round(numberToken("--signal-layer-count", 3)),
      1,
      5
    );

    const sampleCount = clamp(
      Math.round(numberToken("--signal-sample-count", 97)),
      24,
      140
    );

    UI.layers.replaceChildren();
    this.layers = [];

    for (let layerIndex = 0; layerIndex < layerCount; layerIndex += 1) {
      const layer = createElement("div", "signal-layer");
      const bars = [];

      for (let sample = 0; sample < sampleCount; sample += 1) {
        const bar = createElement("span", "signal-bar");
        bars.push(bar);
        layer.append(bar);
      }

      this.layers.push(bars);
      UI.layers.append(layer);
    }
  },

  render(time, intensity) {
    UI.signal.style.opacity = String(intensity * 0.72);

    if (intensity <= 0) {
      return;
    }

    const t = time / 1000;

    this.layers.forEach((bars, layer) => {
      const phase = layer * 2.13;
      const strength = 1 / (1 + layer * 0.55);

      bars.forEach((bar, index) => {
        const x = index / Math.max(1, bars.length - 1);

        const carrier =
          Math.sin(x * 117 + t * (7.3 + layer)) * 0.38 +
          Math.sin(x * 243 - t * (11.1 + layer * 0.7)) * 0.26 +
          Math.sin(x * 61 + t * 4.7 + phase) * 0.22 +
          Math.sin(x * 389 - t * 6.1 + phase) * 0.14;

        const envelope =
          0.18 +
          0.82 * Math.abs(
            Math.sin(x * 13.7 - t * 1.3 + phase) *
            Math.cos(x * 6.1 + t * 0.83)
          );

        const amplitude = clamp(
          Math.abs(carrier) * envelope * 1.65,
          0.025,
          1
        );

        bar.style.transform =
          `scaleY(${amplitude * intensity * strength})`;

        bar.style.opacity = String(
          intensity * strength * (0.25 + amplitude * 0.65)
        );
      });
    });
  },

  clear() {
    UI.signal.style.opacity = "0";

    this.layers.forEach((bars) => {
      bars.forEach((bar) => {
        bar.style.transform = "scaleY(0)";
        bar.style.opacity = "0";
      });
    });
  },
};

/* ==========================================================
   7. EASING HELPER
   Reads the CSS cubic-bezier token.
   ========================================================== */

function bezierEasing(name) {
  const values = token(name).match(/-?\d*\.?\d+/g)?.map(Number);

  if (!values || values.length !== 4) {
    return (t) => t;
  }

  const [x1, y1, x2, y2] = values;

  function coordinate(t, a, b) {
    return (
      3 * (1 - t) ** 2 * t * a +
      3 * (1 - t) * t * t * b +
      t ** 3
    );
  }

  return (progress) => {
    if (progress <= 0) {
      return 0;
    }

    if (progress >= 1) {
      return 1;
    }

    let low = 0;
    let high = 1;

    for (let i = 0; i < 18; i += 1) {
      const middle = (low + high) / 2;

      if (coordinate(middle, x1, x2) < progress) {
        low = middle;
      } else {
        high = middle;
      }
    }

    return coordinate((low + high) / 2, y1, y2);
  };
}

/* ==========================================================
   8. SHARED MOTION ENGINE

   Startup:
     Smoothstep acceleration with continuous velocity.

   Braking:
     Velocity = startingVelocity × (1 - smoothstep(t)).
     Deceleration begins and ends gently.
     The integrated curve lands on the exact section angle.

   Completion:
     Runs only after rotation and signal settling finish.
   ========================================================== */

const Motion = {
  angle: 0,
  velocity: 0,
  intensity: 0,
  frame: 0,
  task: null,
  mode: "paused",
  completion: null,

  maxSpeed() {
    return Math.max(
      0,
      numberToken("--idle-spin-speed", 2700)
    ) / 1000;
  },

  paint(time) {
    UI.rotor.style.transform = `rotate(${this.angle}deg)`;
    Signal.render(time, this.intensity);
  },

  interrupt() {
    if (this.frame) {
      cancelAnimationFrame(this.frame);
    }

    this.frame = 0;
    this.task = null;
    this.completion = null;
  },

  stopImmediately() {
    this.interrupt();
    this.velocity = 0;
    this.intensity = 0;
    this.mode = "paused";

    this.paint(performance.now());
    Signal.clear();
    updateSpinControl();
  },

  run(task, mode, completion = null) {
    this.interrupt();

    this.task = task;
    this.mode = mode;
    this.completion = completion;

    const started = performance.now();
    let previousTime = started;
    let settleStart = null;
    let settleIntensity = 0;

    updateSpinControl();

    const tick = (now) => {
      const elapsed = now - started;
      const dt = Math.min(64, Math.max(0, now - previousTime));
      previousTime = now;

      if (this.task) {
        const result = this.task(elapsed);

        this.angle = result.angle;
        this.velocity = result.velocity;

        const targetIntensity = Math.sqrt(
          clamp(
            Math.abs(this.velocity) /
              Math.max(0.001, this.maxSpeed()),
            0,
            1
          )
        );

        this.intensity +=
          (targetIntensity - this.intensity) *
          (1 - Math.exp(-dt / 90));

        if (result.done) {
          this.task = null;
          this.velocity = 0;
          settleStart = now;
          settleIntensity = this.intensity;
        }
      }

      if (!this.task) {
        const settleDuration = duration("--duration-signal-settle");

        const progress = settleDuration > 0
          ? clamp((now - settleStart) / settleDuration, 0, 1)
          : 1;

        this.intensity =
          settleIntensity * (1 - smoothstep(progress));

        if (progress >= 1) {
          this.intensity = 0;
          this.mode = "paused";
          this.frame = 0;

          this.paint(now);
          Signal.clear();
          updateSpinControl();

          const callback = this.completion;
          this.completion = null;
          callback?.();
          return;
        }
      }

      this.paint(now);
      this.frame = requestAnimationFrame(tick);
    };

    this.frame = requestAnimationFrame(tick);
  },

  start() {
    if (reducedMotion.matches || document.hidden) {
      this.stopImmediately();
      return;
    }

    const startAngle = this.angle;
    const startSpeed = this.velocity;
    const targetSpeed = this.maxSpeed();
    const rampDuration = Math.max(1, duration("--duration-startup"));
    const difference = targetSpeed - startSpeed;

    this.run((elapsed) => {
      const t = clamp(elapsed / rampDuration, 0, 1);

      const rampTravel =
        startSpeed * Math.min(elapsed, rampDuration) +
        difference * rampDuration * integratedSmoothstep(t);

      const extraTravel =
        targetSpeed * Math.max(0, elapsed - rampDuration);

      return {
        angle: startAngle + rampTravel + extraTravel,
        velocity: startSpeed + difference * smoothstep(t),
        done: false,
      };
    }, "spinning");

    setText("receiver-status", "Standby / Spinning");
  },

  pause() {
    const startAngle = this.angle;
    const startSpeed = this.velocity;
    const total = Math.max(1, duration("--duration-pause"));

    if (reducedMotion.matches || Math.abs(startSpeed) < 0.001) {
      this.stopImmediately();
      setText("receiver-status", "Paused");
      return;
    }

    this.run((elapsed) => {
      const t = clamp(elapsed / total, 0, 1);

      return {
        angle:
          startAngle +
          startSpeed * total * (t - integratedSmoothstep(t)),
        velocity: startSpeed * (1 - smoothstep(t)),
        done: t >= 1,
      };
    }, "pausing", () => {
      setText("receiver-status", "Paused");
    });
  },

  land(index, completion, immediate = false) {
    const startAngle = this.angle;
    const startSpeed = this.velocity;
    const canonical = -index * 360 / sections.length;

    if (immediate || reducedMotion.matches) {
      this.stopImmediately();

      this.angle += shortestDelta(this.angle, canonical);
      this.paint(performance.now());

      completion();
      return;
    }

    if (Math.abs(startSpeed) > 0.03) {
      const direction = Math.sign(startSpeed);
      const speed = Math.abs(startSpeed);

      let distance = direction > 0
        ? modulo(canonical - startAngle, 360)
        : modulo(startAngle - canonical, 360);

      /*
        The integrated braking curve travels speed × duration / 2.

        Add complete turns to reach the selected angle without
        reversing or changing speed abruptly.
      */
      const minimumDistance =
        speed * duration("--duration-brake") / 2;

      if (distance < minimumDistance) {
        distance += Math.ceil(
          (minimumDistance - distance) / 360
        ) * 360;
      }

      distance = Math.max(distance, 1);
      const total = 2 * distance / speed;
      const target = startAngle + direction * distance;

      this.run((elapsed) => {
        const t = clamp(elapsed / total, 0, 1);

        return {
          angle: t >= 1
            ? target
            : startAngle +
              startSpeed * total *
              (t - integratedSmoothstep(t)),

          velocity: startSpeed * (1 - smoothstep(t)),
          done: t >= 1,
        };
      }, "braking", completion);

      return;
    }

    /*
      If the disk is already nearly stationary, use a
      shortest-path ease-in-out section movement.
    */
    const delta = shortestDelta(startAngle, canonical);
    const total = Math.max(1, duration("--duration-spin"));
    const ease = bezierEasing("--ease-in-out");

    this.run((elapsed) => {
      const t = clamp(elapsed / total, 0, 1);
      const low = Math.max(0, t - 0.001);
      const high = Math.min(1, t + 0.001);

      const velocity = t > 0 && t < 1
        ? delta * (ease(high) - ease(low)) /
          (total * (high - low))
        : 0;

      return {
        angle: startAngle + delta * ease(t),
        velocity,
        done: t >= 1,
      };
    }, "landing", completion);
  },
};

function updateSpinControl() {
  UI.spin.hidden = reducedMotion.matches;

  UI.spin.textContent = Motion.mode === "spinning"
    ? "Pause disk"
    : "Spin disk";
}

/* ==========================================================
   9. FREE-MOVING RADIO TUNER

   state.position: exact fractional marker position.
   state.preview: nearest highlighted section.

   Dragging does not round the marker position.
   Tune in does not move the marker to a station center.
   ========================================================== */

function buildRadio() {
  const tickContainer = get("scale-ticks");

  if (tickContainer) {
    const count = Math.max(60, (sections.length - 1) * 12);
    const ticks = [];

    for (let i = 0; i <= count; i += 1) {
      ticks.push(
        createElement(
          "span",
          i % 6 === 0 ? "scale-tick is-major" : "scale-tick"
        )
      );
    }

    tickContainer.replaceChildren(...ticks);
  }

  const frequencyRow = document.querySelector(".frequency-row");

  if (frequencyRow) {
    const suppliedMin = Number(SITE.receiver?.frequencyMin);
    const suppliedMax = Number(SITE.receiver?.frequencyMax);

    const min = Number.isFinite(suppliedMin) ? suppliedMin : 88;
    const max = Number.isFinite(suppliedMax) ? suppliedMax : 108;

    frequencyRow.replaceChildren(
      ...Array.from({ length: 6 }, (_, i) => {
        const frequency = min + (max - min) * i / 5;
        return createElement("span", "", Math.round(frequency));
      })
    );
  }

  UI.range.max = String(sections.length - 1);
  UI.range.step = "0.001";

  stationButtons = sections.map((section, index) => {
    const button = createElement(
      "button",
      "station-button",
      section.nav
    );

    button.type = "button";

    button.setAttribute(
      "aria-label",
      `Browse ${section.nav}. Press Tune in to open its folder.`
    );

    button.addEventListener("click", () => {
      cancelPendingTune();
      browsePosition(index, true);
    });

    return button;
  });

  UI.stations.replaceChildren(...stationButtons);
}

function moveMarker(animate = false) {
  const track = UI.marker.parentElement;

  if (!track) {
    return;
  }

  const width = Math.max(
    0,
    track.clientWidth - UI.marker.offsetWidth
  );

  const target =
    `translateX(${width * state.position / (sections.length - 1)}px)`;

  const current = getComputedStyle(UI.marker).transform;

  state.markerAnimation?.cancel();
  state.markerAnimation = null;

  UI.marker.style.transform = target;

  /*
    Direct dragging updates immediately.
    Only clicking a station label animates the bar.
  */
  if (
    !animate ||
    reducedMotion.matches ||
    typeof UI.marker.animate !== "function"
  ) {
    return;
  }

  const animation = UI.marker.animate(
    [{ transform: current }, { transform: target }],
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

function browsePosition(position, animate = false) {
  state.position = clamp(
    Number(position) || 0,
    0,
    sections.length - 1
  );

  state.preview = normalizeIndex(state.position);

  const section = sections[state.preview];

  UI.range.value = String(state.position);

  UI.range.setAttribute(
    "aria-valuetext",
    `${section.nav} highlighted. Press Tune in to open its folder.`
  );

  UI.readout.textContent = section.nav;

  UI.tune.setAttribute(
    "aria-label",
    `Tune in to ${section.nav}`
  );

  stationButtons.forEach((button, index) => {
    if (index === state.preview) {
      button.setAttribute("aria-current", "location");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  moveMarker(animate);
}

function cancelPendingTune() {
  if (state.pendingIndex === null) {
    return;
  }

  state.tuneVersion += 1;
  state.pendingIndex = null;

  /*
    Cancel the folder-opening callback, not the physical motion.
    The current braking movement can finish smoothly.
  */
  Motion.completion = null;
  setText("receiver-status", "Browsing / Press Tune in");
}

function setupRadio() {
  UI.range.addEventListener("input", () => {
    cancelPendingTune();
    browsePosition(UI.range.value, false);
  });

  /*
    Deliberately no change handler:
    releasing the slider must not open a folder.
  */

  UI.range.addEventListener("keydown", (event) => {
    let position = state.position;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        position += 0.1;
        break;

      case "ArrowLeft":
      case "ArrowDown":
        position -= 0.1;
        break;

      case "PageUp":
        position += 1;
        break;

      case "PageDown":
        position -= 1;
        break;

      case "Home":
        position = 0;
        break;

      case "End":
        position = sections.length - 1;
        break;

      case "Enter":
        event.preventDefault();
        UI.tune.focus();
        return;

      default:
        return;
    }

    event.preventDefault();
    cancelPendingTune();
    browsePosition(position, false);
  });

  UI.tune.addEventListener("click", () => {
    tuneSection(state.preview, {
      opener: UI.tune,
      alignMarker: false,
    });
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
   10. FOLDER CONTENT AND ITEM ANIMATIONS
   ========================================================== */

function cancelItems() {
  state.itemAnimations.forEach((animation) => {
    animation.cancel();
  });

  state.itemAnimations.clear();
}

function renderFolder(index) {
  const section = sections[index];

  cancelItems();

  setText("folder-title", section.title);
  setText("folder-tab-label", section.nav);
  setText("folder-eyebrow", section.eyebrow);
  setText("folder-description", section.description);

  setText(
    "folder-reference",
    `${String(index + 1).padStart(2, "0")} / ` +
    `${String(sections.length).padStart(2, "0")}`
  );

  const eyebrow = get("folder-eyebrow");
  const description = get("folder-description");

  if (eyebrow) {
    eyebrow.hidden = !section.eyebrow;
  }

  if (description) {
    description.hidden = !section.description;
  }

  UI.dialog.dataset.section = section.id;

  try {
    const content = registry.get(section.type)(section);

    if (!(content instanceof Node)) {
      throw new TypeError("A section renderer must return a DOM Node.");
    }

    UI.body.replaceChildren(content);
  } catch (error) {
    console.error(error);

    UI.body.replaceChildren(
      createElement(
        "p",
        "site-error",
        `Check the content and renderer for "${section.title}".`
      )
    );
  }

  UI.sheet.scrollTop = 0;
}

function animateItems() {
  const root = UI.body.firstElementChild;

  if (!root || typeof root.animate !== "function") {
    return;
  }

  const items = root.matches(".stack, .grid, .keyvalue-list")
    ? [...root.children]
    : [root];

  items.forEach((item, index) => {
    const animation = item.animate(
      reducedMotion.matches
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: "translateX(16px)" },
            { opacity: 1, transform: "translateX(0)" },
          ],
      {
        duration: duration("--duration-item"),
        delay: index * duration("--duration-stagger"),
        easing: token("--ease-out"),
        fill: "both",
      }
    );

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
   11. FOLDER OPEN/CLOSE AND FOCUS
   ========================================================== */

async function openFolder(index, opener) {
  const version = ++state.folderVersion;
  const alreadyOpen = UI.dialog.open;

  /*
    Capture the visual state before cancelling an interrupted
    folder animation.
  */
  const current = getComputedStyle(UI.frame);

  const from = alreadyOpen
    ? {
        opacity: current.opacity,
        transform: current.transform,
      }
    : {
        opacity: 0,
        transform: "translateX(100%)",
      };

  state.folderAnimation?.cancel();
  state.folderAnimation = null;

  if (!alreadyOpen) {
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

  animateItems();

  if (typeof UI.frame.animate !== "function") {
    UI.dialog.classList.remove("is-opening");
    return;
  }

  const animation = UI.frame.animate(
    reducedMotion.matches
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [from, { opacity: 1, transform: "translateX(0)" }],
    {
      duration: duration("--duration-folder-in"),
      easing: token("--ease-out"),
      fill: "both",
    }
  );

  state.folderAnimation = animation;

  try {
    await animation.finished;
  } catch {
    return;
  }

  if (version !== state.folderVersion) {
    return;
  }

  animation.cancel();
  state.folderAnimation = null;
  UI.dialog.classList.remove("is-opening");
}

async function closeFolder(options = {}) {
  const {
    syncHash = true,
    immediate = false,
  } = options;

  state.tuneVersion += 1;
  state.pendingIndex = null;
  Motion.completion = null;

  if (!UI.dialog.open) {
    return;
  }

  const version = ++state.folderVersion;
  const current = getComputedStyle(UI.frame);

  const from = {
    opacity: current.opacity,
    transform: current.transform,
  };

  state.folderAnimation?.cancel();
  state.folderAnimation = null;

  cancelItems();

  UI.dialog.classList.remove("is-opening");
  UI.dialog.classList.add("is-closing");

  if (!immediate && typeof UI.frame.animate === "function") {
    const animation = UI.frame.animate(
      reducedMotion.matches
        ? [{ opacity: from.opacity }, { opacity: 0 }]
        : [
            from,
            { opacity: 0, transform: "translateX(100%)" },
          ],
      {
        duration: duration("--duration-folder-out"),
        easing: token("--ease-in-out"),
        fill: "both",
      }
    );

    state.folderAnimation = animation;

    try {
      await animation.finished;
    } catch {
      return;
    }

    if (version !== state.folderVersion) {
      return;
    }

    animation.cancel();
    state.folderAnimation = null;
  }

  UI.dialog.classList.remove("is-opening", "is-closing");
  UI.dialog.close();

  document.body.classList.remove("folder-open");

  if (syncHash) {
    writeHash("home");
  }

  if (
    state.returnFocus instanceof HTMLElement &&
    state.returnFocus.isConnected
  ) {
    state.returnFocus.focus({ preventScroll: true });
  }

  setText("receiver-status", "Standby / Tuned");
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
   12. COMMITTING A SECTION

   Tune in preserves the exact free-marker position.
   Direct section links can align the marker to their station.
   ========================================================== */

function tuneSection(index, options = {}) {
  const {
    syncHash = true,
    immediate = false,
    opener = UI.tune,
    alignMarker = true,
  } = options;

  index = normalizeIndex(index);

  const version = ++state.tuneVersion;
  state.pendingIndex = index;

  if (alignMarker) {
    browsePosition(index, !immediate);
  }

  setText("receiver-status", `Tuning / ${sections[index].nav}`);

  if (syncHash) {
    writeHash(sections[index].id);
  }

  Motion.land(index, () => {
    if (version !== state.tuneVersion) {
      return;
    }

    state.pendingIndex = null;
    state.active = index;

    setText("receiver-status", `Tuned / ${sections[index].nav}`);
    announce(`${sections[index].title} folder opened.`);

    void openFolder(index, opener);
  }, immediate);
}

/* ==========================================================
   13. URL AND INTERNAL LINK NAVIGATION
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

  if (url.hash === location.hash) {
    return;
  }

  try {
    history.pushState(null, "", url);
  } catch {
    location.hash = id;
  }
}

function setupNavigation() {
  function synchronize() {
    const id = readHash();
    const index = sections.findIndex(
      (section) => section.id === id
    );

    if (index >= 0) {
      const pending = state.pendingIndex === index;

      const alreadyOpen =
        UI.dialog.open &&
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
      state.pendingIndex = null;

      Motion.stopImmediately();
      void closeFolder({ syncHash: false });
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

    tuneSection(index, { opener: anchor });
  });
}

/* ==========================================================
   14. LIFECYCLE AND CLEANUP
   ========================================================== */

function finishFolderAnimations() {
  try {
    state.folderAnimation?.finish();

    state.itemAnimations.forEach((animation) => {
      animation.finish();
    });
  } catch {
    // An animation may already be complete.
  }
}

function setupLifecycle() {
  UI.spin.addEventListener("click", () => {
    state.tuneVersion += 1;
    state.pendingIndex = null;

    if (Motion.mode === "spinning") {
      Motion.pause();
    } else {
      Motion.start();
    }
  });

  reducedMotion.addEventListener("change", () => {
    const pending = Motion.completion;

    Motion.stopImmediately();

    state.markerAnimation?.cancel();
    state.markerAnimation = null;

    moveMarker(false);
    finishFolderAnimations();

    // Preserve a committed selection without requiring motion.
    pending?.();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      state.tuneVersion += 1;
      state.pendingIndex = null;

      Motion.stopImmediately();
      finishFolderAnimations();
    } else {
      updateYear();
    }
  });

  window.addEventListener("pagehide", () => {
    state.tuneVersion += 1;
    state.pendingIndex = null;

    Motion.stopImmediately();

    state.markerAnimation?.cancel();
    state.markerAnimation = null;

    finishFolderAnimations();
  });

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      Motion.stopImmediately();
      updateYear();
      moveMarker(false);
    }
  });

  window.setInterval(updateYear, 60000);
}

/* ==========================================================
   15. INITIALIZE
   ========================================================== */

function initialize() {
  try {
    validate();
    renderProfile();
    setupTheme();
    Signal.build();
    buildRadio();

    UI.receiver.hidden = false;

    browsePosition(0, false);

    setupRadio();
    setupFolder();
    setupNavigation();
    setupLifecycle();

    const index = sections.findIndex(
      (section) => section.id === readHash()
    );

    if (index >= 0) {
      tuneSection(index, {
        syncHash: false,
        immediate: true,
        opener: stationButtons[index],
      });
    } else {
      Motion.start();
    }
  } catch (error) {
    console.error(error);

    if (UI.receiver) {
      UI.receiver.hidden = false;
    }

    const errorMessage = get("site-error");

    if (errorMessage) {
      errorMessage.textContent =
        `The portfolio could not start: ${error.message}`;

      errorMessage.hidden = false;
    }
  }
}

initialize();

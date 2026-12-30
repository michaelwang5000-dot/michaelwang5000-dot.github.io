import { SITE, assets } from "./data.js";

/* ==========================================================
   1. HELPERS
   ========================================================== */

const get = (id) => document.getElementById(id);
const array = (value) => Array.isArray(value) ? value : [];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const modulo = (value, divisor) => ((value % divisor) + divisor) % divisor;
const shortestDelta = (from, to) => modulo(to - from + 180, 360) - 180;

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");

const UI = {
  receiver: get("receiver"),
  rotor: get("disk-rotor"),
  surface: get("disk-surface"),
  image: get("disk-image"),
  logo: get("brand-logo"),
  trails: [
    get("disk-trail-back"),
    get("disk-trail-front"),
  ],
  ghosts: [
    get("disk-ghost-back"),
    get("disk-ghost-front"),
  ],
  signal: get("signal-field"),
  layers: get("signal-layers"),
  range: get("tuning-range"),
  marker: get("tuning-marker"),
  stations: get("station-list"),
  readout: get("station-readout"),
  spin: get("spin-toggle"),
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
  if (node) node.textContent = String(text ?? "");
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
  if (!Number.isFinite(number)) return 0;
  return value.endsWith("ms") ? number : number * 1000;
}

function announce(text) {
  setText("navigation-status", text);
}

/* ==========================================================
   2. MODULAR SECTION RENDERERS
   ========================================================== */

const registry = new Map();

export function registerSection(type, renderFn) {
  if (typeof type !== "string" || typeof renderFn !== "function") {
    throw new TypeError("Provide a section type and renderer function.");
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

    if (details) card.append(createElement("p", "meta", details));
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
    const card = createElement("article", "card card-lift project-card");

    card.append(
      createElement("h3", "", project.title),
      createElement("p", "", project.description)
    );

    if (array(project.tags).length) card.append(createTags(project.tags));

    const links = createElement("div", "project-links");

    array(project.links).forEach((link) => {
      const anchor = createLink(link);
      if (!anchor) return;

      anchor.setAttribute(
        "aria-label",
        `${link.label}: ${project.title}`
      );
      links.append(anchor);
    });

    if (links.childElementCount) card.append(links);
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
    card.append(createElement("p", "contact-message", section.message));
  }

  const links = createElement("div", "button-row");

  array(section.links).forEach((link) => {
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
    wrapper.append(createElement("p", "", "Add a custom render function."));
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

/* Register additional types here, before initialize(). */

/* ==========================================================
   3. STATE AND VALIDATION
   ========================================================== */

let sections = [];
let stationButtons = [];

const state = {
  preview: 0,
  active: null,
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
    "receiver", "rotor", "surface", "signal", "layers",
    "range", "marker", "stations", "readout", "spin",
    "dialog", "frame", "sheet", "title", "body",
    "close", "closeBottom",
  ];

  required.forEach((key) => {
    if (!UI[key]) throw new Error(`Missing page element: ${key}.`);
  });

  if (typeof UI.dialog.showModal !== "function") {
    throw new Error("Please use a browser with native dialog support.");
  }

  sections = array(SITE.sections).filter((section) => section.enabled === true);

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

    if (!section.nav || !section.title || !registry.has(section.type)) {
      throw new Error(`Check the labels and type for "${section.id}".`);
    }

    ids.add(section.id);
  });
}

function normalizeIndex(index) {
  return clamp(Math.round(Number(index) || 0), 0, sections.length - 1);
}

/* ==========================================================
   4. PROFILE AND YEAR
   ========================================================== */

function updateYear() {
  const year = new Date().getFullYear();
  if (state.year === year) return;
  state.year = year;

  const counter = get("year-counter");

  if (counter) {
    counter.setAttribute("aria-label", `Current year: ${year}`);
    counter.replaceChildren(
      ...String(year).split("").map((digit) => {
        const node = createElement("span", "year-digit", digit);
        node.setAttribute("aria-hidden", "true");
        return node;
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
  setText("receiver-title", SITE.receiver?.title || "Portfolio receiver");
  setText("radio-help", SITE.receiver?.help);
  setText("folder-close-bottom", SITE.folder?.returnButton || "Return to tuner");

  const band = document.querySelector(".radio-band");
  if (band) band.textContent = SITE.receiver?.band || "FM / INDEX";

  const action = document.querySelector(".folder-tab-action");
  if (action) action.textContent = SITE.folder?.closeAction || "Tuck away";

  const footer = document.querySelector(".folder-footer .instrument-label");
  if (footer) {
    footer.textContent = SITE.folder?.footerLabel || "Portfolio / Section file";
  }

  document.title = SITE.meta?.title || `${SITE.name} | Portfolio`;

  const description = document.querySelector('meta[name="description"]');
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
    if (resumeUrl) resume.href = resumeUrl;
  }

  const back = document.querySelector(".site-footer a");
  if (back && SITE.footer?.backToTop) {
    back.textContent = SITE.footer.backToTop;
  }

  updateYear();
}

/* ==========================================================
   5. ASSETS AND THEME
   ========================================================== */

let diskImageRequest = 0;

function loadDisk(path) {
  const request = ++diskImageRequest;

  UI.surface.classList.remove("has-image");

  [UI.image, ...UI.ghosts].forEach((image) => {
    if (!image) return;
    image.hidden = true;
    image.removeAttribute("src");
  });

  const url = safeUrl(path);
  if (!url || !/^https?:/.test(url)) return;

  const preload = new Image();

  preload.onload = () => {
    if (request !== diskImageRequest) return;

    [UI.image, ...UI.ghosts].forEach((image) => {
      if (!image) return;
      image.src = url;
      image.hidden = false;
    });

    UI.surface.classList.add("has-image");
  };

  preload.onerror = () => {
    if (request === diskImageRequest) {
      UI.surface.classList.remove("has-image");
    }
  };

  preload.src = url;
}

function loadLogo() {
  if (!UI.logo) return;

  const slot = UI.logo.closest(".brand-logo-slot");
  const url = safeUrl(assets.logo);
  if (!slot || !url || !/^https?:/.test(url)) return;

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
    if (saved === "light" || saved === "dark") override = saved;
  } catch {
    // Saving the preference is optional.
  }

  function apply() {
    const theme = override || (systemTheme.matches ? "dark" : "light");

    if (override) {
      document.documentElement.dataset.theme = override;
    } else {
      delete document.documentElement.dataset.theme;
    }

    button?.setAttribute("aria-pressed", String(theme === "dark"));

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
      const current = override || (systemTheme.matches ? "dark" : "light");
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
    if (!override) apply();
  });
}

/* ==========================================================
   6. SIGNAL MODULE

   Multiple overlapping deterministic wave functions create
   complex, continuous movement without random frame flicker.
   Disk speed controls the overall intensity.
   ========================================================== */

const Signal = {
  layers: [],

  build() {
    const layerCount = clamp(
      Math.round(numberToken("--signal-layer-count", 3)), 1, 5
    );
    const sampleCount = clamp(
      Math.round(numberToken("--signal-sample-count", 97)), 24, 140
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

    if (intensity <= 0) return;

    const t = time / 1000;

    this.layers.forEach((bars, layer) => {
      const phase = layer * 2.13;
      const layerStrength = 1 / (1 + layer * 0.55);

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
          `scaleY(${amplitude * intensity * layerStrength})`;

        bar.style.opacity = String(
          intensity * layerStrength * (0.25 + amplitude * 0.65)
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
   7. SHARED MOTION ENGINE

   One RAF clock controls:
   - Disk angle and velocity.
   - Angular image trails.
   - Wave intensity and final settling.
   - Completion callback, after all movement settles.
   ========================================================== */

const Motion = {
  angle: 0,
  velocity: 0,
  intensity: 0,
  frame: 0,
  task: null,
  mode: "paused",
  settleStart: null,
  settleIntensity: 0,
  completion: null,

  maxSpeed() {
    return Math.max(0, numberToken("--idle-spin-speed", 5400)) / 1000;
  },

  paint(time) {
    UI.rotor.style.transform = `rotate(${this.angle}deg)`;

    const speedRatio = clamp(
      Math.abs(this.velocity) / Math.max(0.001, this.maxSpeed()),
      0,
      1
    );

    const trailAngle = numberToken("--trail-angle", 18) * speedRatio;
    const trailOpacity = numberToken("--trail-opacity", 0.1) * speedRatio;

    UI.trails.forEach((trail, index) => {
      if (!trail) return;
      const direction = Math.sign(this.velocity) || 1;
      const offset = (index === 0 ? -1 : -2) * trailAngle * direction;

      trail.style.transform = `rotate(${this.angle + offset}deg)`;
      trail.style.opacity = String(trailOpacity / (index + 1));
    });

    Signal.render(time, this.intensity);
  },

  interrupt() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.task = null;
    this.completion = null;
    this.settleStart = null;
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

    updateSpinControl();

    const tick = (now) => {
      const elapsed = now - started;
      const dt = Math.min(64, Math.max(0, now - previousTime));
      previousTime = now;

      if (this.task) {
        const result = this.task(elapsed);

        this.angle = result.angle;
        this.velocity = result.velocity;

        const targetIntensity = Math.sqrt(clamp(
          Math.abs(this.velocity) / Math.max(0.001, this.maxSpeed()),
          0,
          1
        ));

        this.intensity += (
          targetIntensity - this.intensity
        ) * (1 - Math.exp(-dt / 90));

        if (result.done) {
          this.task = null;
          this.velocity = 0;
          this.settleStart = now;
          this.settleIntensity = this.intensity;
        }
      }

      if (!this.task) {
        const settleDuration = duration("--duration-signal-settle");
        const progress = settleDuration > 0
          ? clamp((now - this.settleStart) / settleDuration, 0, 1)
          : 1;

        const smooth = progress * progress * (3 - 2 * progress);
        this.intensity = this.settleIntensity * (1 - smooth);

        if (progress >= 1) {
          this.intensity = 0;
          this.mode = "paused";
          this.paint(now);
          Signal.clear();
          this.frame = 0;

          const callback = this.completion;
          this.completion = null;

          updateSpinControl();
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
      const smooth = t * t * (3 - 2 * t);

      // Integral of smoothstep: t³ - 0.5t⁴.
      const rampTravel =
        startSpeed * Math.min(elapsed, rampDuration) +
        difference * rampDuration * (t * t * t - 0.5 * t ** 4);

      const extraTravel = targetSpeed * Math.max(0, elapsed - rampDuration);

      return {
        angle: startAngle + rampTravel + extraTravel,
        velocity: startSpeed + difference * smooth,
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
      const smooth = t * t * (3 - 2 * t);

      return {
        angle: startAngle + startSpeed * total *
          (t - t ** 3 + 0.5 * t ** 4),
        velocity: startSpeed * (1 - smooth),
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

      const minimum = speed * duration("--duration-brake") / 2;

      if (distance < minimum) {
        distance += Math.ceil((minimum - distance) / 360) * 360;
      }

      distance = Math.max(distance, 1);
      const total = 2 * distance / speed;

      this.run((elapsed) => {
        const t = clamp(elapsed / total, 0, 1);

        return {
          angle: startAngle + direction * distance * (2 * t - t * t),
          velocity: startSpeed * (1 - t),
          done: t >= 1,
        };
      }, "braking", completion);

      return;
    }

    const delta = shortestDelta(startAngle, canonical);
    const total = Math.max(1, duration("--duration-spin"));
    const ease = bezierEasing("--ease-in-out");

    this.run((elapsed) => {
      const t = clamp(elapsed / total, 0, 1);
      const next = Math.min(1, t + 0.001);
      const velocity = t < 1
        ? delta * (ease(next) - ease(t)) / (total * (next - t))
        : 0;

      return {
        angle: startAngle + delta * ease(t),
        velocity,
        done: t >= 1,
      };
    }, "landing", completion);
  },
};

function bezierEasing(name) {
  const values = token(name).match(/-?\d*\.?\d+/g)?.map(Number);
  if (!values || values.length !== 4) return (t) => t;

  const [x1, y1, x2, y2] = values;
  const coordinate = (t, a, b) =>
    3 * (1 - t) ** 2 * t * a +
    3 * (1 - t) * t * t * b +
    t ** 3;

  return (progress) => {
    let low = 0;
    let high = 1;

    for (let i = 0; i < 18; i += 1) {
      const middle = (low + high) / 2;
      if (coordinate(middle, x1, x2) < progress) low = middle;
      else high = middle;
    }

    return coordinate((low + high) / 2, y1, y2);
  };
}

function updateSpinControl() {
  UI.spin.hidden = reducedMotion.matches;
  UI.spin.textContent = Motion.mode === "spinning"
    ? "Pause disk"
    : "Spin disk";
}

/* ==========================================================
   8. RADIO BUILD AND PREVIEW
   ========================================================== */

function buildRadio() {
  const tickContainer = get("scale-ticks");

  if (tickContainer) {
    const count = Math.max(60, (sections.length - 1) * 12);
    const ticks = [];

    for (let i = 0; i <= count; i += 1) {
      ticks.push(createElement(
        "span",
        i % 6 === 0 ? "scale-tick is-major" : "scale-tick"
      ));
    }

    tickContainer.replaceChildren(...ticks);
  }

  const frequencyRow = document.querySelector(".frequency-row");

  if (frequencyRow) {
    const min = Number(SITE.receiver?.frequencyMin) || 88;
    const max = Number(SITE.receiver?.frequencyMax) || 108;

    frequencyRow.replaceChildren(
      ...Array.from({ length: 6 }, (_, i) =>
        createElement("span", "", Math.round(min + (max - min) * i / 5))
      )
    );
  }

  UI.range.max = String(sections.length - 1);

  stationButtons = sections.map((section, index) => {
    const button = createElement("button", "station-button", section.nav);
    button.type = "button";
    button.setAttribute("aria-label", `Open ${section.nav} folder`);
    button.addEventListener("click", () => {
      tuneSection(index, { opener: button });
    });
    return button;
  });

  UI.stations.replaceChildren(...stationButtons);
}

function moveMarker(animate = true) {
  const track = UI.marker.parentElement;
  if (!track) return;

  const width = Math.max(0, track.clientWidth - UI.marker.offsetWidth);
  const target = `translateX(${width * state.preview / (sections.length - 1)}px)`;
  const current = getComputedStyle(UI.marker).transform;

  state.markerAnimation?.cancel();
  state.markerAnimation = null;
  UI.marker.style.transform = target;

  if (!animate || reducedMotion.matches || !UI.marker.animate) return;

  const animation = UI.marker.animate(
    [{ transform: current }, { transform: target }],
    {
      duration: duration("--duration-tuner"),
      easing: token("--ease-in-out"),
    }
  );

  state.markerAnimation = animation;

  animation.finished.then(() => {
    if (state.markerAnimation === animation) state.markerAnimation = null;
  }).catch(() => {
    if (state.markerAnimation === animation) state.markerAnimation = null;
  });
}

function previewSection(index, animate = true) {
  state.preview = normalizeIndex(index);
  const section = sections[state.preview];

  UI.range.value = String(state.preview);
  UI.range.setAttribute(
    "aria-valuetext",
    `${section.nav}, station ${state.preview + 1} of ${sections.length}`
  );
  UI.readout.textContent = section.nav;

  stationButtons.forEach((button, i) => {
    if (i === state.preview) button.setAttribute("aria-current", "location");
    else button.removeAttribute("aria-current");
  });

  moveMarker(animate);
}

function setupRadio() {
  UI.range.addEventListener("input", () => {
    // Cancel a pending folder opening while choosing a new station.
    state.tuneVersion += 1;
    Motion.completion = null;
    previewSection(UI.range.value);
  });

  UI.range.addEventListener("change", () => {
    tuneSection(UI.range.value, { opener: UI.range });
  });

  UI.range.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      tuneSection(UI.range.value, { opener: UI.range });
    }
  });

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => moveMarker(false));
    observer.observe(UI.marker.parentElement);
  } else {
    window.addEventListener("resize", () => moveMarker(false));
  }
}

/* ==========================================================
   9. FOLDER RENDERING AND ANIMATIONS
   ========================================================== */

function cancelItems() {
  state.itemAnimations.forEach((animation) => animation.cancel());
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

  if (eyebrow) eyebrow.hidden = !section.eyebrow;
  if (description) description.hidden = !section.description;

  UI.dialog.dataset.section = section.id;

  try {
    const content = registry.get(section.type)(section);
    if (!(content instanceof Node)) throw new TypeError("Return a DOM Node.");
    UI.body.replaceChildren(content);
  } catch (error) {
    console.error(error);
    UI.body.replaceChildren(createElement(
      "p",
      "site-error",
      `Check the content and renderer for "${section.title}".`
    ));
  }

  UI.sheet.scrollTop = 0;
}

function animateItems() {
  const root = UI.body.firstElementChild;
  if (!root || !root.animate) return;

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

async function openFolder(index, opener) {
  const version = ++state.folderVersion;
  state.folderAnimation?.cancel();

  const alreadyOpen = UI.dialog.open;
  const current = getComputedStyle(UI.frame);

  const from = alreadyOpen
    ? { opacity: current.opacity, transform: current.transform }
    : { opacity: 0, transform: "translateX(100%)" };

  if (!alreadyOpen) state.returnFocus = opener;

  renderFolder(index);
  UI.dialog.classList.remove("is-closing");
  UI.dialog.classList.add("is-opening");

  if (!UI.dialog.open) UI.dialog.showModal();

  document.body.classList.add("folder-open");
  UI.title.focus({ preventScroll: true });
  animateItems();

  if (!UI.frame.animate) {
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

  if (version !== state.folderVersion) return;

  animation.cancel();
  state.folderAnimation = null;
  UI.dialog.classList.remove("is-opening");
}

async function closeFolder(options = {}) {
  const { syncHash = true, immediate = false } = options;
  state.tuneVersion += 1;

  if (!UI.dialog.open) return;

  const version = ++state.folderVersion;
  const current = getComputedStyle(UI.frame);
  const from = { opacity: current.opacity, transform: current.transform };

  state.folderAnimation?.cancel();
  cancelItems();

  UI.dialog.classList.remove("is-opening");
  UI.dialog.classList.add("is-closing");

  if (!immediate && UI.frame.animate) {
    const animation = UI.frame.animate(
      reducedMotion.matches
        ? [{ opacity: from.opacity }, { opacity: 0 }]
        : [from, { opacity: 0, transform: "translateX(100%)" }],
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

    if (version !== state.folderVersion) return;

    animation.cancel();
    state.folderAnimation = null;
  }

  UI.dialog.classList.remove("is-opening", "is-closing");
  UI.dialog.close();
  document.body.classList.remove("folder-open");

  if (syncHash) writeHash("home");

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
  UI.close.addEventListener("click", () => void closeFolder());
  UI.closeBottom.addEventListener("click", () => void closeFolder());

  UI.dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    void closeFolder();
  });

  UI.dialog.addEventListener("click", (event) => {
    if (event.target !== UI.dialog) return;
    const bounds = UI.dialog.getBoundingClientRect();

    if (event.clientX < bounds.left || event.clientX > bounds.right) {
      void closeFolder();
    }
  });

  UI.dialog.addEventListener("close", () => {
    document.body.classList.remove("folder-open");
  });
}

/* ==========================================================
   10. SELECTING A STATION
   ========================================================== */

function tuneSection(index, options = {}) {
  const {
    syncHash = true,
    immediate = false,
    opener = UI.range,
  } = options;

  index = normalizeIndex(index);
  const version = ++state.tuneVersion;

  previewSection(index, !immediate);
  setText("receiver-status", `Tuning / ${sections[index].nav}`);

  if (syncHash) writeHash(sections[index].id);

  Motion.land(index, () => {
    if (version !== state.tuneVersion) return;

    state.active = index;
    setText("receiver-status", `Tuned / ${sections[index].nav}`);
    announce(`${sections[index].title} folder opened.`);
    void openFolder(index, opener);
  }, immediate);
}

/* ==========================================================
   11. URL AND INTERNAL LINK NAVIGATION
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
  if (url.hash === location.hash) return;

  try {
    history.pushState(null, "", url);
  } catch {
    location.hash = id;
  }
}

function setupNavigation() {
  function synchronize() {
    const id = readHash();
    const index = sections.findIndex((section) => section.id === id);

    if (index >= 0) {
      const pending = Motion.completion && state.preview === index;
      const open = UI.dialog.open &&
        UI.dialog.dataset.section === id &&
        !UI.dialog.classList.contains("is-closing");

      if (pending || open) return;

      tuneSection(index, {
        syncHash: false,
        immediate: true,
        opener: stationButtons[index],
      });
    } else {
      state.tuneVersion += 1;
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
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      !(event.target instanceof Element)
    ) return;

    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor || anchor.hasAttribute("download")) return;

    let id;
    try {
      id = decodeURIComponent(anchor.getAttribute("href").slice(1));
    } catch {
      return;
    }

    const index = sections.findIndex((section) => section.id === id);
    if (index < 0) return;

    event.preventDefault();
    tuneSection(index, { opener: anchor });
  });
}

/* ==========================================================
   12. CONTROLS AND CLEANUP
   ========================================================== */

function finishFolderAnimations() {
  try {
    state.folderAnimation?.finish();
    state.itemAnimations.forEach((animation) => animation.finish());
  } catch {
    // An animation may already be complete.
  }
}

function setupLifecycle() {
  UI.spin.addEventListener("click", () => {
    state.tuneVersion += 1;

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

    // Finish the intended selection without spinning.
    pending?.();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      state.tuneVersion += 1;
      Motion.stopImmediately();
      finishFolderAnimations();
    } else {
      updateYear();
    }
  });

  window.addEventListener("pagehide", () => {
    state.tuneVersion += 1;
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
   13. INITIALIZE
   ========================================================== */

function initialize() {
  try {
    validate();
    renderProfile();
    setupTheme();
    Signal.build();
    buildRadio();

    UI.receiver.hidden = false;
    previewSection(0, false);

    setupRadio();
    setupFolder();
    setupNavigation();
    setupLifecycle();

    const index = sections.findIndex((section) => section.id === readHash());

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
    if (UI.receiver) UI.receiver.hidden = false;

    const errorMessage = get("site-error");
    if (errorMessage) {
      errorMessage.textContent = `The portfolio could not start: ${error.message}`;
      errorMessage.hidden = false;
    }
  }
}

initialize();Adjust the experienceEdit the tokens in css/styles.css:/* Maximum speed: nominal four frames per revolution at 60 Hz */
--idle-spin-speed: 5400;

/* Gradual acceleration */
--duration-startup: 1500ms;

/* Minimum braking time; exact landing can add a little time */
--duration-brake: 1100ms;

/* Final wave fade before the folder opens */
--duration-signal-settle: 180ms;

/* Chaotic signal layers */
--signal-layer-count: 3;
--signal-sample-count: 97;

/* Subtle angular image trails */
--trail-angle: 18;
--trail-opacity: 0.1;

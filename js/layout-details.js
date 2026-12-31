import { SITE } from "./data.js";
import { instrumentSequence } from "./instrument-sequence.js";
/* ==========================================================
   1. SHARED HELPERS
   ========================================================== */

const get = (id) => document.getElementById(id);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const sections = (SITE.sections || []).filter(
  (section) => section.enabled === true
);

function node(tag, className = "", text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function imageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    const url = new URL(value, document.baseURI);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

/* ==========================================================
   2. DISK CENTERING AND MARGIN LAYOUT
   ========================================================== */

function initializePageDetails() {
  const memory = get("memory-field");
  const art = get("art-field");
  const channel = document.querySelector(".memory-readout-top");

  /*
    These readouts describe the portfolio interface.
    They are not measurements from physical electronics.
  */
  const fields = ["left", "right"].map((side) => {
    const field = node(
      "div",
      `margin-instruments margin-instruments-${side}`
    );

    field.setAttribute("aria-hidden", "true");

    const heading = node(
      "div",
      "margin-heading",
      side === "left" ? "SECTION BUS" : "CHANNEL ROUTE"
    );

    const rail = node("div", "margin-rail");

    for (let i = 0; i <= 36; i += 1) {
      const tick = node(
        "span",
        i % 6 === 0
          ? "margin-tick is-major"
          : "margin-tick"
      );

      tick.style.top = `${i / 36 * 100}%`;
      rail.append(tick);
    }

    const connections = node("div", "margin-connections");

    sections.forEach((section, index) => {
      const point = node("div", "margin-connection");

      point.style.top =
        `${12 + index / Math.max(1, sections.length - 1) * 68}%`;

      const pad = node("span", "margin-pad");

      const label = node(
        "span",
        "margin-pad-label",
        `CH ${String(index + 1).padStart(2, "0")}`
      );

      point.append(pad, label);
      connections.append(point);
    });

    /*
      Three orthogonal trace segments.
      Their endpoints are tied to the selected channel position.
    */
    const traces = Array.from({ length: 3 }, () => {
      return node("span", "margin-trace");
    });

    const readout = node("div", "margin-readout");
    const number = node("strong", "margin-channel-number", "01");
    const title = node("span", "margin-section-name");
    const detail = node(
      "span",
      "margin-readout-detail",
      side === "left" ? "INDEX / ACTIVE" : "ROUTE / SELECTED"
    );

    readout.append(number, title, detail);

    const bracket = node("span", "margin-bracket");
    const scope = node("span", "margin-scope");

    field.append(
      heading,
      rail,
      connections,
      ...traces,
      readout,
      bracket,
      scope
    );

    document.body.prepend(field);

    return {
      side,
      field,
      connections: [...connections.children],
      traces,
      readout,
      number,
      title,
      bracket,
      scope,
    };
  });

  let highlighted = -1;
  let animations = [];
  let pendingLayout = 0;

  function cancelAnimations() {
    animations.forEach((animation) => animation.cancel());
    animations = [];
  }

function play(element, frames, delay = 0, time = 700) {
  if (
    reducedMotion.matches ||
    !element ||
    typeof element.animate !== "function"
  ) {
    return;
  }

  /*
    Some existing callers request 120–150ms.
    Override that minimum so margin movement remains visible.
  */
  const totalDuration = Math.max(650, Number(time) || 700);
  const staggerDelay = Math.max(0, Number(delay) || 0) * 3;

  const first = { ...frames[0] };
  const last = { ...frames[frames.length - 1] };

  delete first.offset;
  delete last.offset;

  const computedOpacity = parseFloat(
    getComputedStyle(element).opacity
  );

  const finalOpacity = Number.isFinite(Number(last.opacity))
    ? Number(last.opacity)
    : Number.isFinite(computedOpacity)
      ? computedOpacity
      : 1;

  /*
    Smooth drawing occupies almost the entire animation.
    At the end, one quick opacity dip gives a signal-acquisition
    flick without moving the line out of alignment.
  */
  const movementEnd = 1 - 70 / totalDuration;
  const flickStart = 1 - 40 / totalDuration;
  const flickEnd = 1 - 20 / totalDuration;

  const animation = element.animate(
    [
      {
        ...first,
        opacity: finalOpacity,
        offset: 0,
        easing: "cubic-bezier(.16,1,.3,1)",
      },
      {
        ...last,
        opacity: finalOpacity,
        offset: movementEnd,
        easing: "linear",
      },
      {
        ...last,
        opacity: finalOpacity,
        offset: flickStart,
        easing: "steps(1,end)",
      },
      {
        ...last,
        opacity: finalOpacity * 0.55,
        offset: flickEnd,
        easing: "steps(1,end)",
      },
      {
        ...last,
        opacity: finalOpacity,
        offset: 1,
      },
    ],
    {
      duration: totalDuration,
      delay: staggerDelay,
      easing: "linear",
      fill: "both",
    }
  );

  animations.push(animation);

  animation.finished.then(() => {
    animations = animations.filter(
      (item) => item !== animation
    );

    animation.cancel();
  }).catch(() => {
    animations = animations.filter(
      (item) => item !== animation
    );
  });
}

  function positionRoutes(index, animate = false) {
    if (!sections[index]) return;

    if (animate) {
      cancelAnimations();
    }

    fields.forEach((item) => {
      const {
        side,
        field,
        connections,
        traces,
        readout,
        number,
        title,
        bracket,
        scope,
      } = item;

      const leftSide = side === "left";
      const width = field.clientWidth;
      const height = field.clientHeight;

      const fraction = index / Math.max(1, sections.length - 1);
      const channelY = height * (0.12 + fraction * 0.68);

      /*
        Asymmetric routing:
        left reads upward into a short trace;
        right routes down into a longer return path.
      */
      const railX = width * (leftSide ? 0.32 : 0.7);
      const destinationX = width * (leftSide ? 0.78 : 0.22);

      const destinationY = Math.max(
        110,
        Math.min(
          height - 110,
          channelY + (leftSide ? -74 : 96)
        )
      );

      const elbowX = railX + (destinationX - railX) * 0.5;

      field.style.setProperty("--margin-rail-x", `${railX}px`);

      connections.forEach((connection, connectionIndex) => {
        connection.classList.toggle(
          "is-active",
          connectionIndex === index
        );

        connection.style.left = `${railX}px`;
      });

      const first = traces[0];
      first.style.left = `${Math.min(railX, elbowX)}px`;
      first.style.top = `${channelY}px`;
      first.style.width = `${Math.abs(elbowX - railX)}px`;
      first.style.height = "1px";
      first.style.transformOrigin = leftSide ? "left" : "right";

      const second = traces[1];
      second.style.left = `${elbowX}px`;
      second.style.top = `${Math.min(channelY, destinationY)}px`;
      second.style.width = "1px";
      second.style.height = `${Math.abs(destinationY - channelY)}px`;
      second.style.transformOrigin =
        destinationY < channelY ? "bottom" : "top";

      const third = traces[2];
      third.style.left = `${Math.min(elbowX, destinationX)}px`;
      third.style.top = `${destinationY}px`;
      third.style.width = `${Math.abs(destinationX - elbowX)}px`;
      third.style.height = "1px";
      third.style.transformOrigin = leftSide ? "left" : "right";

      readout.style.left = leftSide ? "42%" : "6%";
      readout.style.top = `${destinationY + 16}px`;

      number.textContent = String(index + 1).padStart(2, "0");
      title.textContent = sections[index].nav;

      bracket.style.left = `${destinationX}px`;
      bracket.style.top = `${destinationY - 8}px`;

      scope.style.left = leftSide ? "-18px" : "auto";
      scope.style.right = leftSide ? "auto" : "-24px";
      scope.style.top = `${Math.max(40, height * 0.62)}px`;

      /*
        The partial arc indicates the selected index,
        not a fictitious electrical waveform measurement.
      */
      scope.style.rotate = `${fraction * 150 + (leftSide ? 0 : 110)}deg`;

      if (animate) {
        play(
          first,
          [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }]
        );

        play(
          second,
          [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
          17
        );

        play(
          third,
          [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
          34
        );

        play(
          bracket,
          [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
          34
        );

        /*
          Small alignment correction, like an instrument
          acquisition tick. No flashes or opacity animation.
        */
        play(
          readout,
          [
            { transform: "translateY(3px)" },
            { transform: "translateY(0)" },
          ],
          51,
          120
        );
      }
    });
  }

  function layout() {
    const container = document.querySelector(".hero.container");

    if (container) {
      const bounds = container.getBoundingClientRect();

      const availableWidth = Math.max(
        0,
        Math.min(bounds.left - 20, 210)
      );

      fields.forEach(({ field }) => {
        field.style.width = `${availableWidth}px`;
      });
    }

    if (memory && art) {
      const parent = memory.getBoundingClientRect();
      const bounds = art.hidden
        ? parent
        : art.getBoundingClientRect();

      const x = bounds.left - parent.left + bounds.width / 2;
      const y = bounds.top - parent.top + bounds.height / 2;

      /*
        Bigger than the previous 28% / 38% calculation.

        The 0.64 factor keeps a rotating square's diagonal
        within the artwork's smaller dimension, with a margin.
      */
      const size = Math.max(
        40,
        Math.min(
          310,
          bounds.width * 0.42,
          bounds.height * 0.64
        )
      );

      memory.style.setProperty("--disk-center-x", `${x}px`);
      memory.style.setProperty("--disk-center-y", `${y}px`);
      memory.style.setProperty("--centered-disk-size", `${size}px`);

      if (channel) {
        channel.style.top =
          `${Math.max(0, bounds.top - parent.top - 44)}px`;
      }
    }

    /*
      Resize updates geometry without replaying animation.
    */
    if (highlighted >= 0) {
      positionRoutes(highlighted, false);
    }
  }

  function queueLayout() {
    if (pendingLayout) return;

    pendingLayout = requestAnimationFrame(() => {
      pendingLayout = 0;
      layout();
    });
  }

  window.addEventListener("portfolio:highlight", (event) => {
    const index = Number(event.detail?.index);

    if (
      !Number.isInteger(index) ||
      !sections[index] ||
      index === highlighted
    ) {
      return;
    }

    highlighted = index;
    positionRoutes(index, true);
  });

  window.addEventListener("resize", queueLayout);

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(queueLayout);

    if (memory) observer.observe(memory);
    if (art) observer.observe(art);

    fields.forEach(({ field }) => observer.observe(field));
  }

  if (art) {
    const observer = new MutationObserver(queueLayout);

    observer.observe(art, {
      attributes: true,
      attributeFilter: ["hidden"],
    });
  }

  reducedMotion.addEventListener("change", () => {
    cancelAnimations();
    layout();
  });

  const buttons = [...document.querySelectorAll(".station-button")];
  const active = buttons.findIndex(
    (button) => button.getAttribute("aria-current") === "location"
  );

  highlighted = Math.max(0, active);

  layout();
}

/* ==========================================================
   3. IMAGE PREVIEW CONTROLLER
   ========================================================== */

function initializeCardImages() {
  const dialog = get("folder-dialog");
  const body = get("folder-body");

  if (!dialog || !body) return;

  /*
    These are children of the native dialog, so they appear
    above its backdrop and receive pointer/keyboard interaction.
  */
  const preview = node("aside", "card-image-preview");
  preview.setAttribute("aria-label", "Card images");
  preview.hidden = true;

  const stack = node("div", "preview-stack");
  const topCorner = node("span", "preview-corner preview-corner-top");
  const bottomCorner = node("span", "preview-corner preview-corner-bottom");

  topCorner.setAttribute("aria-hidden", "true");
  bottomCorner.setAttribute("aria-hidden", "true");

  preview.append(stack, topCorner, bottomCorner);

  const connector = node("div", "preview-connector");
  connector.setAttribute("aria-hidden", "true");
  connector.hidden = true;

  dialog.append(connector, preview);

  let currentCard = null;
  let currentImages = [];
  let hideTimer = 0;
  let activeVersion = 0;
  let animations = [];
  let cardController = null;
  let inlinePanel = null;

  function cancelAnimations() {
    animations.forEach((animation) => animation.cancel());
    animations = [];
  }

function animate(element, frames, delay = 0) {
  if (reducedMotion.matches || !element.animate) return;

  const sequence = instrumentSequence(frames, 260);

  const animation = element.animate(sequence.frames, {
    duration: sequence.duration,
    delay,
    easing: "linear",
    fill: "both",
  });

  animations.push(animation);

  animation.finished.then(() => {
    animations = animations.filter((item) => item !== animation);
    animation.cancel();
  }).catch(() => {
    animations = animations.filter((item) => item !== animation);
  });
}

  function cancelHide() {
    clearTimeout(hideTimer);
    hideTimer = 0;
  }

  function clearPreview() {
    cancelHide();
    cancelAnimations();
    activeVersion += 1;

    currentCard?.classList.remove("is-image-active");
    currentCard = null;
    currentImages = [];

    preview.hidden = true;
    connector.hidden = true;

    inlinePanel?.remove();
    inlinePanel = null;
  }

  function scheduleHide() {
    cancelHide();

    /*
      Allows pointer travel across the gap between card and images.
      Entering either side cancels this timer.
    */
    hideTimer = window.setTimeout(clearPreview, 260);
  }

  function leftRoom() {
    const bounds = dialog.getBoundingClientRect();

    // Reserve the tab width plus extra clearance along its full height.
    const rightEdge = bounds.left - 76;
    const width = Math.min(340, rightEdge - 20);

    return {
      rightEdge,
      width,
      side: width >= 200 && window.innerWidth >= 850,
    };
  }

  function makeFigures(images, target, version, inline = false) {
    target.replaceChildren();

    images.forEach((item) => {
      const figure = node("figure", "preview-figure");
      const image = node("img", "preview-image");

      image.alt = item.alt || "";
      image.decoding = "async";

      const url = imageUrl(item.src);

      if (!url) {
        figure.append(
          node("p", "preview-image-error", "Invalid image path")
        );
      } else {
        image.addEventListener("load", () => {
          if (version === activeVersion && !inline) positionPreview();
        }, { once: true });

        image.addEventListener("error", () => {
          image.replaceWith(
            node("p", "preview-image-error", "Image unavailable")
          );
          if (version === activeVersion && !inline) positionPreview();
        }, { once: true });

        image.src = url;
        figure.append(image);
      }

      if (item.caption) {
        figure.append(node("figcaption", "preview-caption", item.caption));
      }

      target.append(figure);
    });
  }

  function positionPreview() {
    if (!currentCard || preview.hidden) return;

    const room = leftRoom();

    if (!room.side) {
      showInline();
      return;
    }

    preview.style.width = `${room.width}px`;
    preview.style.left = `${room.rightEdge - room.width}px`;

    const availableHeight = Math.max(120, window.innerHeight - 40);
    const captions = [...stack.querySelectorAll(".preview-caption")];

    const captionHeight = captions.reduce(
      (total, caption) => total + caption.getBoundingClientRect().height,
      0
    );

    const count = Math.max(1, currentImages.length);
    const imageHeight = Math.max(
      24,
      (availableHeight - captionHeight - 24 - (count - 1) * 20) / count
    );

    stack.querySelectorAll(".preview-image").forEach((image) => {
      image.style.maxHeight = `${imageHeight}px`;
    });

    const cardBounds = currentCard.getBoundingClientRect();
    const height = preview.getBoundingClientRect().height;

    const top = Math.max(
      16,
      Math.min(
        window.innerHeight - height - 16,
        cardBounds.top
      )
    );

    preview.style.top = `${top}px`;

    const bounds = preview.getBoundingClientRect();
    const fromX = bounds.right;
    const fromY = bounds.top + Math.min(bounds.height / 2, 70);
    const toX = cardBounds.left;
    const toY = Math.max(
      16,
      Math.min(window.innerHeight - 16, cardBounds.top + 28)
    );

    const dx = toX - fromX;
    const dy = toY - fromY;

    connector.style.left = `${fromX}px`;
    connector.style.top = `${fromY}px`;
    connector.style.width = `${Math.hypot(dx, dy)}px`;
    connector.style.rotate = `${Math.atan2(dy, dx) * 180 / Math.PI}deg`;
  }

  function showInline() {
    if (!currentCard) return;

    preview.hidden = true;
    connector.hidden = true;

    if (!inlinePanel) {
      inlinePanel = node("div", "card-inline-images");
      currentCard.append(inlinePanel);
      makeFigures(currentImages, inlinePanel, activeVersion, true);
    }
  }

  function show(card, images) {
    cancelHide();

    // Moving within the same card does not replay anything.
    if (currentCard === card) return;

    clearPreview();

    currentCard = card;
    currentImages = images;
    currentCard.classList.add("is-image-active");

    const version = ++activeVersion;

    if (!leftRoom().side) {
      showInline();
      return;
    }

    preview.hidden = false;
    connector.hidden = false;

    makeFigures(images, stack, version);
    positionPreview();

    animate(
      connector,
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }]
    );

    [topCorner, bottomCorner].forEach((corner, index) => {
      animate(
        corner,
        [{ transform: "scale(0)" }, { transform: "scale(1)" }],
        17 + index * 17
      );
    });

    /*
      clip-path is restricted to these small preview images.
      This creates a true wipe rather than an opacity fade.
    */
    animate(
      stack,
      [
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0 0 0)" },
      ],
      51
    );
  }

  function bindSection(section) {
    clearPreview();
    cardController?.abort();
    cardController = new AbortController();

    const options = { signal: cardController.signal };
    const cards = [...body.querySelectorAll(".card")];

    const records = section.type === "entries"
      ? section.entries || []
      : section.type === "projects"
        ? section.projects || []
        : section.type === "prose" || section.type === "links"
          ? [section]
          : [];

    cards.forEach((card, index) => {
      const images = (records[index]?.images || []).filter(
        (item) => item && typeof item.src === "string"
      );

      if (!images.length) return;

      card.dataset.previewImages = "true";
      card.tabIndex = 0;

      const hint = node("span", "card-image-hint", "View images");
      hint.setAttribute("aria-hidden", "true");
      card.append(hint);

      card.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch" && leftRoom().side) {
          show(card, images);
        }
      }, options);

      card.addEventListener("pointerleave", scheduleHide, options);

      card.addEventListener("focusin", () => {
        show(card, images);
      }, options);

      card.addEventListener("focusout", (event) => {
        if (
          card.contains(event.relatedTarget) ||
          preview.contains(event.relatedTarget)
        ) return;

        scheduleHide();
      }, options);

      card.addEventListener("click", (event) => {
        if (event.target.closest("a, button, input")) return;

        if (!leftRoom().side && currentCard === card) {
          clearPreview();
        } else {
          show(card, images);
        }
      }, options);

      card.addEventListener("keydown", (event) => {
        if (event.target !== card) return;

        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          show(card, images);
        }
      }, options);
    });
  }

  preview.addEventListener("pointerenter", cancelHide);
  preview.addEventListener("pointerleave", scheduleHide);
  preview.addEventListener("focusin", cancelHide);

  /*
    Prevent preview clicks from being treated as backdrop clicks.
    The existing dialog handler only closes on dialog itself,
    but this makes the boundary explicit.
  */
  preview.addEventListener("click", (event) => event.stopPropagation());

  window.addEventListener("portfolio:rendered", (event) => {
    bindSection(event.detail.section);
  });

  dialog.addEventListener("close", clearPreview);

  get("folder-sheet")?.addEventListener("scroll", positionPreview, {
    passive: true,
  });

  window.addEventListener("resize", positionPreview);

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(positionPreview);
    observer.observe(dialog);
  }

  // Supports an already-rendered direct-link section.
  const section = sections.find(
    (item) => item.id === dialog.dataset.section
  );

  if (section) bindSection(section);
}

/* ==========================================================
   4. INITIALIZE
   ========================================================== */

function initialize() {
  initializePageDetails();
  initializeCardImages();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialize, { once: true });
} else {
  initialize();
}

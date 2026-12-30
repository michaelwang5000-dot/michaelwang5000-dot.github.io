import { SITE } from "./data.js";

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

  const margins = ["left", "right"].map((side) => {
    const field = node(
      "div",
      `margin-instruments margin-instruments-${side}`
    );

    field.setAttribute("aria-hidden", "true");

    const rail = node("div", "margin-rail");

    for (let i = 0; i <= 36; i += 1) {
      const tick = node(
        "span",
        i % 6 === 0 ? "margin-tick is-major" : "margin-tick"
      );
      tick.style.top = `${i / 36 * 100}%`;
      rail.append(tick);
    }

    field.append(rail);

    for (let i = 0; i < 3; i += 1) {
      field.append(
        node("span", "margin-node"),
        node("span", "margin-leader")
      );
    }

    field.append(
      node("span", "margin-bracket"),
      node("span", "margin-scope")
    );

    document.body.prepend(field);
    return field;
  });

  let highlighted = -1;

  function layout() {
    const container = document.querySelector(".hero.container");

    if (container) {
      const bounds = container.getBoundingClientRect();
      const width = Math.max(0, Math.min(bounds.left - 20, 180));

      margins.forEach((margin) => {
        margin.style.width = `${width}px`;
      });
    }

    if (!memory || !art) return;

    /*
      Use the actual artwork rectangle, not the full memory field.
      If art is unavailable, use the memory field as a fallback.
    */
    const parent = memory.getBoundingClientRect();
    const bounds = art.hidden ? parent : art.getBoundingClientRect();

    const x = bounds.left - parent.left + bounds.width / 2;
    const y = bounds.top - parent.top + bounds.height / 2;

    /*
      A rotating square's diagonal is size × sqrt(2).
      This deliberately uses a much smaller size, leaving artwork
      around it visible and keeping the full rotation inside the art.
    */
    const size = Math.max(
      40,
      Math.min(240, bounds.width * 0.28, bounds.height * 0.38)
    );

    memory.style.setProperty("--disk-center-x", `${x}px`);
    memory.style.setProperty("--disk-center-y", `${y}px`);
    memory.style.setProperty("--centered-disk-size", `${size}px`);

    if (channel) {
      channel.style.top =
        `${Math.max(0, bounds.top - parent.top - 44)}px`;
    }
  }

  function reroute(index) {
    if (index === highlighted) return;
    highlighted = index;

    margins.forEach((margin, side) => {
      const nodes = [...margin.querySelectorAll(".margin-node")];
      const leaders = [...margin.querySelectorAll(".margin-leader")];

      nodes.forEach((point, i) => {
        const top = 12 + ((index * 13 + i * 27 + side * 19) % 70);
        const left = side ? 55 - i * 8 : 24 + i * 12;

        point.style.top = `${top}%`;
        point.style.left = `${left}%`;

        const leader = leaders[i];
        leader.style.top = `${top}%`;
        leader.style.left = `${left}%`;
        leader.style.width = `${24 + ((index + i + side) % 4) * 9}px`;
        leader.style.transform =
          `rotate(${side ? -1 : 1 * (i + 1)}deg)`;
      });

      const bracket = margin.querySelector(".margin-bracket");
      const scope = margin.querySelector(".margin-scope");

      bracket.style.top = `${18 + index % 4 * 14}%`;
      bracket.style.left = side ? "18%" : "58%";

      scope.style.top = `${52 - index % 3 * 12}%`;
      scope.style.left = side ? "-12px" : "24%";
      scope.style.transform = `rotate(${index * 17 + side * 70}deg)`;
    });
  }

  window.addEventListener("portfolio:highlight", (event) => {
    reroute(event.detail.index);
  });

  window.addEventListener("resize", layout);

  if ("ResizeObserver" in window && memory) {
    const observer = new ResizeObserver(layout);
    observer.observe(memory);
    if (art) observer.observe(art);
  }

  if (art) {
    const observer = new MutationObserver(layout);
    observer.observe(art, {
      attributes: true,
      attributeFilter: ["hidden"],
    });
  }

  layout();

  const active = get("station-list")?.querySelector(
    '[aria-current="location"]'
  );

  const buttons = [...document.querySelectorAll(".station-button")];
  reroute(Math.max(0, buttons.indexOf(active)));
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

    const animation = element.animate(frames, {
      duration: 150,
      delay,
      easing: "cubic-bezier(.16,1,.3,1)",
      fill: "both",
    });

    animations.push(animation);
    animation.finished.then(() => animation.cancel()).catch(() => {});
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

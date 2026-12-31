/* ==========================================================
   SUBSECTION INSPECTOR

   - Connects to the clicked subsection.
   - No synthetic anchor/header box.
   - Draggable and resizable detail panels.
   - Background click / Escape returns to the folder.
   ========================================================== */

let openInspector = null;

export function openArtworkInspector(box, opener) {
  if (!openInspector) {
    console.warn("Install the section-box inspector before opening it.");
    return;
  }

  openInspector(box, opener);
}

export function installSectionBoxes(registerSection) {
  const reducedMotion = matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  const validSizes = new Set(["small", "medium", "large", "full"]);

  let dialog;
  let scroll;
  let canvas;
  let source;
  let lineLayer;
  let returnFocus;
  let sourceBounds;
  let panels = [];
  let drag = null;
  let frame = 0;
  let animations = new Set();
  let generation = 0;
   let closing = false;

  function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = String(text ?? "");
    return node;
  }

  function safeImage(value) {
    if (typeof value !== "string" || !value.trim()) return null;

    try {
      const url = new URL(value, document.baseURI);

      return ["http:", "https:"].includes(url.protocol)
        ? url.href
        : null;
    } catch {
      return null;
    }
  }

  function cancelAnimations() {
    animations.forEach((animation) => animation.cancel());
    animations.clear();
  }

  function animate(node, frames, delay = 0) {
    if (reducedMotion.matches || !node.animate) return;

    const animation = node.animate(frames, {
      duration: 450,
      delay,
      easing: "cubic-bezier(.16,1,.3,1)",
      fill: "both",
    });

    animations.add(animation);

    animation.finished.then(() => {
      animations.delete(animation);
      animation.cancel();
    }).catch(() => {
      animations.delete(animation);
    });
  }

  function renderBlocks(blocks, target) {
    (Array.isArray(blocks) ? blocks : []).forEach((block) => {
      if (!block) return;

      if (block.type === "text") {
        target.append(element("p", "box-text", block.body));
      }

      if (block.type === "caption") {
        target.append(
          element("p", "box-caption", block.body ?? block.caption)
        );
      }

      if (block.type === "image") {
        const figure = element("figure", "box-image-block");

        figure.dataset.size = validSizes.has(block.size)
          ? block.size
          : "full";

        const url = safeImage(block.src);

        if (url) {
          const image = element("img", "box-image");
          image.alt = block.alt || "";
          image.decoding = "async";

          image.addEventListener("load", scheduleLines, { once: true });

          image.addEventListener("error", () => {
            image.replaceWith(
              element("p", "box-caption", "Image unavailable")
            );
            scheduleLines();
          }, { once: true });

          image.src = url;
          figure.append(image);
        } else {
          figure.append(
            element("p", "box-caption", "Invalid image path")
          );
        }

        if (block.caption) {
          figure.append(
            element("figcaption", "box-caption", block.caption)
          );
        }

        target.append(figure);
      }
    });
  }

  function makeSubsection(box, interactive = true) {
    const card = element("article", "subsection-box");
    card.dataset.width = box.width === "full" ? "full" : "half";

    const header = element("header", "subsection-header");

    if (box.label) {
      header.append(element("span", "subsection-tag", box.label));
    }

    header.append(
      element("h3", "subsection-title", box.title || "Untitled")
    );

    const content = element("div", "subsection-content");
    renderBlocks(box.content, content);
    card.append(header, content);

    if (
      interactive &&
      Array.isArray(box.details) &&
      box.details.length
    ) {
      card.tabIndex = 0;
      card.classList.add("has-details");
      card.setAttribute("aria-haspopup", "dialog");

      const actions = element("div", "subsection-actions");
      const button = element("button", "subsection-open", "Inspect");
      button.type = "button";
      actions.append(button);
      card.append(actions);

      card.addEventListener("click", (event) => {
        if (
          event.target.closest("a, input, textarea, select") ||
          window.getSelection()?.toString()
        ) return;

        open(box, card);
      });

      card.addEventListener("keydown", (event) => {
        if (
          event.target === card &&
          ["Enter", " "].includes(event.key)
        ) {
          event.preventDefault();
          open(box, card);
        }
      });
    }

    return card;
  }

  function ensureDialog() {
    if (dialog) return;

    dialog = element("dialog", "box-inspector inspector-v2");
    dialog.setAttribute("aria-label", "Subsection details");

    const closeButton = element(
      "button",
      "inspector-return",
      "Return to folder"
    );

    closeButton.type = "button";
    closeButton.addEventListener("click", close);

    scroll = element("div", "inspector-scroll");
    canvas = element("div", "inspector-canvas");
    lineLayer = element("div", "inspector-lines");
    lineLayer.setAttribute("aria-hidden", "true");

    scroll.append(canvas);
    dialog.append(scroll, lineLayer, closeButton);
    document.body.append(dialog);

    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close();
    });

    /*
      All empty areas act as the dimmed background.
      Clicks inside a detail panel do not close the inspector.
    */
    dialog.addEventListener("click", (event) => {
      if (event.target.closest(".inspector-panel, .inspector-return")) {
        return;
      }

      close();
    });

    scroll.addEventListener("scroll", scheduleLines, { passive: true });

    window.addEventListener("pointermove", pointerMove);
    window.addEventListener("pointerup", endPointer);
    window.addEventListener("pointercancel", endPointer);
    window.addEventListener("blur", endPointer);

    window.addEventListener("resize", () => {
      if (!dialog.open) return;
      fitPanels();
      scheduleLines();
    });
  }

  function viewportWidth() {
    return Math.max(200, document.documentElement.clientWidth);
  }

  function initialWidth(size) {
    const widths = {
      small: 260,
      medium: 360,
      large: 520,
      full: 720,
    };

    return Math.min(
      widths[size] || 360,
      viewportWidth() - 32
    );
  }

  function overlaps(a, b, gap = 16) {
    return (
      a.x < b.x + b.width + gap &&
      a.x + a.width + gap > b.x &&
      a.y < b.y + b.height + gap &&
      a.y + a.height + gap > b.y
    );
  }

  function positionPanel(panel) {
    panel.node.style.left = `${panel.x}px`;
    panel.node.style.top = `${panel.y}px`;
    panel.node.style.width = `${panel.width}px`;
    panel.node.style.height = `${panel.height}px`;
  }

  /*
    Reserve the clicked subsection's location.
    Place new boxes to its left where possible, otherwise below.
  */
  function arrangePanels() {
    const placed = [];
    const reserved = {
      x: sourceBounds.left,
      y: sourceBounds.top,
      width: sourceBounds.width,
      height: sourceBounds.height,
    };

    panels.forEach((panel) => {
      panel.x = 16;
      panel.y = Math.max(64, sourceBounds.top);

      let attempts = 0;

      while (
        overlaps(panel, reserved) ||
        placed.some((other) => overlaps(panel, other))
      ) {
        panel.y += 24;
        attempts += 1;
        if (attempts > 1500) break;
      }

      positionPanel(panel);
      placed.push(panel);
    });

    updateCanvas();
  }

  function updateCanvas() {
    const bottom = Math.max(
      innerHeight,
      sourceBounds.top + sourceBounds.height + 32,
      ...panels.map((panel) => panel.y + panel.height + 32)
    );

    canvas.style.height = `${bottom}px`;
  }

  function fitPanels() {
    panels.forEach((panel) => {
      panel.width = Math.min(panel.width, viewportWidth() - 32);
      panel.x = Math.max(
        16,
        Math.min(panel.x, viewportWidth() - panel.width - 16)
      );
      positionPanel(panel);
    });

    updateCanvas();
  }

  function makePanel(detail, index) {
    const node = element("article", "inspector-panel");
    const header = element("header", "inspector-panel-header");

    const grip = element(
      "button",
      "inspector-drag-grip",
      detail.title || "Detail"
    );

    grip.type = "button";
    grip.setAttribute(
      "aria-label",
      `Move ${detail.title || "detail panel"}. Use arrow keys to reposition.`
    );

    const body = element("div", "inspector-panel-body");
    renderBlocks(detail.content, body);

    const resize = element("button", "inspector-resize-grip");
    resize.type = "button";

    resize.setAttribute(
      "aria-label",
      `Resize ${detail.title || "detail panel"}. Use arrow keys to resize.`
    );

    header.append(grip);
    node.append(header, body, resize);

    const panel = {
      node,
      x: 16,
      y: 64,
      width: initialWidth(detail.size),
      height: Math.min(620, Math.max(280, innerHeight * 0.68)),
    };

    function begin(event, mode) {
      if (!event.isPrimary || event.button !== 0) return;

      event.preventDefault();
      endPointer();

      drag = {
        panel,
        mode,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        x: panel.x,
        y: panel.y,
        width: panel.width,
        height: panel.height,
        handle: event.currentTarget,
      };

      node.classList.add("is-moving");
      event.currentTarget.focus({ preventScroll: true });

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Window listeners continue the interaction.
      }
    }

    grip.addEventListener("pointerdown", (event) => begin(event, "move"));
    resize.addEventListener("pointerdown", (event) => begin(event, "resize"));

    function keyboard(event, mode) {
      if (!event.key.startsWith("Arrow")) return;
      event.preventDefault();

      const step = event.shiftKey ? 48 : 16;
      const dx = event.key === "ArrowRight"
        ? step
        : event.key === "ArrowLeft" ? -step : 0;
      const dy = event.key === "ArrowDown"
        ? step
        : event.key === "ArrowUp" ? -step : 0;

      if (mode === "move") {
        panel.x = Math.max(
          16,
          Math.min(panel.x + dx, viewportWidth() - panel.width - 16)
        );
        panel.y = Math.max(16, panel.y + dy);
      } else {
        panel.width = Math.max(
          200,
          Math.min(panel.width + dx, viewportWidth() - panel.x - 16)
        );
        panel.height = Math.max(180, panel.height + dy);
      }

      positionPanel(panel);
      updateCanvas();
      scheduleLines();
    }

    grip.addEventListener("keydown", (event) => keyboard(event, "move"));
    resize.addEventListener("keydown", (event) => keyboard(event, "resize"));

    node.dataset.panelNumber = String(index + 1);
    return panel;
  }

  function pointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const panel = drag.panel;

    if (drag.mode === "move") {
      panel.x = Math.max(
        16,
        Math.min(drag.x + dx, viewportWidth() - panel.width - 16)
      );

      panel.y = Math.max(16, drag.y + dy);
    } else {
      panel.width = Math.max(
        200,
        Math.min(drag.width + dx, viewportWidth() - panel.x - 16)
      );

      panel.height = Math.max(180, drag.height + dy);
    }

    positionPanel(panel);
    updateCanvas();
    scheduleLines();
  }

  function endPointer() {
    if (!drag) return;

    const previous = drag;
    drag = null;

    previous.panel.node.classList.remove("is-moving");

    try {
      if (previous.handle.hasPointerCapture(previous.pointerId)) {
        previous.handle.releasePointerCapture(previous.pointerId);
      }
    } catch {
      // Pointer capture may already be released.
    }
  }

  function addLine(x1, y1, x2, y2, replay, delay) {
    const outer = element("div", "inspector-line");
    const inner = element("span");

    const dx = x2 - x1;
    const dy = y2 - y1;

    outer.style.left = `${x1}px`;
    outer.style.top = `${y1}px`;
    outer.style.width = `${Math.hypot(dx, dy)}px`;
    outer.style.rotate = `${Math.atan2(dy, dx) * 180 / Math.PI}deg`;

    outer.append(inner);
    lineLayer.append(outer);

    if (replay) {
      animate(
        inner,
        [
          { transform: "scaleX(0)", offset: 0 },
          { transform: "scaleX(1)", offset: 0.9 },
          { transform: "scaleX(1)", opacity: 0.8, offset: 0.95 },
          { transform: "scaleX(1)", opacity: 1, offset: 1 },
        ],
        delay
      );
    }
  }

  function drawLines(replay = false) {
    if (!dialog?.open || !source) return;

    lineLayer.replaceChildren();

    const origin = source.getBoundingClientRect();

    panels.forEach((panel, index) => {
      const bounds = panel.node.getBoundingClientRect();

      const left = bounds.left + bounds.width / 2 < origin.left + origin.width / 2;

      const startX = left ? origin.left : origin.right;
      const startY = origin.top + origin.height / 2;

      const endX = left ? bounds.right : bounds.left;
      const endY = bounds.top + 24;

      const direction = left ? -1 : 1;
      const elbow1 = startX + direction * 24;
      const elbow2 = endX - direction * 24;

      /*
        Source card → horizontal → diagonal → horizontal → panel.
      */
      addLine(
  startX, startY,
  elbow1, startY,
  replay,
  index * 25
);

addLine(
  elbow1, startY,
  elbow2, endY,
  replay,
  100 + index * 25
);

addLine(
  elbow2, endY,
  endX, endY,
  replay,
  200 + index * 25
);
    });
  }

  function scheduleLines() {
    if (!dialog?.open || frame) return;

    frame = requestAnimationFrame(() => {
      frame = 0;
      drawLines(false);
    });
  }

  function copySource(opener) {
    const card = opener.closest(
      ".illustration-card, .subsection-box, .card"
    ) || opener;

    sourceBounds = card.getBoundingClientRect();

    source = card.cloneNode(true);
    source.classList.add("inspector-source");

    /*
      Remove duplicate ids and disable interactions in the visual copy.
      The original remains the focus-restoration target.
    */
    source.removeAttribute("id");
    source.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    source.inert = true;
    source.setAttribute("aria-hidden", "true");

    Object.assign(source.style, {
      position: "absolute",
      left: `${sourceBounds.left}px`,
      top: `${sourceBounds.top}px`,
      width: `${sourceBounds.width}px`,
      height: `${sourceBounds.height}px`,
      margin: "0",
    });

    canvas.append(source);
  }

  function open(box, opener) {
    if (!(opener instanceof HTMLElement)) return;

ensureDialog();
closing = false;
dialog.classList.remove("is-returning");
generation += 1;
    const current = generation;

    cancelAnimations();
    endPointer();

    if (frame) cancelAnimationFrame(frame);
    frame = 0;

    returnFocus = opener;
    canvas.replaceChildren();
    lineLayer.replaceChildren();
    panels = [];

    copySource(opener);

    const details = Array.isArray(box.details) ? box.details : [];

    panels = details.map((detail, index) => {
      const panel = makePanel(detail, index);
      canvas.append(panel.node);
      return panel;
    });

    if (!dialog.open) dialog.showModal();

    scroll.scrollTop = 0;
    arrangePanels();

    dialog.querySelector(".inspector-return").focus({
      preventScroll: true,
    });

    panels.forEach((panel, index) => {
      animate(
        panel.node,
        [
          { transform: "scale(0.92)", opacity: 0, offset: 0 },
          { transform: "scale(1)", opacity: 1, offset: 0.9 },
          { transform: "scale(1)", opacity: 0.9, offset: 0.95 },
          { transform: "scale(1)", opacity: 1, offset: 1 },
        ],
        Math.min(index, 3) * 15
      );
    });

    requestAnimationFrame(() => {
      if (generation === current && dialog.open) drawLines(true);
    });
  }

async function close() {
  if (!dialog?.open || closing) return;

  closing = true;

  const currentGeneration = ++generation;

  cancelAnimations();
  endPointer();

  if (frame) cancelAnimationFrame(frame);
  frame = 0;

  dialog.classList.add("is-returning");

  const closingAnimations = [];

  function exitAnimation(node, keyframes, duration, delay = 0) {
    if (
      !node ||
      reducedMotion.matches ||
      typeof node.animate !== "function"
    ) {
      return;
    }

    const animation = node.animate(keyframes, {
      duration,
      delay,
      easing: "cubic-bezier(.65,0,.35,1)",
      fill: "both",
    });

    animations.add(animation);
    closingAnimations.push(animation);
  }

  /*
    Shrink and fade the panels from their current visual state.
    Capturing that state avoids jumps if opening was interrupted.
  */
  panels.forEach((panel, index) => {
    const computed = getComputedStyle(panel.node);

    exitAnimation(
      panel.node,
      [
        {
          transform: computed.transform,
          opacity: computed.opacity,
        },
        {
          transform: "scale(0.96)",
          opacity: 0,
        },
      ],
      400,
      Math.min(index, 3) * 12
    );
  });

  /*
    Retract the connectors toward the selected subsection.
    The final segment retracts first.
  */
  [...lineLayer.querySelectorAll(".inspector-line > span")]
    .forEach((line, index) => {
      const computed = getComputedStyle(line);
      const segment = index % 3;

      exitAnimation(
        line,
        [
          {
            transform: computed.transform,
            opacity: computed.opacity,
          },
          {
            transform: "scaleX(0)",
            opacity: 0,
          },
        ],
        320,
        (2 - segment) * 18
      );
    });

  // Remove the bright source copy as the gallery returns.
  if (source) {
    exitAnimation(
      source,
      [{ opacity: 1 }, { opacity: 0 }],
      400,
      24
    );
  }

  try {
    await Promise.all(
      closingAnimations.map((animation) => animation.finished)
    );
  } catch {
    // Another opening or cleanup cancelled this closing sequence.
  }

  if (currentGeneration !== generation) return;

  cancelAnimations();

  dialog.close();
  dialog.classList.remove("is-returning");
  closing = false;

  if (
    returnFocus instanceof HTMLElement &&
    returnFocus.isConnected
  ) {
    returnFocus.focus({ preventScroll: true });
  }
}

  openInspector = open;

  registerSection("boxes", (section) => {
    const wrapper = element("div", "subsection-grid");
    const grid = element("div", "subsection-grid-inner");

    const boxes = Array.isArray(section.boxes) ? section.boxes : [];

    if (!boxes.length) {
      grid.append(element("p", "box-empty", "No subsections added yet."));
    } else {
      boxes.forEach((box) => grid.append(makeSubsection(box)));
    }

    wrapper.append(grid);
    return wrapper;
  });
}

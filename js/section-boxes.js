/* ==========================================================
   FLEXIBLE SUBSECTIONS AND FOCUSED DETAIL PANELS
   ========================================================== */
let openInspector = null;

export function openArtworkInspector(box, opener) {
  if (typeof openInspector !== "function") {
    console.warn("The subsection inspector has not been initialized.");
    return;
  }

  openInspector(box, opener);
}

export function installSectionBoxes(registerSection) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const sizes = new Set(["small", "medium", "large", "full"]);

  let inspector = null;
  let scrollArea = null;
  let board = null;
  let anchor = null;
  let connectors = null;
  let closeButton = null;

  let animations = new Set();
  let version = 0;
  let returnFocus = null;
  let drag = null;
  let resizeObserver = null;
  let layoutFrame = 0;

  function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = String(text ?? "");
    return node;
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

  function stopAnimations() {
    animations.forEach((animation) => animation.cancel());
    animations.clear();
  }

  /*
    Smooth movement, followed by one tiny opacity dip.
    No positional jitter or repeated flashing.
  */
  function animate(node, from, to, duration = 220, delay = 0) {
    if (reducedMotion.matches || !node.animate) return null;

    const animation = node.animate(
      [
        {
          ...from,
          offset: 0,
          easing: "cubic-bezier(.16,1,.3,1)",
        },
        {
          ...to,
          opacity: 1,
          offset: 0.86,
          easing: "steps(1,end)",
        },
        {
          ...to,
          opacity: 0.82,
          offset: 0.94,
          easing: "steps(1,end)",
        },
        {
          ...to,
          opacity: 1,
          offset: 1,
        },
      ],
      { duration, delay, fill: "both" }
    );

    animations.add(animation);

    animation.finished.then(() => {
      animations.delete(animation);
      animation.cancel();
    }).catch(() => animations.delete(animation));

    return animation;
  }

  function renderBlocks(blocks, target) {
    const content = Array.isArray(blocks) ? blocks : [];

    content.forEach((block) => {
      if (!block || typeof block !== "object") return;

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
        figure.dataset.size = sizes.has(block.size) ? block.size : "full";

        const url = imageUrl(block.src);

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
            element("p", "box-caption", "Add a valid image path.")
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

  function makeBox(box, interactive = true) {
    const article = element("article", "subsection-box");
    article.dataset.width = box.width === "full" ? "full" : "half";

    const header = element("header", "subsection-header");

    if (box.label) {
      header.append(element("span", "subsection-tag", box.label));
    }

    header.append(element("h3", "subsection-title", box.title || "Untitled"));

    const content = element("div", "subsection-content");
    renderBlocks(box.content, content);

    article.append(header, content);

    const details = Array.isArray(box.details) ? box.details : [];

    if (interactive && details.length) {
      article.classList.add("has-details");
      article.tabIndex = 0;
      article.setAttribute("aria-haspopup", "dialog");

      const actions = element("div", "subsection-actions");
      const button = element("button", "subsection-open", "Inspect");
      button.type = "button";
      actions.append(button);
      article.append(actions);

      article.addEventListener("click", (event) => {
        if (
          event.target.closest("a, input, textarea, select") ||
          window.getSelection()?.toString()
        ) return;

        open(box, article);
      });

      article.addEventListener("keydown", (event) => {
        if (
          event.target === article &&
          (event.key === "Enter" || event.key === " ")
        ) {
          event.preventDefault();
          open(box, article);
        }
      });
    }

    return article;
  }

  function ensureInspector() {
    if (inspector) return;

    inspector = element("dialog", "box-inspector");
    inspector.setAttribute("aria-labelledby", "box-inspector-title");

    const shell = element("div", "box-inspector-shell");
    const toolbar = element("div", "box-inspector-toolbar");

    const title = element("p", "", "Subsection detail");
    title.id = "box-inspector-title";

    closeButton = element("button", "box-inspector-close", "Return to folder");
    closeButton.type = "button";
    closeButton.addEventListener("click", close);

    toolbar.append(title, closeButton);

    scrollArea = element("div", "box-inspector-scroll");
    anchor = element("div", "box-inspector-anchor");
    board = element("div", "box-detail-board");
    connectors = element("div", "box-connector-layer");
    connectors.setAttribute("aria-hidden", "true");

    scrollArea.append(connectors, anchor, board);
    shell.append(toolbar, scrollArea);
    inspector.append(shell);
    document.body.append(inspector);

    inspector.addEventListener("cancel", (event) => {
      event.preventDefault();
      close();
    });

    inspector.addEventListener("click", (event) => {
      if (event.target === inspector) close();
    });

    inspector.addEventListener("close", () => {
      stopAnimations();
      endDrag();
    });

    scrollArea.addEventListener("scroll", scheduleLines, { passive: true });
    window.addEventListener("resize", scheduleLines);

    window.addEventListener("pointermove", moveDrag);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    window.addEventListener("blur", endDrag);

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(scheduleLines);
      resizeObserver.observe(board);
      resizeObserver.observe(anchor);
    }

    reducedMotion.addEventListener("change", () => {
      stopAnimations();
      scheduleLines();
    });
  }

  function makeDetail(detail, index) {
    const panel = element("article", "box-detail-panel");
    panel.dataset.size = sizes.has(detail.size) ? detail.size : "medium";

    const header = element(
      "header",
      "subsection-header box-detail-header"
    );

    header.tabIndex = 0;
    header.setAttribute(
      "aria-label",
      `${detail.title || "Detail panel"}. Drag to rearrange. Use arrow keys to move between layout slots.`
    );

    if (detail.label) {
      header.append(element("span", "subsection-tag", detail.label));
    }

    header.append(
      element("h3", "subsection-title", detail.title || "Detail")
    );

    const content = element("div", "box-detail-content");
    content.dataset.reference =
      `FILE / ${String(index + 1).padStart(2, "0")}`;

    renderBlocks(detail.content, content);
    panel.append(header, content);

    header.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0) return;

      event.preventDefault();
      endDrag();

      drag = {
        panel,
        header,
        id: event.pointerId,
      };

      panel.classList.add("is-dragging");
      header.focus({ preventScroll: true });

      try {
        header.setPointerCapture(event.pointerId);
      } catch {
        // Window listeners still handle pointer movement.
      }
    });

    header.addEventListener("keydown", (event) => {
      const panels = [...board.children];
      const current = panels.indexOf(panel);

      const backward = ["ArrowLeft", "ArrowUp"].includes(event.key);
      const forward = ["ArrowRight", "ArrowDown"].includes(event.key);

      if (!backward && !forward) return;

      event.preventDefault();

      if (backward && current > 0) {
        board.insertBefore(panel, panels[current - 1]);
      } else if (forward && current < panels.length - 1) {
        panels[current + 1].after(panel);
      }

      header.focus({ preventScroll: true });
      scheduleLines();
    });

    return panel;
  }

  function moveDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;

    const target = document.elementsFromPoint(
      event.clientX,
      event.clientY
    ).map((node) => node.closest?.(".box-detail-panel"))
      .find((panel) => panel && panel !== drag.panel);

    if (!target || !board.contains(target)) return;

    const bounds = target.getBoundingClientRect();
    const after = event.clientY > bounds.top + bounds.height / 2;

    if (after) target.after(drag.panel);
    else board.insertBefore(drag.panel, target);

    scheduleLines();
  }

  function endDrag() {
    if (!drag) return;

    const previous = drag;
    drag = null;

    previous.panel.classList.remove("is-dragging");

    try {
      if (previous.header.hasPointerCapture(previous.id)) {
        previous.header.releasePointerCapture(previous.id);
      }
    } catch {
      // Capture may already be released.
    }

    scheduleLines();
  }

  function scheduleLines() {
    if (!inspector?.open || layoutFrame) return;

    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      drawLines(false);
    });
  }

  function segment(x1, y1, x2, y2, replay, delay) {
    const outer = element("div", "box-connector-segment");
    const inner = element("span");

    const dx = x2 - x1;
    const dy = y2 - y1;

    outer.style.left = `${x1}px`;
    outer.style.top = `${y1}px`;
    outer.style.width = `${Math.hypot(dx, dy)}px`;
    outer.style.rotate = `${Math.atan2(dy, dx) * 180 / Math.PI}deg`;

    outer.append(inner);
    connectors.append(outer);

    if (replay) {
      animate(
        inner,
        { transform: "scaleX(0)" },
        { transform: "scaleX(1)" },
        180,
        delay
      );
    }
  }

  function drawLines(replay) {
    if (!inspector?.open) return;

    connectors.replaceChildren();

    const origin = scrollArea.getBoundingClientRect();
    const initial = anchor.getBoundingClientRect();
    const offsetY = scrollArea.scrollTop;

    [...board.children].forEach((panel, index) => {
      const bounds = panel.getBoundingClientRect();

      const startX = initial.left - origin.left + initial.width / 2;
      const startY = initial.bottom - origin.top + offsetY - 14;

      const endX = bounds.left - origin.left + Math.min(36, bounds.width / 2);
      const endY = bounds.top - origin.top + offsetY + 24;

      const direction = endX >= startX ? 1 : -1;
      const firstX = startX + direction * 28;
      const lastX = endX - direction * 24;

      /*
        Exactly three segments:
        horizontal → slanted → horizontal.
      */
      segment(startX, startY, firstX, startY, replay, 60 + index * 10);
      segment(firstX, startY, lastX, endY, replay, 95 + index * 10);
      segment(lastX, endY, endX, endY, replay, 130 + index * 10);
    });
  }

  function open(box, opener) {
    ensureInspector();

    const currentVersion = ++version;
    stopAnimations();
    endDrag();

    if (layoutFrame) cancelAnimationFrame(layoutFrame);
    layoutFrame = 0;

    returnFocus = opener;

    anchor.replaceChildren(makeBox(box, false));

    const details = Array.isArray(box.details) ? box.details : [];
    board.replaceChildren(
      ...details.map((detail, index) => makeDetail(detail, index))
    );

    document.getElementById("box-inspector-title").textContent =
      box.title || "Subsection detail";

    if (!inspector.open) inspector.showModal();

    scrollArea.scrollTop = 0;
    closeButton.focus({ preventScroll: true });

    [...board.children].forEach((panel, index) => {
      animate(
        panel,
        { transform: "scale(0.92)", opacity: 0 },
        { transform: "scale(1)", opacity: 1 },
        220,
        Math.min(index, 3) * 15
      );
    });

    requestAnimationFrame(() => {
      if (currentVersion !== version || !inspector.open) return;
      drawLines(true);
    });
  }

  function close() {
    version += 1;
    stopAnimations();
    endDrag();

    if (layoutFrame) cancelAnimationFrame(layoutFrame);
    layoutFrame = 0;

    inspector?.close();

    if (returnFocus instanceof HTMLElement && returnFocus.isConnected) {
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
      boxes.forEach((box) => grid.append(makeBox(box)));
    }

    wrapper.append(grid);
    return wrapper;
  });
}

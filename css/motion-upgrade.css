/* ==========================================================
   1. TIMING AND PARALLAX
   ========================================================== */

:root {
  --duration-brake: 1200ms;
  --duration-folder-in: 360ms;
  --duration-folder-out: 300ms;
  --duration-frame: 260ms;

  --parallax-art-x: 0px;
  --parallax-art-y: 0px;
  --parallax-margin-x: 0px;
  --parallax-margin-y: 0px;
}

/* ==========================================================
   2. ONE ALIGNED ARTWORK GROUP

   Layout-details.js may still write old positioning values.
   These rules deliberately replace those values.
   ========================================================== */

.memory-field {
  overflow: visible;
}

.artwork-group {
  position: absolute;
  top: 8%;
  left: 0;
  right: 0;
  height: 68%;
  min-height: 360px;
  isolation: isolate;
}

.artwork-viewport {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--surface);
}

/* Artwork reaches the right edge of the memory column. */
.artwork-group .art-field {
  position: absolute !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  min-height: 0 !important;
}

.artwork-group .background-image {
  transform: none !important;
}

/* Centered disk; rotation still belongs to disk-rotor. */
.artwork-group .disk-stage {
  position: absolute !important;
  top: 50% !important;
  left: 50% !important;
  right: auto !important;
  bottom: auto !important;

  width: var(--aligned-disk-size, 280px) !important;
  height: var(--aligned-disk-size, 280px) !important;

  transform: translate(-50%, -50%) !important;
  z-index: 3;
}

.disk-rotor {
  opacity: 1;
  transition: opacity 180ms cubic-bezier(.65,0,.35,1);
}

/* Wave is centered on and clipped by the artwork viewport. */
.artwork-group .signal-field {
  position: absolute !important;
  inset: 0 !important;
  z-index: 2;
  overflow: hidden;
  pointer-events: none;
}

.artwork-group .signal-baseline {
  top: 50%;
}

.artwork-group .signal-layer {
  inset: 0;
  align-items: center;
}

/* Top rule and label share the panel's edges. */
.artwork-group > .leader-one {
  position: absolute;
  top: -30px !important;
  left: 0 !important;
  width: calc(100% - 170px) !important;
  height: 1px;
  z-index: 4;
}

.artwork-group > .memory-readout-top {
  position: absolute;
  top: -43px !important;
  right: 0 !important;
  left: auto !important;

  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 0 !important;
  background: transparent !important;
  z-index: 4;
}

.memory-readout-top strong {
  font-size: 24px;
}

/* Stray bracket is now attached to the panel corner. */
.artwork-group > .calibration-mark {
  position: absolute;
  top: 0 !important;
  right: 0 !important;
  width: 18px;
  height: 18px;
  z-index: 5;
  pointer-events: none;
}

/* All foreground geometry moves together. */
html.parallax-enabled .artwork-group {
  translate: var(--parallax-art-x) var(--parallax-art-y);
  will-change: translate;
}

html.parallax-enabled .margin-instruments {
  translate: var(--parallax-margin-x) var(--parallax-margin-y);
  will-change: translate;
}

/* ==========================================================
   3. YEAR AND CLOCK
   ========================================================== */

.year-counter {
  display: inline-flex;
  width: max-content;
  justify-self: start;
  flex: 0 0 auto;
}

.year-digit {
  flex: 0 0 42px;
  width: 42px;
}

.portfolio-clock {
  display: flex;
  align-items: center;
  gap: 3px;
  margin-top: 2px;
}

.clock-group {
  display: flex;
  border: 1px solid var(--line);
}

.clock-digit {
  position: relative;
  display: grid;
  place-items: center;
  width: 19px;
  height: 30px;
  border-right: 1px solid var(--line);
  background: var(--surface);
  color: var(--cream);
  font-family: var(--font-mono);
  font-size: 16px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.clock-digit:last-child {
  border-right: 0;
}

.clock-digit::after {
  content: "";
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--line);
  opacity: 0.45;
}

.clock-separator {
  width: 6px;
  text-align: center;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 14px;
}

.clock-label {
  margin: 0;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 13px;
}

/* ==========================================================
   4. MARGIN LABEL CLEANUP

   Readouts use a fixed clear area below the bus connection list.
   ========================================================== */

.margin-instruments .margin-readout {
  top: auto !important;
  bottom: 0;
  left: 14px !important;
  right: 14px;
  max-width: none;

  padding-top: 12px;
  border-top: 1px solid var(--line);
  background: var(--black);
}

.margin-instruments .margin-readout-detail {
  display: block;
  margin-top: 3px;
}

.margin-instruments .margin-section-name {
  max-width: 140px;
}

.margin-instruments .margin-connection {
  max-width: 90px;
}

/* ==========================================================
   5. FOLDER: FRAME FIRST, THEN CONTENT

   The frame is animated in JavaScript.
   Content has a separate create/hold/correct sequence.
   ========================================================== */

.folder-frame.sequence-opening .folder-heading,
.folder-frame.sequence-opening .folder-reference,
.folder-frame.sequence-opening .folder-body,
.folder-frame.sequence-opening .folder-footer {
  animation: folder-content-in 360ms linear both;
}

.folder-frame.sequence-closing .folder-heading,
.folder-frame.sequence-closing .folder-reference,
.folder-frame.sequence-closing .folder-body,
.folder-frame.sequence-closing .folder-footer {
  animation: folder-content-out 300ms linear both;
}

@keyframes folder-content-in {
  0%, 35% {
    visibility: hidden;
    transform: translateX(10px);
  }

  36%, 67% {
    visibility: visible;
    transform: translateX(10px);
  }

  79%, 94% {
    visibility: visible;
    transform: translateX(0);
  }

  97% {
    visibility: visible;
    transform: translateX(1px);
  }

  100% {
    visibility: visible;
    transform: translateX(0);
  }
}

@keyframes folder-content-out {
  0% {
    visibility: visible;
    transform: translateX(0);
  }

  24%, 51% {
    visibility: visible;
    transform: translateX(10px);
  }

  65%, 100% {
    visibility: hidden;
    transform: translateX(10px);
  }
}

/* ==========================================================
   6. RESPONSIVE AND REDUCED MOTION
   ========================================================== */

@media (max-width: 760px) {
  .artwork-group {
    top: 10%;
    height: 72%;
    min-height: 0;
  }

  .year-digit {
    flex-basis: 34px;
    width: 34px;
  }
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --duration-brake: 0ms;
    --duration-folder-in: 60ms;
    --duration-folder-out: 60ms;
  }

  .disk-rotor {
    opacity: 1 !important;
    transition: none;
  }

  html.parallax-enabled .artwork-group,
  html.parallax-enabled .margin-instruments {
    translate: none;
    will-change: auto;
  }

  .folder-frame.sequence-opening .folder-heading,
  .folder-frame.sequence-opening .folder-reference,
  .folder-frame.sequence-opening .folder-body,
  .folder-frame.sequence-opening .folder-footer,
  .folder-frame.sequence-closing .folder-heading,
  .folder-frame.sequence-closing .folder-reference,
  .folder-frame.sequence-closing .folder-body,
  .folder-frame.sequence-closing .folder-footer {
    animation: none;
  }
}

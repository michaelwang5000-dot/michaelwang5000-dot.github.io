/* ==========================================================
   CREATE → HOLD → CORRECT

   - Create lands slightly misaligned.
   - Hold lasts 80 ms.
   - Correction takes 40 ms.
   - Final 20 ms gives a subtle 1px alignment chatter.

   No repeated brightness flashes.
   ========================================================== */

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function instrumentSequence(frames, requestedDuration = 260) {
  const first = { ...frames[0] };
  const last = { ...frames[frames.length - 1] };

  delete first.offset;
  delete last.offset;

  if (reducedMotion.matches) {
    return {
      frames: [last, last],
      duration: 60,
    };
  }

  const duration = Math.max(240, Number(requestedDuration) || 260);
  const createTime = duration - 140;

  const holdEnd = (createTime + 80) / duration;
  const correctionEnd = (createTime + 120) / duration;

  const wrong = { ...last };
  const chatter = { ...last };

  const endTransform = String(last.transform || "none");

  if (endTransform.includes("scaleX(1)")) {
    wrong.transform = "scaleX(0.94)";
    chatter.transform = "scaleX(0.995)";
  } else if (endTransform.includes("scaleY(1)")) {
    wrong.transform = "scaleY(0.88)";
    chatter.transform = "scaleY(0.995)";
  } else if (endTransform === "scale(1)") {
    wrong.transform = "scale(0.88)";
    chatter.transform = "scale(0.995)";
  } else if (last.clipPath) {
    wrong.clipPath = "inset(0 10px 0 0)";
    chatter.clipPath = "inset(0 1px 0 0)";
  } else {
    const base = endTransform === "none" ? "" : endTransform;

    wrong.transform = `${base} translateX(10px)`.trim();
    chatter.transform = `${base} translateX(1px)`.trim();
  }

  return {
    duration,
    frames: [
      {
        ...first,
        offset: 0,
        easing: "cubic-bezier(.16,1,.3,1)",
      },
      {
        ...wrong,
        offset: createTime / duration,
        easing: "linear",
      },
      {
        ...wrong,
        offset: holdEnd,
        easing: "cubic-bezier(.16,1,.3,1)",
      },
      {
        ...last,
        offset: correctionEnd,
        easing: "steps(1,end)",
      },
      {
        ...chatter,
        offset: Math.min(0.99, correctionEnd + 10 / duration),
        easing: "steps(1,end)",
      },
      {
        ...last,
        offset: 1,
      },
    ],
  };
}

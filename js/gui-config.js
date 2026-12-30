/* ==========================================================
   GUI CONFIGURATION
   Content stays in data.js.
   Dimensions and animation durations stay in styles.css.
   ========================================================== */


export const GUI = {
  background: {
    enabled: true,
    image: "assets/background.png",

    /*
      Higher imageOpacity makes the artwork more visible.
      Higher tintOpacity darkens it with the site's warm black.
    */
    imageOpacity: 0.85,
    tintOpacity: 0.18,

    // CSS object-position.
    position: "center",

    /*
      "cover" fills the rectangle, potentially cropping.
      "contain" shows the complete artwork with empty space around it.
    */
    fit: "cover",
  },

  accents: [
    "#E9A93B",
    "#E05245",
    "#E4691F",
    "#3FA9A0",
  ],

  folder: {
    minimumWidth: 340,
    maximumWidth: 1100,
    screenMargin: 56,
    keyboardStep: 32,
  },

  calibration: {
    enabled: true,
    interval: 6500,
  },
};

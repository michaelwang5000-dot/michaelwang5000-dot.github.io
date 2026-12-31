import { openArtworkInspector } from "./section-boxes.js";
/* ==========================================================
   1. ASSET PATHS

   Paths are relative to index.html.

   Supply your own disk and logo images.
   Missing images leave the disk placeholder / empty logo slot.
   One disk image can serve both themes.
   ========================================================== */
export const assets = {
  diskDark: "assets/FM_Floppy_centered_circle.png",
  diskLight: "assets/FM_Floppy_centered_circle.png",
  logo: "assets/王涛HollowBorderVertical.png",
};

/* ==========================================================
   CONTENT
   Enable 3–12 sections.
   Types: prose, entries, projects, keyvalue, links, custom.
   ========================================================== */

export const SITE = {
  name: "Michael Wang",

  meta: {
    title: "Michael Wang | Portfolio",
    description:
      "Portfolio",
  },

  hero: {
    eyebrow: "Student · Electrical Engineer · Third Rate Artist",
    role: "",
    summary:
      "I'm interested in anything involving designing and creating.",
    exploreSection: "projects",
    resumeUrl: "",
  },

  receiver: {
    title: "Portfolio receiver",
    help:
      "Move the tuner to open its folder.",
    band: "FM / INDEX",
    frequencyMin: 88,
    frequencyMax: 108,
  },

  sections: [
    {
      id: "about",
      nav: "About",
      title: "About me",
      type: "prose",
      enabled: true,
      eyebrow: "Introduction",
      paragraphs: [
        "I'm a student at the University of Michigan studying Electrical Engineering.",
        "Outside of class, I enjoy working on personal projects, reading books, watching shows, and illustrating.",
      ],
    },

    {
      id: "experience",
      nav: "Experience",
      title: "Experience",
      type: "entries",
      enabled: true,
      eyebrow: "What I've been doing",
      entries: [
        {
          title: "Your Job Title",
          organization: "Organization Name",
          dates: "June 2025 — Present",
          points: [
            "Describe something you accomplished in this role.",
            "Explain how your work helped your team or organization.",
            "Include measurable results when you have them.",
          ],
        },
        {
          title: "Student",
          organization: "University of Michigan",
          dates: "2024 — 2028",
          points: [
            "Studying your major or area of interest.",
            "Relevant coursework: Course One, Course Two, Course Three.",
          ],
        },
      ],
    },

{
  id: "projects",
  nav: "Projects",
  title: "MCU Project",
  type: "boxes",
  enabled: true,
  eyebrow: "Things I've built",

  boxes: [
    {
      title: "STM32 Through-Hole System-on-Module",
      label: "EMBEDDED HARDWARE / IN PROGRESS",
      width: "full",

      content: [
        {
          type: "text",
          body:
            "I'm designing a modular STM32F401-based microcontroller board in Altium Designer. The goal is to separate the core microcontroller circuitry from application-specific hardware, allowing the same module to be used with two planned carrier boards.",
        },
        {
          type: "text",
          body:
            "The module includes external flash, an 8 MHz crystal, a 3.3 V regulator, and an SWD interface for programming and debugging. My work has included developing the schematics, building a component library, and working through the PCB layout.",
        },
        {
          type: "text",
          body:
            "The design originally used castellated edges, but evolved into a through-hole system-on-module. Parts have been ordered, and physical validation is the next step. Firmware bring-up in C++ will follow as the hardware is checked.",
        },
        {
          type: "caption",
          body:
            "STM32F401 / Altium Designer / Through-hole SOM / Parts ordered / Physical validation pending",
        },
      ],

      details: [
        {
          title: "Architecture",
          label: "SYSTEM DESIGN",
          size: "large",

          content: [
            {
              type: "text",
              body:
                "The project separates the reusable MCU core from its carrier boards. The module contains the microcontroller and supporting circuitry, while the planned carriers provide the connections and hardware needed for different applications.",
            },
            {
              type: "text",
              body:
                "Core circuitry includes an STM32F401, external flash, an 8 MHz crystal, a 3.3 V regulator, and SWD programming and debugging access.",
            },
            {
              type: "caption",
              body:
                "A reusable core module with two planned carrier boards.",
            },
          ],
        },

        {
          title: "Design Evolution",
          label: "PCB / INTERFACE",
          size: "medium",

          content: [
            {
              type: "text",
              body:
                "The initial concept used castellated edges to connect the core module to its carrier. The current design instead uses a through-hole interface.",
            },
            {
              type: "text",
              body:
                "The design process has involved schematic development, component-library work, and PCB layout in Altium Designer.",
            },
            {
              type: "caption",
              body:
                "Castellated concept → Through-hole system-on-module",
            },
          ],
        },

        {
          title: "Validation and Bring-Up",
          label: "NEXT STEPS",
          size: "medium",

          content: [
            {
              type: "text",
              body:
                "Parts have been ordered. Physical validation will begin once the hardware is available.",
            },
            {
              type: "text",
              body:
                "Planned checks include inspecting the assembled board, checking for shorts before power-up, verifying the 3.3 V supply, establishing SWD communication, and testing basic firmware operation before integrating the module with a carrier board.",
            },
            {
              type: "caption",
              body:
                "These are planned validation steps, not completed test results.",
            },
          ],
        },
      ],
    },
  ],
},

    {
  id: "skills",
  nav: "Skills",
  title: "Illustrating",
  type: "custom",
  enabled: true,
  eyebrow: "Things I've drawn",
  description:
    "A growing collection of illustrations, sketches, and visual experiments.",

  /*
    Add one entry per artwork.
    Paths are relative to index.html.

    Replace these example entries with your own information.
    Set year and medium to empty strings if you don't need them.
  */
  artworks: [
    {
      title: "Illustration One",
      image: "assets/illustrations/illustration-01.png",
      alt: "Describe what this illustration depicts.",
      year: "",
      medium: "",
      description: "",
    },
    {
      title: "Illustration Two",
      image: "assets/illustrations/illustration-02.png",
      alt: "Describe what this illustration depicts.",
      year: "",
      medium: "",
      description: "",
    },
    {
      title: "Illustration Three",
      image: "assets/illustrations/illustration-03.png",
      alt: "Describe what this illustration depicts.",
      year: "",
      medium: "",
      description: "",
    },
  ],

  /*
    The existing custom renderer calls this function.
    Every artwork entry automatically becomes a gallery card.
  */
render({ createElement }) {
  const gallery = createElement("div", "illustration-gallery");

  const artworks = Array.isArray(this.artworks)
    ? this.artworks
    : [];

  if (!artworks.length) {
    gallery.append(
      createElement(
        "p",
        "illustration-empty",
        "New illustrations will be added here."
      )
    );

    return gallery;
  }

  artworks.forEach((artwork, index) => {
    const title = artwork.title || "Untitled";
    const figure = createElement("figure", "illustration-card");

    const button = createElement(
      "button",
      "illustration-image-link illustration-open-button"
    );

    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", `Inspect ${title}`);

    const image = document.createElement("img");
    image.className = "illustration-image";
    image.alt = artwork.alt || title;
    image.loading = "lazy";
    image.decoding = "async";

    image.addEventListener("error", () => {
      image.replaceWith(
        createElement(
          "span",
          "illustration-missing",
          "Image unavailable"
        )
      );
    }, { once: true });

    /*
      Accept only HTTP(S) image URLs, including relative asset paths.
    */
    try {
      if (!artwork.image) {
        throw new Error("Missing artwork image path.");
      }

      const url = new URL(artwork.image, document.baseURI);

      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Unsupported artwork image URL.");
      }

      image.src = url.href;
      button.append(image);
    } catch {
      button.append(
        createElement(
          "span",
          "illustration-missing",
          "Add a valid artwork image path."
        )
      );
    }

    button.addEventListener("click", () => {
      const metadata = [artwork.year, artwork.medium]
        .filter(Boolean)
        .join(" / ");

      /*
        Existing artwork entries work without any new properties.
        An optional details array overrides this default panel.
      */
      const defaultContent = [
        {
          type: "image",
          src: artwork.image,
          alt: artwork.alt || title,
          size: "full",
        },
      ];

      if (metadata) {
        defaultContent.push({
          type: "caption",
          body: metadata,
        });
      }

      if (artwork.description) {
        defaultContent.push({
          type: "text",
          body: artwork.description,
        });
      }

      const details =
        Array.isArray(artwork.details) && artwork.details.length
          ? artwork.details
          : [
              {
                title,
                label: artwork.medium || "ILLUSTRATION",
                size: "large",
                content: defaultContent,
              },
            ];

      openArtworkInspector(
        {
          title,
          label: metadata || "ILLUSTRATION",
          width: "full",
          content: artwork.description
            ? [
                {
                  type: "text",
                  body: artwork.description,
                },
              ]
            : [
                {
                  type: "caption",
                  body: "Artwork detail",
                },
              ],
          details,
        },
        button
      );
    });

    const caption = createElement(
      "figcaption",
      "illustration-caption"
    );

    const heading = createElement(
      "div",
      "illustration-caption-heading"
    );

    const number = createElement(
      "span",
      "illustration-number",
      String(index + 1).padStart(2, "0")
    );

    number.setAttribute("aria-hidden", "true");

    heading.append(
      number,
      createElement("h3", "illustration-title", title)
    );

    caption.append(heading);

    const metadata = [artwork.year, artwork.medium]
      .filter(Boolean)
      .join(" / ");

    if (metadata) {
      caption.append(
        createElement("p", "illustration-meta", metadata)
      );
    }

    if (artwork.description) {
      caption.append(
        createElement(
          "p",
          "illustration-description",
          artwork.description
        )
      );
    }

    figure.append(button, caption);
    gallery.append(figure);
  });

  return gallery;
},
},

    {
       {
  id: "personal",
  nav: "Personal",
  title: "Personal",
  type: "prose",
  enabled: true,
  eyebrow: "Outside engineering",
  paragraphs: [
    "Outside of class, I enjoy reading books, watching shows, and illustrating.",
    "This is a space for personal interests, things I'm exploring, and projects that don't fit neatly into my engineering work.",
  ],
},
      id: "contact",
      nav: "Contact",
      title: "Get in touch",
      type: "links",
      enabled: true,
      eyebrow: "Let's connect",
      message:
        "Interested in collaborating or chatting about my work? I'd love to hear from you.",
      links: [
        {
          label: "Email me",
          url: "mailto:you@example.com",
          primary: true,
        },
        {
          label: "GitHub",
          url: "https://github.com/YOURUSERNAME",
        },
        {
          label: "LinkedIn",
          url: "https://www.linkedin.com/in/YOURPROFILE/",
        },
      ],
    },

    {
      id: "notes",
      nav: "Notes",
      title: "Field notes",
      type: "prose",
      enabled: false,
      eyebrow: "Ideas in progress",
      paragraphs: [
        "A place for short observations, things I'm learning, and future projects.",
      ],
    },

    /*
      COPY-PASTE TEMPLATE

      {
        id: "new-section",
        nav: "New section",
        title: "My new section",
        type: "prose",
        enabled: true,
        eyebrow: "A short introduction",
        paragraphs: [
          "Your first paragraph.",
          "Your second paragraph.",
        ],
      },
    */
  ],

  folder: {
    closeAction: "Tuck away",
    returnButton: "Return to tuner",
    footerLabel: "Portfolio / Section file",
  },

  footer: {
    backToTop: "Back to top ↑",
  },
};

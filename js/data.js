import { openArtworkInspector } from "./section-boxes.js";

/* ==========================================================
   ASSETS

   All paths are relative to index.html.
   Change these filenames to match your uploaded files.
   ========================================================== */

export const assets = {
  diskDark: "assets/FM_Floppy_centered_circle.png",
  diskLight: "assets/FM_Floppy_centered_circle.png",
  logo: "assets/王涛HollowBorderVertical.png",

  headshot: "assets/headshot.jpg",
  resume: "assets/resume.pdf",

  mcuSchematic: "assets/mcu-schematic.png",
  ldoSchematic: "assets/ldo-schematic.png",
  peripheralsSchematic: "assets/peripherals-schematic.png",
  finalBoard: "assets/final-board.png",

  reverendInsanity: "assets/reverend-insanity.jpg",
  lordOfTheMysteries: "assets/lord-of-the-mysteries.jpg",
  falseMemory: "assets/false-memory.jpg",
  landOfTheLustrous: "assets/land-of-the-lustrous.jpg",

  kanLiu: "assets/kan-liu.jpg",
  pluviumgrandis: "assets/pluviumgrandis.jpg",
};

/* ==========================================================
   SHARED IMAGE HELPER
   Displays inline images without opening a popup.
   ========================================================== */

function inlineImage(src, alt, className) {
  const image = document.createElement("img");
  image.className = className;
  image.alt = alt;
  image.decoding = "async";
  image.loading = "lazy";

  image.addEventListener("error", () => {
    const message = document.createElement("p");
    message.className = "asset-unavailable";
    message.textContent = "Image unavailable.";
    image.replaceWith(message);
  }, { once: true });

  image.src = src;
  return image;
}

/* ==========================================================
   ILLUSTRATION GALLERY

   Used inside Personal.
   Clicking artwork opens your existing inspector.
   ========================================================== */

function renderIllustrations(artworks, createElement) {
  const gallery = createElement("div", "illustration-gallery");

  if (!Array.isArray(artworks) || !artworks.length) {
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

    button.append(
      inlineImage(
        artwork.image,
        artwork.alt || title,
        "illustration-image"
      )
    );

    button.addEventListener("click", () => {
      const metadata = [artwork.year, artwork.medium]
        .filter(Boolean)
        .join(" / ");

      const defaultContent = [
        {
          type: "image",
          src: artwork.fullImage || artwork.image,
          alt: artwork.alt || title,
          size: "full",
          caption: artwork.caption || "",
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
          content: [],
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
}

/* ==========================================================
   SITE CONTENT
   ========================================================== */

export const SITE = {
  name: "Michael Wang",

  meta: {
    title: "Michael Wang | Portfolio",
    description:
      "Michael Wang's portfolio: electrical engineering, hardware projects, illustration, and personal interests.",
  },

  hero: {
    eyebrow: "Student · Electrical Engineer · Third Rate Artist",
    role: "",
    summary:
      "I'm interested in anything involving designing and creating.",
    exploreSection: "projects",
    resumeUrl: assets.resume,
  },

  receiver: {
    title: "Portfolio receiver",
    help: "",
    band: "FM / INDEX",
    frequencyMin: 88,
    frequencyMax: 108,
  },

  sections: [
    /* ======================================================
       ABOUT
       One panel with an inline headshot.
       ====================================================== */

    {
      id: "about",
      nav: "About",
      title: "About me",
      type: "custom",
      enabled: true,
      eyebrow: "Introduction",

      paragraphs: [
        "I am Michael Wang.",
        "I'm a freshman student at the University of Michigan, studying Electrical Engineering.",
        "I enjoy working on personal projects, reading books, watching shows, and illustrating.",
        "On the side, I lift and occasionally boulder.",
      ],

      headshot: assets.headshot,

      render({ createElement }) {
        const card = createElement("article", "card about-panel");

        this.paragraphs.forEach((paragraph) => {
          card.append(createElement("p", "", paragraph));
        });

        const figure = createElement("figure", "headshot-figure");

        figure.append(
          inlineImage(
            this.headshot,
            "Michael Wang",
            "headshot-image"
          )
        );

        card.append(figure);
        return card;
      },
    },

    /* ======================================================
       EXPERIENCE
       Scrollable embedded résumé with an external fallback.
       ====================================================== */

    {
      id: "experience",
      nav: "Experience",
      title: "Experience",
      type: "custom",
      enabled: true,
      eyebrow: "Résumé",
      resume: assets.resume,

      render({ createElement, createLink }) {
        const wrapper = createElement("div", "resume-panel");
        const actions = createElement("div", "resume-actions");

        const link = createLink(
          {
            label: "Open résumé (PDF)",
            url: this.resume,
            newTab: true,
          },
          "button"
        );

        if (link) {
          link.setAttribute(
            "aria-label",
            "Open résumé PDF in a new tab"
          );
          actions.append(link);
        }

        const iframe = document.createElement("iframe");
        iframe.className = "resume-viewer";
        iframe.title = "Michael Wang's résumé";
        iframe.src = this.resume;

        const fallback = createElement(
          "p",
          "resume-fallback",
          "If the PDF does not display on your device, use Open résumé above."
        );

        wrapper.append(actions, iframe, fallback);
        return wrapper;
      },
    },

    /* ======================================================
       PROJECTS
       One full-width clickable MCU subsection.
       ====================================================== */

    {
      id: "projects",
      nav: "Projects",
      title: "Projects",
      type: "boxes",
      enabled: true,
      eyebrow: "Things I've built",

      boxes: [
        {
          title: "STM32 Through Hole System On Module",
          label: "EMBEDDED HARDWARE / IN PROGRESS",
          width: "full",

          content: [
            {
              type: "text",
              body:
                "I'm designing an STM32 microcontroller board in Altium Designer that can be soldered onto a carrier board using through-hole connections.",
            },
            {
              type: "text",
              body:
                "The module includes a low-dropout voltage regulator, a crystal resonator, a programming connector, and supporting resistors, capacitors, and an LED.",
            },
            {
              type: "text",
              body:
                "The design originally used castellated edges, but changed to a through-hole interface for cost effectiveness.",
            },
          ],

          details: [
            {
              title: "MCU Schematic",
              size: "large",
              content: [
                {
                  type: "image",
                  src: assets.mcuSchematic,
                  alt: "Schematic of the STM32 microcontroller circuitry.",
                  size: "full",
                  caption: "MCU schematic.",
                },
              ],
            },

            {
              title: "LDO Schematic",
              size: "medium",
              content: [
                {
                  type: "image",
                  src: assets.ldoSchematic,
                  alt: "Schematic of the module's low-dropout voltage regulator.",
                  size: "full",
                  caption: "Low-dropout voltage regulator schematic.",
                },
              ],
            },

            {
              title: "Peripherals Schematic",
              size: "large",
              content: [
                {
                  type: "image",
                  src: assets.peripheralsSchematic,
                  alt: "Schematic of the module's supporting peripheral circuitry.",
                  size: "full",
                  caption: "Peripherals schematic.",
                },
              ],
            },

            {
              title: "Final board",
              size: "large",
              content: [
                {
                  type: "image",
                  src: assets.finalBoard,
                  alt: "Final board design of the STM32 through-hole system-on-module.",
                  size: "full",
                  caption: "Final board.",
                },
              ],
            },

            {
              title: "Project notes",
              size: "medium",
              content: [
                {
                  type: "text",
                  body: "More project notes will be added here.",
                },
              ],
            },
          ],
        },
      ],
    },

    /* ======================================================
       SKILLS
       One full-width subsection.

       Add detail panels to details: [] when you have images.
       ====================================================== */

    {
      id: "skills",
      nav: "Skills",
      title: "Skills",
      type: "boxes",
      enabled: true,
      eyebrow: "My toolkit",

      boxes: [
        {
          title: "Abilities",
          label: "HARDWARE / SOFTWARE / COLLABORATION",
          width: "full",

          content: [
            {
              type: "text",
              body:
                "Hardware: Altium Designer, schematic design, PCB layout and routing, and component-library development.",
            },
            {
              type: "text",
              body:
                "Programming and web: C++ coursework, HTML, CSS, and JavaScript.",
            },
            {
              type: "text",
              body:
                "Tools and collaboration: Visual Studio Code, GitHub, Altium 365, Slack, and Notion.",
            },
          ],

          /*
            Add image/text panels here later.
            Without details, this remains an ordinary subsection.
          */
          details: [],
        },
      ],
    },

    /* ======================================================
       PERSONAL
       Clickable interest boxes followed by the artwork gallery.
       ====================================================== */

    {
      id: "personal",
      nav: "Personal",
      title: "Personal",
      type: "personal",
      enabled: true,
      eyebrow: "Outside engineering",

      boxes: [
        {
          title: "Favorite Media",
          label: "BOOKS / STORIES / INSPIRATION",
          width: "full",

          content: [
            {
              type: "text",
              body:
                "A selection of stories and media I enjoy.",
            },
          ],

          details: [
            {
              title: "Reverend Insanity",
              size: "medium",
              content: [
                {
                  type: "image",
                  src: assets.reverendInsanity,
                  alt: "Image associated with Reverend Insanity.",
                  size: "full",
                  caption:
                    "heaven would never seal all of one’s paths! There was no absolutely desperate situation in this world, there were only people who despair.",
                },
              ],
            },

            {
              title: "Lord of the Mysteries",
              size: "medium",
              content: [
                {
                  type: "image",
                  src: assets.lordOfTheMysteries,
                  alt: "Image associated with Lord of the Mysteries.",
                  size: "full",
                  caption:
                    "I wont lose too much, just myself.",
                },
              ],
            },

            {
              title: "False Memory",
              size: "medium",
              content: [
                {
                  type: "image",
                  src: assets.falseMemory,
                  alt: "Image associated with False Memory.",
                  size: "full",
                  caption:
                    "Stop wasting your life on concepts like good and bad, right and wrong; go and create the ending you desire.",
                },
              ],
            },

            {
              title: "Land of the Lustrous",
              size: "medium",
              content: [
                {
                  type: "image",
                  src: assets.landOfTheLustrous,
                  alt: "Image associated with Land of the Lustrous.",
                  size: "full",
                  caption:
                    "I can only do the things I can do. - Because you only try things you can do",
                },
              ],
            },
          ],
        },

        {
          title: "Art Inspirations",
          label: "ARTISTS",
          width: "full",

          content: [
            {
              type: "text",
              body:
                "Artists whose work inspires my illustrations.",
            },
          ],

          details: [
            {
              title: "Kan Liu (Artof666k)",
              size: "large",
              content: [
                {
                  type: "image",
                  src: assets.kanLiu,
                  alt: "Artwork by Kan Liu, also known as Artof666k.",
                  size: "full",
                  caption: "Kan Liu (Artof666k)",
                },
              ],
            },

            {
              title: "Pluviumgrandis",
              size: "large",
              content: [
                {
                  type: "image",
                  src: assets.pluviumgrandis,
                  alt: "Artwork by Pluviumgrandis.",
                  size: "full",
                  caption: "Pluviumgrandis",
                },
              ],
            },
          ],
        },
      ],

      illustrationTitle: "Illustrations",

      /*
        These now live under Personal, not Skills.
        All image files are directly inside assets.
      */
      artworks: [
        {
          title: "Illustration One",
          image: "assets/illustrations/illustration-01.png",
          alt: "Describe what this illustration depicts.",
          year: "",
          medium: "",
          description: "",
          caption: "",
        },
        {
          title: "Illustration Two",
          image: "assets/illustrations/illustration-02.png",
          alt: "Describe what this illustration depicts.",
          year: "",
          medium: "",
          description: "",
          caption: "",
        },
        {
          title: "Illustration Three",
          image: "assets/illustrations/illustration-03.png",
          alt: "Describe what this illustration depicts.",
          year: "",
          medium: "",
          description: "",
          caption: "",
        },
      ],

      render({ createElement }) {
        const wrapper = createElement(
          "section",
          "personal-illustrations"
        );

        const title = createElement(
          "h3",
          "personal-illustrations-title",
          this.illustrationTitle
        );

        wrapper.append(
          title,
          renderIllustrations(this.artworks, createElement)
        );

        return wrapper;
      },
    },

    /* ======================================================
       CONTACT
       GitHub omitted until you want to add it.
       ====================================================== */

    {
      id: "contact",
      nav: "Contact",
      title: "Contact",
      type: "links",
      enabled: true,
      eyebrow: "Let's connect",

      message:
        "Interested in collaborating or chatting about my work? I'd love to hear from you.",

      links: [
        {
          label: "Email me",
          url: "mailto:michaelwang5000@gmail.com",
          primary: true,
        },
        {
          label: "LinkedIn",
          url:
            "https://www.linkedin.com/in/michael-wang-80622242a",
        },
      ],
    },
  ],

  folder: {
    closeAction: "Tuck away",
    returnButton: "Return to tuner",
    footerLabel: "Section file",
  },

  footer: {
    backToTop: "",
  },
};

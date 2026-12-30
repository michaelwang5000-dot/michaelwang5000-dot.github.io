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
      title: "Selected projects",
      type: "projects",
      enabled: true,
      eyebrow: "Things I've built",
      projects: [
        {
          title: "Personal Website",
          description:
            "A responsive portfolio with reusable content, scroll animations, and a light/dark theme.",
          tags: ["HTML", "CSS", "JavaScript"],
          links: [
            {
              label: "Source code",
              url: "https://github.com/YOURUSERNAME/YOURUSERNAME.github.io",
            },
          ],
        },
        {
          title: "Another Interesting Project",
          description:
            "Explain what you built, why you built it, and what you learned.",
          tags: ["Python", "Data Analysis"],
          links: [
            {
              label: "View project",
              url: "https://github.com/YOURUSERNAME/PROJECT",
            },
          ],
        },
      ],
    },

    {
  id: "skills",
  nav: "skills",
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
  render({ createElement, createLink }) {
    const gallery = createElement("div", "illustration-gallery");

    const artworks = Array.isArray(this.artworks)
      ? this.artworks
      : [];

    if (artworks.length === 0) {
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
      const figure = createElement("figure", "illustration-card");

      /*
        Open the original image in a new tab.
        Uses the existing safe link helper.
      */
      const link = createLink(
        {
          label: "",
          url: artwork.image,
          newTab: true,
        },
        "illustration-image-link"
      );

      if (link) {
        link.setAttribute(
          "aria-label",
          `View ${artwork.title || "illustration"} at full size (opens in a new tab)`
        );

        const image = document.createElement("img");

        image.className = "illustration-image";
        image.alt = artwork.alt || artwork.title || "Illustration";
        image.loading = "lazy";
        image.decoding = "async";

        image.addEventListener("error", () => {
          /*
            Replace a broken image with a readable message.
            Keep the caption so the page remains understandable.
          */
          link.replaceWith(
            createElement(
              "div",
              "illustration-missing",
              "Image unavailable"
            )
          );
        }, { once: true });

        // Use the validated URL from createLink.
        image.src = link.href;

        link.append(image);
        figure.append(link);
      } else {
        figure.append(
          createElement(
            "div",
            "illustration-missing",
            "Add an image path for this artwork."
          )
        );
      }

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
        createElement(
          "h3",
          "illustration-title",
          artwork.title || "Untitled"
        )
      );

      caption.append(heading);

      const details = [artwork.year, artwork.medium]
        .filter(Boolean)
        .join(" / ");

      if (details) {
        caption.append(
          createElement("p", "illustration-meta", details)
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

      figure.append(caption);
      gallery.append(figure);
    });

    return gallery;
  },
},

    {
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

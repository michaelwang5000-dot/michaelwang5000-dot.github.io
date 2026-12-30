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
   2. SITE CONTENT

   Content belongs here.
   Design and motion settings belong in css/styles.css.

   Enable between 3 and 12 sections.

   Built-in section types:
   prose, entries, projects, keyvalue, links, custom
   ========================================================== */

export const SITE = {
  name: "Your Name",

  meta: {
    title: "Your Name | Portfolio",
    description:
      "Personal website, projects, and résumé of Your Name.",
  },

  hero: {
    eyebrow: "Student · Creator · Curious human",
    role: "Building useful things and learning along the way.",
    summary:
      "I'm interested in technology, design, and solving real-world problems. Welcome to my little corner of the internet.",
    exploreSection: "projects",

    // Set to "assets/resume.pdf" after uploading your résumé.
    resumeUrl: "",
  },

  receiver: {
    title: "Portfolio receiver",
    help:
      "Move the tuner or select a station to open its folder.",
    band: "FM / INDEX",
    tuneButton: "Tune in",

    // This is a visual station scale, not a real radio frequency.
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
      eyebrow: "A little introduction",
      paragraphs: [
        "Hi! I'm a student at the University of Michigan exploring the intersection of technology and creativity.",
        "Outside of class, I enjoy working on personal projects, meeting new people, and finding new things to learn.",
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
      nav: "Skills",
      title: "Skills",
      type: "keyvalue",
      enabled: true,
      eyebrow: "My toolkit",
      items: [
        {
          key: "Skills",
          values: [
            "HTML",
            "CSS",
            "JavaScript",
            "Python",
            "Research",
            "Communication",
          ],
        },
      ],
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

    // Example disabled section.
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

      Copy this object into the sections array.
      Remove the surrounding comment.
      Use a unique id and set enabled to true.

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

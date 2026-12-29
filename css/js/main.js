import { siteData } from "./data.js";

/* ========================================
   1. SMALL HELPER FUNCTIONS
   ======================================== */

// Find an element by its ID.
function getElement(id) {
  return document.getElementById(id);
}

// Create an element safely using textContent.
function createElement(tag, className = "", text = "") {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  element.textContent = text;
  return element;
}

// Create a clickable link.
function createLink(label, url, className = "") {
  const link = createElement("a", className, label);
  link.href = url;
  return link;
}

// Create a list of skill or technology tags.
function createTags(items) {
  const list = createElement("ul", "tags");

  items.forEach((item) => {
    list.append(createElement("li", "", item));
  });

  return list;
}

/* ========================================
   2. POPULATE BASIC CONTENT
   ======================================== */

function renderProfile() {
  getElement("brand").textContent = siteData.name;
  getElement("hero-name").textContent = siteData.name;
  getElement("hero-eyebrow").textContent = siteData.eyebrow;
  getElement("hero-role").textContent = siteData.role;
  getElement("hero-summary").textContent = siteData.summary;

  siteData.about.forEach((paragraph) => {
    getElement("about-content").append(
      createElement("p", "", paragraph)
    );
  });

  if (siteData.resumeUrl) {
    const resumeLink = getElement("resume-link");
    resumeLink.href = siteData.resumeUrl;
    resumeLink.hidden = false;
  }

  const year = new Date().getFullYear();

  getElement("copyright").textContent =
    `© ${year} ${siteData.name}`;
}

/* ========================================
   3. EXPERIENCE CARDS
   ======================================== */

function renderExperience() {
  const container = getElement("experience-list");

  siteData.experience.forEach((experience) => {
    const card = createElement("article", "card card-lift");

    const title = createElement("h3", "", experience.title);

    const details = createElement(
      "p",
      "meta",
      `${experience.organization} · ${experience.dates}`
    );

    const points = createElement("ul", "experience-points");

    experience.points.forEach((point) => {
      points.append(createElement("li", "", point));
    });

    card.append(title, details, points);
    container.append(card);
  });
}

/* ========================================
   4. PROJECT CARDS
   ======================================== */

function renderProjects() {
  const container = getElement("project-list");

  siteData.projects.forEach((project) => {
    const card = createElement(
      "article",
      "card card-lift project-card"
    );

    const title = createElement("h3", "", project.title);

    const description = createElement(
      "p",
      "",
      project.description
    );

    const tags = createTags(project.tags);

    const links = createElement("div", "project-links");

    project.links.forEach((link) => {
      const projectLink = createLink(link.label, link.url);

      // Make repeated link labels clearer to screen readers.
      projectLink.setAttribute(
        "aria-label",
        `${link.label}: ${project.title}`
      );

      links.append(projectLink);
    });

    card.append(title, description, tags, links);
    container.append(card);
  });
}

/* ========================================
   5. SKILLS AND CONTACT
   ======================================== */

function renderSkillsAndContact() {
  const skills = getElement("skill-list");

  siteData.skills.forEach((skill) => {
    skills.append(createElement("li", "", skill));
  });

  getElement("contact-message").textContent =
    siteData.contact.message;

  const links = getElement("contact-links");

  links.append(
    createLink(
      "Email me",
      `mailto:${siteData.contact.email}`,
      "button button-primary"
    )
  );

  siteData.contact.links.forEach((link) => {
    links.append(
      createLink(
        link.label,
        link.url,
        "button button-secondary"
      )
    );
  });
}

/* ========================================
   6. LIGHT / DARK THEME
   ======================================== */

function setupTheme() {
  const button = getElement("theme-toggle");
  const systemTheme = window.matchMedia(
    "(prefers-color-scheme: dark)"
  );

  let savedTheme = null;

  // Storage can be unavailable in some privacy settings.
  try {
    savedTheme = localStorage.getItem("portfolio-theme");
  } catch {
    // The toggle will still work without saving.
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    button.setAttribute("aria-pressed", String(theme === "dark"));
  }

  const startingTheme =
    savedTheme === "light" || savedTheme === "dark"
      ? savedTheme
      : systemTheme.matches
        ? "dark"
        : "light";

  applyTheme(startingTheme);
  button.hidden = false;

  button.addEventListener("click", () => {
    const currentTheme = document.documentElement.dataset.theme;
    const nextTheme = currentTheme === "dark" ? "light" : "dark";

    applyTheme(nextTheme);

    try {
      localStorage.setItem("portfolio-theme", nextTheme);
    } catch {
      // Saving is optional.
    }
  });
}

/* ========================================
   7. SCROLL ANIMATIONS
   ======================================== */

function setupScrollAnimations() {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  if (
    reducedMotion.matches ||
    !("IntersectionObserver" in window)
  ) {
    return;
  }

  const elements = document.querySelectorAll(
    ".page-section > .eyebrow, .page-section > h2, .card, #skill-list"
  );

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.08,
    }
  );

  elements.forEach((element) => {
    element.classList.add("reveal");
    observer.observe(element);
  });

  // If reduced motion is enabled while the page is open,
  // reveal all content and stop observing it.
  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) {
      observer.disconnect();

      elements.forEach((element) => {
        element.classList.add("is-visible");
      });
    }
  });
}

/* ========================================
   8. START THE WEBSITE
   ======================================== */

renderProfile();
renderExperience();
renderProjects();
renderSkillsAndContact();

setupTheme();
setupScrollAnimations();

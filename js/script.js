const $ = (selector) => document.querySelector(selector);

const elements = {
  hero: $("#heroContent"),
  about: $("#aboutContent"),
  skills: $("#skillsContainer"),
  projects: $("#projectsContainer"),
  education: $("#educationContainer"),
  contact: $("#contactContent"),
  social: $("#socialContainer"),
  footer: $("#footerContent"),
  loading: $("#loadingMessage"),
  error: $("#errorMessage"),
  search: $("#projectSearch"),
  filter: $("#projectFilter"),
  noProjects: $("#noProjects")
};

let portfolio = null;

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function safeHref(value = "") {
  const raw = String(value).trim();
  if (raw.startsWith("#")) return raw;
  try {
    const url = new URL(raw, window.location.href);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : "#contact";
  } catch {
    return "#contact";
  }
}

function renderHero(person) {
  elements.hero.innerHTML = `
    <div class="hero-text">
      <p class="eyebrow">HELLO, I'M</p>
      <h1>${escapeHTML(person.fullName)}</h1>
      <p class="hero-role">${escapeHTML(person.role)}</p>
      <p class="hero-description">${escapeHTML(person.tagline)}</p>
      <p class="hero-description"> ${escapeHTML(person.section || "")} ${person.yearLevel ? "· " + escapeHTML(person.yearLevel) : ""}</p>
      <a class="primary-btn" href="${safeHref(person.ctaLink)}">${escapeHTML(person.ctaText || "View Projects")}</a>
    </div>
    <img class="hero-image" src="${escapeHTML(person.profileImage)}"
      alt="Profile photo of ${escapeHTML(person.fullName)}">
  `;
  document.title = `${person.fullName} | Personal Portfolio`;
}

function renderAbout(person) {
  const interests = (person.interests || []).map(item =>
    `<span class="interest-tag">${escapeHTML(item)}</span>`
  ).join("");
  elements.about.innerHTML = `
    <p>${escapeHTML(person.about)}</p>
    <p>${escapeHTML(person.background)}</p>
    <h3>My Interests</h3><div class="interest-list">${interests}</div>
    <h3>My Goals</h3><p>${escapeHTML(person.goals)}</p>
  `;
}

function renderSkills(skills = []) {
  elements.skills.innerHTML = skills.map(skill => `
    <article class="skill-card">
      <h3>${escapeHTML(skill.category)}</h3>
      <ul class="skill-list">${(skill.items || []).map(item =>
        `<li>${escapeHTML(item)}</li>`).join("")}</ul>
    </article>
  `).join("");
}

function renderProjects(projects = []) {
  elements.projects.innerHTML = projects.map(project => `
    <article class="project-card">
      <div class="project-info">
        <h3>${escapeHTML(project.title)}</h3>
        <p>${escapeHTML(project.description)}</p>
        <div class="tech-list">${(project.technologies || []).map(tech =>
          `<span class="tech-tag">${escapeHTML(tech)}</span>`).join("")}</div>
        <a class="project-link" href="${safeHref(project.link)}"
          ${safeHref(project.link).startsWith("http") ? 'target="_blank" rel="noopener noreferrer"' : ""}>
          View project details →
        </a>
      </div>
    </article>
  `).join("");
  elements.noProjects.hidden = projects.length > 0;
}

function renderEducation(records = []) {
  elements.education.innerHTML = records.map(record => `
    <article class="education-card">
      <h3>${escapeHTML(record.program)}</h3>
      <strong>${escapeHTML(record.institution)}</strong>
      <p class="education-year">${escapeHTML(record.year)}</p>
      <p>${escapeHTML(record.description)}</p>
    </article>
  `).join("");
}

function renderContact(contact) {
  const email = String(contact.email || "");
  const hasPlaceholder = email.includes("CHANGE-THIS") || email.includes("example.com");
  elements.contact.innerHTML = `
    <p>${escapeHTML(contact.message)}</p>
    ${hasPlaceholder
      ? `<p class="contact-email">Update your email address in data/portfolio.json</p>`
      : `<a class="contact-email" href="mailto:${escapeHTML(email)}">${escapeHTML(email)}</a>`}
  `;
}

function renderSocialLinks(links = []) {
  elements.social.innerHTML = links.map(link => {
    const url = safeHref(link.url);
    const placeholder = String(link.url).includes("CHANGE-THIS");
    if (placeholder) {
      return `<span class="interest-tag">${escapeHTML(link.name)}: update link in JSON</span>`;
    }
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHTML(link.name)}</a>`;
  }).join("");
}

function renderFooter(footer) {
  elements.footer.innerHTML = `
    <strong>${escapeHTML(footer.siteName)}</strong>
    <p>${escapeHTML(footer.copyright)}</p>
  `;
}

function setupProjectFilters(projects) {
  const categories = [...new Set(projects.map(project => project.category).filter(Boolean))];
  elements.filter.innerHTML = `<option value="all">All categories</option>` +
    categories.map(category => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
  elements.search.addEventListener("input", filterProjects);
  elements.filter.addEventListener("change", filterProjects);
}

function filterProjects() {
  if (!portfolio) return;
  const query = elements.search.value.toLowerCase().trim();
  const category = elements.filter.value;
  const filtered = portfolio.projects.filter(project => {
    const searchable = [project.title, project.description, ...(project.technologies || [])].join(" ").toLowerCase();
    return searchable.includes(query) && (category === "all" || project.category === category);
  });
  renderProjects(filtered);
}

function renderPortfolio(data) {
  renderHero(data.personalInfo);
  renderAbout(data.personalInfo);
  renderSkills(data.skills);
  renderProjects(data.projects);
  renderEducation(data.education);
  renderContact(data.contact);
  renderSocialLinks(data.socialLinks);
  renderFooter(data.footer);
  setupProjectFilters(data.projects);
}

async function loadPortfolio() {
  elements.loading.hidden = false;
  elements.error.hidden = true;
  try {
    const response = await fetch("data/portfolio.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}: Could not load portfolio.json`);
    const data = await response.json();
    if (!data.personalInfo || !Array.isArray(data.skills) ||
        !Array.isArray(data.projects) || !Array.isArray(data.education)) {
      throw new Error("The JSON file is missing a required section or array.");
    }
    portfolio = data;
    renderPortfolio(data);
    elements.loading.hidden = true;
  } catch (error) {
    console.error("Portfolio loading error:", error);
    elements.loading.hidden = true;
    elements.error.hidden = false;
  }
}

// Feature 1: mobile navigation
const menuToggle = $("#menuToggle");
const navLinks = $("#navLinks");
menuToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("show");
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
  menuToggle.textContent = open ? "✕" : "☰";
});
document.querySelectorAll(".nav-link").forEach(link => link.addEventListener("click", () => {
  navLinks.classList.remove("show");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation menu");
  menuToggle.textContent = "☰";
}));

// Feature 2: dark/light theme with saved preference
const themeToggle = $("#themeToggle");
try {
  if (localStorage.getItem("portfolioTheme") === "light") document.body.classList.add("light");
} catch (error) { console.warn("Theme preference is unavailable.", error); }
function updateThemeButton() {
  const light = document.body.classList.contains("light");
  themeToggle.textContent = light ? "🌙" : "☀️";
  themeToggle.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
}
updateThemeButton();
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light");
  try { localStorage.setItem("portfolioTheme", document.body.classList.contains("light") ? "light" : "dark"); }
  catch (error) { console.warn("Could not save theme preference.", error); }
  updateThemeButton();
});

// Feature 3: project search and Feature 4: category filter
// Event listeners are added after JSON has loaded in setupProjectFilters().

// Feature 5: back-to-top button
const backToTop = $("#backToTop");
window.addEventListener("scroll", () => { backToTop.hidden = window.scrollY < 350; });
backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// Feature 6: active navigation section
const sections = document.querySelectorAll("main section[id]");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        document.querySelectorAll(".nav-link").forEach(link => {
          link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      }
    });
  }, { rootMargin: "-25% 0px -65% 0px" });
  sections.forEach(section => observer.observe(section));
}

$("#retryButton").addEventListener("click", loadPortfolio);
loadPortfolio();

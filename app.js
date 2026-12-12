
"use strict";

/* =========================================
   CARRERNOVA AI - MAIN APPLICATION
========================================= */

const $ = (id) => document.getElementById(id);
const API_BASE = "/api";

let jobs = [];
let companies = [];
let currentUser = null;
let chatHistory = [];
let isChatSending = false;
let currentPage = "home";
let applicantSkills = [];
let savedJobKeys = new Set();
let savedJobsList = [];
let chatHistoryLoaded = false;
let interviewState = { role: "", companyName: "", history: [] };

const JOBS_PER_PAGE = 20;
let visibleJobsCount = JOBS_PER_PAGE;
let filteredJobs = [];

/* =========================================
   HELPERS
========================================= */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getToken() {
  return localStorage.getItem("cn_token");
}

function getInitials(name) {
  const words = String(name || "User").trim().split(/\s+/);
  return words.slice(0, 2).map(word => word[0]).join("").toUpperCase();
}

function showMessage(element, message, type = "") {
  if (!element) return;

  element.textContent = message;
  element.className = "notice";

  if (type) element.classList.add(type);
}

async function request(endpoint, options = {}) {
  const headers = { ...(options.headers || {}) };

  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get("content-type") || "";

  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = typeof data === "object"
      ? data.message || data.error || "Request failed."
      : data || "Request failed.";

    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

function getArray(data, possibleKeys = []) {
  if (Array.isArray(data)) return data;

  for (const key of possibleKeys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
}

function formatDate(dateValue) {
  if (!dateValue) return "Recently posted";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Recently posted";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

/* =========================================
   AUTHENTICATION UI
========================================= */

function updateAuthUI() {
  const guestActions = $("guestActions");
  const userMenu = $("userMenu");
  const mobileGuestActions = $("mobileGuestActions");

  if (!currentUser) {
    guestActions?.classList.remove("hidden");
    userMenu?.classList.add("hidden");
    mobileGuestActions?.classList.remove("hidden");
    closeProfileDropdown();
    return;
  }

  guestActions?.classList.add("hidden");
  userMenu?.classList.remove("hidden");
  mobileGuestActions?.classList.add("hidden");

  const name = currentUser.fullName || currentUser.name || "User";
  const email = currentUser.email || "";
  const role = currentUser.role || "applicant";
  const displayRole = role.charAt(0).toUpperCase() + role.slice(1);
  const isApplicant = role === "applicant";
  const isEmployer = role === "employer";

  if ($("navUserName")) $("navUserName").textContent = name;
  if ($("navUserRole")) $("navUserRole").textContent = displayRole;
  if ($("profileAvatar")) $("profileAvatar").textContent = getInitials(name);
  if ($("dropdownUserName")) $("dropdownUserName").textContent = name;
  if ($("dropdownUserEmail")) $("dropdownUserEmail").textContent = email;
  if ($("dropdownUserRole")) $("dropdownUserRole").textContent = displayRole;
  if ($("profilePageName")) $("profilePageName").textContent = name;
  if ($("profilePageEmail")) $("profilePageEmail").textContent = email;
  if ($("profilePageRole")) $("profilePageRole").textContent = displayRole;
  if ($("profilePageAvatar")) $("profilePageAvatar").textContent = getInitials(name);
  if ($("settingsName")) $("settingsName").textContent = name;
  if ($("settingsEmail")) $("settingsEmail").textContent = email;
  if ($("settingsRole")) {
    $("settingsRole").textContent = `Account type: ${displayRole}`;
  }

  $("myApplicationsLink")?.classList.toggle("hidden", !isApplicant);
  $("mySavedJobsLink")?.classList.toggle("hidden", !isApplicant);
  $("myResumeLink")?.classList.toggle("hidden", !isApplicant);
  $("applicantProfileSection")?.classList.toggle("hidden", !isApplicant);
  $("employerDashboardLink")?.classList.toggle("hidden", !isEmployer);
}

function saveSession(data) {
  if (!data || !data.token || !data.user) {
    throw new Error("The server did not return valid login information.");
  }

  localStorage.setItem("cn_token", data.token);
  localStorage.setItem("cn_user", JSON.stringify(data.user));

  currentUser = data.user;
  chatHistoryLoaded = false;
  updateAuthUI();
  loadUserFeatureData();
}

function clearSession() {
  localStorage.removeItem("cn_token");
  localStorage.removeItem("cn_user");

  currentUser = null;
  applicantSkills = [];
  savedJobKeys = new Set();
  savedJobsList = [];
  chatHistory = [];
  chatHistoryLoaded = false;
  updateAuthUI();
}

async function restoreSession() {
  const token = getToken();

  if (!token) {
    currentUser = null;
    updateAuthUI();
    return;
  }

  try {
    const data = await request("/auth/me");

    currentUser = data.user || data;

    localStorage.setItem("cn_user", JSON.stringify(currentUser));
    updateAuthUI();

  } catch (error) {
    console.warn("Session restoration failed:", error.message);

    if (error.status === 401 || error.status === 403) {
      clearSession();
    } else {
      try {
        currentUser = JSON.parse(
          localStorage.getItem("cn_user") || "null"
        );
      } catch {
        currentUser = null;
      }

      updateAuthUI();
    }
  }
}

/* =========================================
   PROFILE DROPDOWN
========================================= */

function openProfileDropdown() {
  $("profileDropdown")?.classList.remove("hidden");
  $("profileToggle")?.setAttribute("aria-expanded", "true");
}

function closeProfileDropdown() {
  $("profileDropdown")?.classList.add("hidden");
  $("profileToggle")?.setAttribute("aria-expanded", "false");
}

function toggleProfileDropdown() {
  const dropdown = $("profileDropdown");

  if (!dropdown) return;

  if (dropdown.classList.contains("hidden")) {
    openProfileDropdown();
  } else {
    closeProfileDropdown();
  }
}

$("profileToggle")?.addEventListener(
  "click",
  toggleProfileDropdown
);

document.addEventListener("click", (event) => {
  const menu = $("userMenu");

  if (menu && !menu.contains(event.target)) {
    closeProfileDropdown();
  }
});

/* =========================================
   PAGE NAVIGATION
========================================= */

function showPage(pageName) {
  const page = $(pageName);

  if (!page) {
    console.warn("Page not found:", pageName);
    return;
  }

  if (
    ["profile", "resume", "saved", "applications", "employer", "settings"].includes(pageName) &&
    !currentUser
  ) {
    showPage("auth");
    setAuthMode("login");
    return;
  }

  currentPage = pageName;

  document.querySelectorAll(".page").forEach(item => {
    item.classList.remove("active");
  });

  page.classList.add("active");

  closeProfileDropdown();
  closeMobileNavigation();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  if (pageName === "jobs") {
    if (!jobs.length) {
      loadJobs();
    } else {
      filterJobs();
    }
  }

  if (pageName === "companies") loadCompanies();
  if (pageName === "applications") loadMyApplications();
  if (pageName === "profile") loadApplicantProfile();
  if (pageName === "resume") loadLatestResumeAnalysis();
  if (pageName === "saved") loadSavedJobs();
  if (pageName === "employer") loadEmployerDashboard();
  if (pageName === "chat") loadChatHistory();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-page]");

  if (!button) return;

  event.preventDefault();

  const pageName = button.dataset.page;

  if (pageName === "auth") {
    setAuthMode(button.dataset.mode || "login");
  }

  showPage(pageName);
});

/* =========================================
   MOBILE NAVIGATION
========================================= */

function closeMobileNavigation() {
  $("mobileNav")?.classList.add("hidden");

  $("mobileMenuToggle")?.setAttribute(
    "aria-expanded",
    "false"
  );
}

$("mobileMenuToggle")?.addEventListener("click", () => {
  const nav = $("mobileNav");

  if (!nav) return;

  const isHidden = nav.classList.contains("hidden");

  nav.classList.toggle("hidden");

  $("mobileMenuToggle")?.setAttribute(
    "aria-expanded",
    String(isHidden)
  );
});

/* =========================================
   LOGIN / REGISTER TABS
========================================= */

function setAuthMode(mode) {
  const registerMode = mode === "register";

  $("registerForm")?.classList.toggle("hidden", !registerMode);
  $("loginForm")?.classList.toggle("hidden", registerMode);
  $("registerTab")?.classList.toggle("active", registerMode);
  $("loginTab")?.classList.toggle("active", !registerMode);

  if ($("authHeading")) {
    $("authHeading").textContent = registerMode
      ? "Create your account"
      : "Welcome back";
  }

  showMessage($("authMessage"), "");
}

$("registerTab")?.addEventListener(
  "click",
  () => setAuthMode("register")
);

$("loginTab")?.addEventListener(
  "click",
  () => setAuthMode("login")
);

/* =========================================
   REGISTER
========================================= */

$("registerForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formElement = event.currentTarget;

  const submitButton = formElement.querySelector(
    'button[type="submit"]'
  );

  const formData = new FormData(formElement);

  const userData = {
    fullName: formData.get("fullName")?.trim(),
    email: formData.get("email")?.trim(),
    password: formData.get("password"),
    role: formData.get("role")
  };

  if (!userData.fullName || !userData.email || !userData.password) {
    showMessage(
      $("authMessage"),
      "Please fill in all required fields.",
      "error"
    );
    return;
  }

  try {
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Creating account...";
    }

    const data = await request("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData)
    });

    saveSession(data);
    formElement.reset();

    showMessage(
      $("authMessage"),
      "Account created successfully!",
      "success"
    );

    showPage("home");

  } catch (error) {
    showMessage($("authMessage"), error.message, "error");

  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Create account";
    }
  }
});

/* =========================================
   LOGIN
========================================= */

$("loginForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formElement = event.currentTarget;

  const submitButton = formElement.querySelector(
    'button[type="submit"]'
  );

  const formData = new FormData(formElement);

  const loginData = {
    email: formData.get("email")?.trim(),
    password: formData.get("password")
  };

  try {
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Logging in...";
    }

    const data = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify(loginData)
    });

    saveSession(data);
    formElement.reset();

    showMessage(
      $("authMessage"),
      "Login successful!",
      "success"
    );

    showPage("home");

  } catch (error) {
    showMessage($("authMessage"), error.message, "error");

  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Login";
    }
  }
});

/* =========================================
   LOGOUT
========================================= */

$("logoutBtn")?.addEventListener("click", () => {
  clearSession();
  closeProfileDropdown();

  chatHistory = [];

  showPage("home");

  alert("You have been logged out successfully.");
});

/* =========================================
   JOB HELPERS
========================================= */

function getJobTitle(job) {
  return (
    job.role ||
    job.title ||
    job.jobTitle ||
    job.position ||
    job.designation ||
    "Job opportunity"
  );
}

function getJobCompany(job) {
  if (typeof job.company === "string") {
    return job.company;
  }

  return (
    job.company?.name ||
    job.companyName ||
    job.employer ||
    "Company"
  );
}

function getJobLocation(job) {
  if (typeof job.location === "string") {
    return job.location;
  }

  return (
    job.location?.display_name ||
    job.location?.name ||
    job.city ||
    "Location not specified"
  );
}

function getJobRole(job) {
  return getJobTitle(job);
}

function isExcludedJob(job) {
  const title = getJobTitle(job).toLowerCase();

  return [
    "data analyst",
    "data analysis",
    "data analytics"
  ].some(term => title.includes(term));
}

/* =========================================
   RENDER JOB
========================================= */

function getJobKey(job) {
  if (job._id) return `job:${job._id}`;
  if (job.externalId) return `adzuna:${job.externalId}`;
  return `ext:${getJobTitle(job)}|${getJobCompany(job)}`.toLowerCase();
}

function normalizeSkillKey(skill) {
  return String(skill || "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.]/g, "");
}

function computeJobMatchScore(job) {
  const required = Array.isArray(job.skills)
    ? job.skills.map(normalizeSkillKey).filter(Boolean)
    : [];

  if (!applicantSkills.length || !required.length) return null;

  const candidate = new Set(applicantSkills.map(normalizeSkillKey));
  const matchedCount = required.filter(skill => candidate.has(skill)).length;
  return Math.round((matchedCount / required.length) * 100);
}

function renderJob(job) {
  const jobIndex = jobs.indexOf(job);
  const roleName = getJobRole(job);
  const jobKey = getJobKey(job);
  const isSaved = savedJobKeys.has(jobKey);
  const matchScore = computeJobMatchScore(job);

  const skills = Array.isArray(job.skills)
    ? job.skills.slice(0, 5)
    : [];

  const jobType = job.jobType || job.type || "All Levels";

  const sourceLabel = job.source === "adzuna"
    ? "Live vacancy"
    : "Employer listing";

  return `
    <article class="job-card">

      <div class="job-card-head">
        <span class="eyebrow">
          ${escapeHTML(jobType)}
        </span>

        <div class="job-card-head-right">
          ${
            matchScore !== null
              ? `<span class="match-badge">${matchScore}% match</span>`
              : ""
          }
          <button
            type="button"
            class="bookmark-btn ${isSaved ? "saved" : ""}"
            data-job-index="${jobIndex}"
            ${jobIndex < 0 ? "disabled" : ""}
            aria-label="Save job"
          >
            ${isSaved ? "★ Saved" : "☆ Save"}
          </button>
        </div>
      </div>

      <h3>${escapeHTML(roleName)}</h3>

      <p class="company">
        ${escapeHTML(getJobCompany(job))}
      </p>

      <p>📍 ${escapeHTML(getJobLocation(job))}</p>

      <p>💰 ${escapeHTML(job.salary || "Not disclosed")}</p>

      <p>📅 ${escapeHTML(formatDate(job.createdAt || job.postedAt))}</p>

      <p class="muted">${escapeHTML(sourceLabel)}</p>

      <div class="job-tags">
        ${skills.map(skill =>
          `<span>${escapeHTML(skill)}</span>`
        ).join("")}
      </div>

      <button
        type="button"
        class="primary full apply-job-btn"
        data-job-index="${jobIndex}"
        ${jobIndex < 0 ? "disabled" : ""}
      >
        Apply Now
      </button>

      <div class="job-ai-actions">
        <button type="button" class="mini-btn ai-cover-letter-btn" data-job-index="${jobIndex}" ${jobIndex < 0 ? "disabled" : ""}>Cover Letter</button>
        <button type="button" class="mini-btn ai-roadmap-btn" data-job-index="${jobIndex}" ${jobIndex < 0 ? "disabled" : ""}>Roadmap</button>
        <button type="button" class="mini-btn ai-interview-btn" data-job-index="${jobIndex}" ${jobIndex < 0 ? "disabled" : ""}>Mock Interview</button>
      </div>

    </article>
  `;
}

function renderJobList(list, container) {
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No jobs found</h3>
        <p>Try another job title or location.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(renderJob).join("");
}

/* =========================================
   JOB PAGINATION
========================================= */

function renderVisibleJobs() {
  const container = $("jobList");

  if (!container) return;

  const visibleJobs = filteredJobs.slice(0, visibleJobsCount);

  renderJobList(visibleJobs, container);

  let loadMoreButton = $("loadMoreJobsBtn");

  if (!loadMoreButton) {
    loadMoreButton = document.createElement("button");
    loadMoreButton.id = "loadMoreJobsBtn";
    loadMoreButton.type = "button";
    loadMoreButton.className = "outline";
    loadMoreButton.textContent = "Load More Jobs";

    container.insertAdjacentElement(
      "afterend",
      loadMoreButton
    );

    loadMoreButton.addEventListener("click", () => {
      visibleJobsCount += JOBS_PER_PAGE;
      renderVisibleJobs();
    });
  }

  const remaining = filteredJobs.length - visibleJobsCount;

  loadMoreButton.classList.toggle("hidden", remaining <= 0);

  if (remaining > 0) {
    loadMoreButton.textContent =
      `Load More Jobs (${remaining} remaining)`;
  }

  if ($("jobCount")) {
    $("jobCount").textContent =
      `${filteredJobs.length.toLocaleString("en-IN")} matching jobs`;
  }
}

/* =========================================
   LOAD JOBS
========================================= */

async function loadJobs() {
  const jobList = $("jobList");
  const featuredJobs = $("featuredJobs");

  try {
    if (jobList) {
      jobList.innerHTML = "<p>Loading job opportunities...</p>";
    }

    const data = await request("/jobs");

    jobs = getArray(data, ["jobs", "results", "data"])
      .filter(job => !isExcludedJob(job));

    filteredJobs = [...jobs];
    visibleJobsCount = JOBS_PER_PAGE;

    renderVisibleJobs();

    renderJobList(
      jobs.slice(0, 6),
      featuredJobs
    );

    if ($("statJobs")) {
      $("statJobs").textContent =
        jobs.length.toLocaleString("en-IN");
    }

    if ($("jobCount")) {
      $("jobCount").textContent =
        `${jobs.length.toLocaleString("en-IN")} job opportunities found`;
    }

    console.log("Jobs loaded:", jobs.length);
    console.log("Job sources:", data.sources || {});

    if (data.warning) {
      console.warn("Job provider warning:", data.warning);
    }

  } catch (error) {
    console.error("Job loading error:", error);

    if (jobList) {
      jobList.innerHTML = `
        <div class="empty-state">
          <h3>Unable to load jobs</h3>
          <p>${escapeHTML(error.message)}</p>
          <button
            class="outline"
            type="button"
            id="retryJobsBtn"
          >
            Try again
          </button>
        </div>
      `;
    }

    if (featuredJobs) {
      featuredJobs.innerHTML =
        '<p class="muted">Job opportunities could not be loaded.</p>';
    }
  }
}

document.addEventListener("click", (event) => {
  if (event.target.closest("#retryJobsBtn")) {
    loadJobs();
  }
});

/* =========================================
   JOB SEARCH AND FILTER
========================================= */

function filterJobs() {
  const query = (
    $("jobQuery")?.value || ""
  ).toLowerCase().trim();

  const city = (
    $("jobCity")?.value || ""
  ).toLowerCase().trim();

  const type = (
    $("jobType")?.value || ""
  ).toLowerCase().trim();

  filteredJobs = jobs.filter(job => {
    const title = getJobTitle(job).toLowerCase();

    const company = getJobCompany(job).toLowerCase();

    const location = getJobLocation(job).toLowerCase();

    const skills = Array.isArray(job.skills)
      ? job.skills.join(" ").toLowerCase()
      : "";

    const description = String(
      job.description || ""
    ).toLowerCase();

    const matchesQuery =
      !query ||
      title.includes(query) ||
      company.includes(query) ||
      skills.includes(query) ||
      description.includes(query);

    const matchesCity =
      !city || location.includes(city);

    const jobType = String(
      job.jobType || job.type || ""
    ).toLowerCase();

    const matchesType =
      !type ||
      jobType.includes(type) ||
      (type === "fresher" && jobType === "all levels");

    return matchesQuery && matchesCity && matchesType;
  });

  visibleJobsCount = JOBS_PER_PAGE;

  const sortMode = $("jobSort")?.value || "default";
  if (sortMode === "match") {
    filteredJobs.sort((a, b) => (computeJobMatchScore(b) ?? -1) - (computeJobMatchScore(a) ?? -1));
  } else if (sortMode === "salary") {
    filteredJobs.sort((a, b) => {
      const aHas = a.salary && a.salary !== "Not disclosed" ? 1 : 0;
      const bHas = b.salary && b.salary !== "Not disclosed" ? 1 : 0;
      return bHas - aHas;
    });
  } else if (sortMode === "newest") {
    filteredJobs.sort((a, b) => new Date(b.createdAt || b.postedAt || 0) - new Date(a.createdAt || a.postedAt || 0));
  }

  renderVisibleJobs();
}

$("jobQuery")?.addEventListener("input", filterJobs);
$("jobCity")?.addEventListener("input", filterJobs);
$("jobType")?.addEventListener("change", filterJobs);
$("jobSort")?.addEventListener("change", filterJobs);

$("clearJobs")?.addEventListener("click", () => {
  if ($("jobQuery")) $("jobQuery").value = "";
  if ($("jobCity")) $("jobCity").value = "";
  if ($("jobType")) $("jobType").value = "";
  if ($("jobSort")) $("jobSort").value = "default";

  filterJobs();
});

$("homeSearchBtn")?.addEventListener("click", () => {
  if ($("jobQuery")) {
    $("jobQuery").value = $("homeQuery")?.value || "";
  }

  if ($("jobCity")) {
    $("jobCity").value = $("homeLocation")?.value || "";
  }

  showPage("jobs");
  filterJobs();
});

/* =========================================
   APPLY FOR JOB
========================================= */

async function applyForJob(job) {
  if (!job) {
    alert("Job details not found. Please refresh the page.");
    return;
  }

  if (!currentUser) {
    alert("Please login before applying for a job.");

    showPage("auth");
    setAuthMode("login");

    return;
  }

  if (currentUser.role !== "applicant") {
    alert("Only applicant accounts can apply for jobs.");
    return;
  }

  const externalUrl =
    job.applicationUrl ||
    job.redirect_url ||
    job.redirectUrl ||
    job.url;

  const isExternal =
    job.source === "adzuna" ||
    Boolean(externalUrl);

  if (isExternal) {
    if (!externalUrl) {
      alert("The original application link is not available.");
      return;
    }

    try {
      const parsedUrl = new URL(externalUrl);

      if (!["https:", "http:"].includes(parsedUrl.protocol)) {
        throw new Error("Invalid application URL.");
      }

      const openedWindow = window.open(
        parsedUrl.href,
        "_blank",
        "noopener,noreferrer"
      );

      if (!openedWindow) {
        alert(
          "Your browser blocked the application page. Allow pop-ups and try again."
        );
      }

    } catch {
      alert("Unable to open the original job application page.");
    }

    return;
  }

  const jobId = job._id || job.id;

  if (!jobId) {
    alert("This job does not have a valid application ID.");
    return;
  }

  try {
    await request(
      `/jobs/${encodeURIComponent(jobId)}/apply`,
      {
        method: "POST"
      }
    );

    alert("Your application has been submitted successfully.");

  } catch (error) {
    alert(error.message);
  }
}

document.addEventListener("click", (event) => {
  const button = event.target.closest(".apply-job-btn");

  if (!button) return;

  const jobIndex = Number(button.dataset.jobIndex);

  if (
    !Number.isInteger(jobIndex) ||
    jobIndex < 0 ||
    jobIndex >= jobs.length
  ) {
    alert("Job details not found. Please refresh the page.");
    return;
  }

  applyForJob(jobs[jobIndex]);
});

/* =========================================
   COMPANIES
========================================= */

function getCompanyName(company) {
  return company.name || company.companyName || "Company";
}

function renderCompany(company) {
  const name = getCompanyName(company);

  const industry =
    company.industry ||
    company.sector ||
    company.category ||
    "Industry not specified";

  const location =
    company.location ||
    company.registeredOfficeAddress ||
    company.address ||
    "India";

  const status =
    company.companyStatus ||
    company.status ||
    "";

  const roles = Array.isArray(company.roles)
    ? company.roles.slice(0, 4)
    : [];

  return `
    <article class="company-card">

      <div class="company-initial">
        ${escapeHTML(getInitials(name))}
      </div>

      <h3>${escapeHTML(name)}</h3>

      <p>${escapeHTML(industry)}</p>

      <div class="company-details">
        <span>📍 ${escapeHTML(location)}</span>
        ${status ? `<span>${escapeHTML(status)}</span>` : ""}
      </div>

      ${
        roles.length
          ? `<div class="company-roles">
              ${roles.map(role =>
                `<span>${escapeHTML(role)}</span>`
              ).join("")}
            </div>`
          : ""
      }

      ${
        company._id
          ? `<div class="company-card-actions">
              <button
                type="button"
                class="outline small full view-company-jobs-btn"
                data-company-id="${escapeHTML(company._id)}"
                data-company-name="${escapeHTML(name)}"
              >
                View Live Jobs
              </button>
            </div>`
          : ""
      }

    </article>
  `;
}

function renderCompanyList(list) {
  const container = $("companyList");

  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No companies found</h3>
        <p>Try searching with another company name or industry.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(renderCompany).join("");
}

async function loadCompanies() {
  const container = $("companyList");

  try {
    if (container) {
      container.innerHTML = "<p>Loading companies...</p>";
    }

    const query = $("companyQuery")?.value?.trim() || "";

    const params = new URLSearchParams({
      page: "1",
      limit: "100"
    });

    if (query) {
      params.set("q", query);
    }

    const data = await request(
      `/companies?${params.toString()}`
    );

    companies = getArray(
      data,
      ["companies", "results", "data"]
    );

    renderCompanyList(companies);

    if ($("companyCount")) {
      const total = data.count ?? companies.length;

      $("companyCount").textContent =
        `${Number(total).toLocaleString("en-IN")} companies found`;
    }

    if ($("statCompanies")) {
      $("statCompanies").textContent =
        companies.length.toLocaleString("en-IN");
    }

  } catch (error) {
    console.error("Company loading error:", error);

    if (container) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>Unable to load companies</h3>
          <p>${escapeHTML(error.message)}</p>
        </div>
      `;
    }
  }
}

let companySearchTimer;

$("companyQuery")?.addEventListener("input", () => {
  clearTimeout(companySearchTimer);

  companySearchTimer = setTimeout(() => {
    loadCompanies();
  }, 350);
});

/* =========================================
   MY APPLICATIONS
========================================= */

async function loadMyApplications() {
  const container = $("applicationsList");

  if (!container) return;

  if (!currentUser) {
    container.innerHTML =
      "<p>Please login to view your applications.</p>";
    return;
  }

  if (currentUser.role !== "applicant") {
    container.innerHTML =
      "<p>This page is available for applicant accounts.</p>";
    return;
  }

  container.innerHTML = "<p>Loading applications...</p>";

  try {
    const data = await request("/applications/me");

    const applications = getArray(
      data,
      ["applications", "results", "data"]
    );

    if (!applications.length) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No applications found</h3>
          <p>Your submitted applications will appear here when available.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = applications.map(application => {
      const job = application.jobId || application.job || {};

      return `
        <article class="application-card">

          <h3>
            ${escapeHTML(
              job.role ||
              job.title ||
              application.jobTitle ||
              "Job application"
            )}
          </h3>

          <p>
            ${escapeHTML(
              job.companyName ||
              job.company?.name ||
              "Company"
            )}
          </p>

          <p>
            ${escapeHTML(job.location || "Location not specified")}
          </p>

          <span>
            Status: ${escapeHTML(application.status || "Submitted")}
          </span>

        </article>
      `;
    }).join("");

  } catch (error) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Applications could not be loaded</h3>
        <p>${escapeHTML(error.message)}</p>
      </div>
    `;
  }
}

/* =========================================
   AI CAREER CHAT
========================================= */

function addChatMessage(role, message) {
  const container = $("chatMessages");

  if (!container) return;

  const messageElement = document.createElement("div");

  messageElement.className =
    `chat-message ${role === "user" ? "user" : "assistant"}`;

  const avatar = document.createElement("div");

  avatar.className = "message-avatar";

  avatar.textContent = role === "user"
    ? getInitials(currentUser?.fullName || "You")
    : "AI";

  const content = document.createElement("div");

  content.className = "message-content";

  const heading = document.createElement("strong");

  heading.textContent = role === "user"
    ? "You"
    : "CarrerNova AI";

  const paragraph = document.createElement("p");

  paragraph.textContent = message;

  content.append(heading, paragraph);
  messageElement.append(avatar, content);

  container.appendChild(messageElement);

  container.scrollTop = container.scrollHeight;
}

function setChatLoading(loading) {
  isChatSending = loading;

  const sendButton = $("sendChatBtn");
  const input = $("chatInput");

  if (sendButton) {
    sendButton.disabled = loading;
    sendButton.textContent = loading ? "Sending..." : "Send";
  }

  if (input) {
    input.disabled = loading;
  }
}

async function sendChatMessage(message) {
  if (!message.trim()) return;

  if (!currentUser) {
    addChatMessage(
      "assistant",
      "Please log in to use your AI Career Chat."
    );
    return;
  }

  if (isChatSending) return;

  addChatMessage("user", message);

  chatHistory.push({
    role: "user",
    content: message
  });

  setChatLoading(true);

  try {
    const data = await request("/chat", {
      method: "POST",
      body: JSON.stringify({
        message,
        history: chatHistory.slice(-12)
      })
    });

    const reply =
      data.reply ||
      data.message ||
      data.response ||
      "I could not generate a response. Please try again.";

    addChatMessage("assistant", reply);

    chatHistory.push({
      role: "assistant",
      content: reply
    });

  } catch (error) {
    console.error("AI chat error:", error);

    addChatMessage(
      "assistant",
      error.status === 404
        ? "The AI chat service is not available on the server yet."
        : `I could not process your message: ${error.message}`
    );

  } finally {
    setChatLoading(false);
  }
}

$("chatForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const input = $("chatInput");
  const message = input?.value.trim();

  if (!message) return;

  input.value = "";

  await sendChatMessage(message);
});

$("clearChatBtn")?.addEventListener("click", async () => {
  chatHistory = [];

  if (currentUser) {
    try {
      await request("/chat/history", { method: "DELETE" });
    } catch (error) {
      console.warn("Clear chat history error:", error.message);
    }
  }

  const container = $("chatMessages");

  if (container) {
    container.innerHTML = `
      <div class="chat-message assistant">

        <div class="message-avatar">AI</div>

        <div class="message-content">
          <strong>CarrerNova AI</strong>

          <p>
            Hello! What would you like help with today?
            Ask me about programming, interviews or career opportunities.
          </p>
        </div>

      </div>
    `;
  }
});

/* =========================================
   MODAL HELPERS
========================================= */

function openModal(eyebrow, title, bodyHtml) {
  if ($("modalEyebrow")) $("modalEyebrow").textContent = eyebrow;
  if ($("modalTitle")) $("modalTitle").textContent = title;
  if ($("modalBody")) $("modalBody").innerHTML = bodyHtml;
  $("appModal")?.classList.remove("hidden");
}

function closeModal() {
  $("appModal")?.classList.add("hidden");
}

$("closeModalBtn")?.addEventListener("click", closeModal);

$("appModal")?.addEventListener("click", (event) => {
  if (event.target === $("appModal")) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !$("appModal")?.classList.contains("hidden")) {
    closeModal();
  }
});

/* =========================================
   USER FEATURE DATA & CHAT HISTORY
========================================= */

async function loadChatHistory() {
  if (!currentUser || chatHistoryLoaded) return;

  try {
    const data = await request("/chat/history");
    const messages = getArray(data, ["messages"]);
    chatHistoryLoaded = true;

    if (!messages.length) return;

    const container = $("chatMessages");
    if (container) container.innerHTML = "";
    chatHistory = [];

    for (const item of messages) {
      addChatMessage(item.role, item.content);
      chatHistory.push({ role: item.role, content: item.content });
    }
  } catch (error) {
    console.warn("Unable to load chat history:", error.message);
  }
}

async function loadUserFeatureData() {
  if (!currentUser) return;

  if (currentUser.role === "applicant") {
    try {
      const [profileRes, savedRes] = await Promise.allSettled([
        request("/profiles/me"),
        request("/saved-jobs")
      ]);

      if (profileRes.status === "fulfilled" && profileRes.value?.profile?.skills) {
        applicantSkills = profileRes.value.profile.skills;
      }

      if (savedRes.status === "fulfilled") {
        savedJobsList = getArray(savedRes.value, ["savedJobs"]);
        savedJobKeys = new Set(savedJobsList.map(item => item.jobKey));
      }

      if (jobs.length) {
        renderVisibleJobs();
        renderJobList(jobs.slice(0, 6), $("featuredJobs"));
      }
    } catch (error) {
      console.warn("User feature load warning:", error.message);
    }
  }
}

/* =========================================
   SAVED JOBS & AI JOB ACTIONS
========================================= */

async function toggleSaveJob(job) {
  if (!currentUser) {
    showPage("auth");
    setAuthMode("login");
    return;
  }

  if (currentUser.role !== "applicant") {
    alert("Only applicant accounts can save jobs.");
    return;
  }

  const jobKey = getJobKey(job);

  try {
    if (savedJobKeys.has(jobKey)) {
      await request(`/saved-jobs/${encodeURIComponent(jobKey)}`, { method: "DELETE" });
      savedJobKeys.delete(jobKey);
    } else {
      await request("/saved-jobs", {
        method: "POST",
        body: JSON.stringify({
          jobKey,
          jobId: job._id || null,
          source: job.source || "CarrerNova AI",
          role: getJobTitle(job),
          companyName: getJobCompany(job),
          location: getJobLocation(job),
          jobType: job.jobType || "All Levels",
          salary: job.salary || "Not disclosed",
          skills: Array.isArray(job.skills) ? job.skills : [],
          description: job.description || "",
          applicationUrl: job.applicationUrl || job.redirect_url || ""
        })
      });
      savedJobKeys.add(jobKey);
    }

    renderVisibleJobs();
    renderJobList(jobs.slice(0, 6), $("featuredJobs"));
    if (currentPage === "saved") loadSavedJobs();
  } catch (error) {
    alert(error.message);
  }
}

async function loadSavedJobs() {
  const container = $("savedJobsList");
  if (!container) return;

  if (!currentUser || currentUser.role !== "applicant") {
    container.innerHTML = "<p class=\"muted\">Log in as an applicant to view saved jobs.</p>";
    return;
  }

  container.innerHTML = "<p>Loading saved jobs...</p>";

  try {
    const data = await request("/saved-jobs");
    savedJobsList = getArray(data, ["savedJobs"]);
    savedJobKeys = new Set(savedJobsList.map(item => item.jobKey));

    if (!savedJobsList.length) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No saved jobs yet</h3>
          <p>Click "Save" on any job card to bookmark it here.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = savedJobsList.map((saved, index) => `
      <article class="job-card">
        <span class="eyebrow">${escapeHTML(saved.jobType || "All Levels")}</span>
        <h3>${escapeHTML(saved.role)}</h3>
        <p class="company">${escapeHTML(saved.companyName || "Company")}</p>
        <p>📍 ${escapeHTML(saved.location || "India")}</p>
        <p>💰 ${escapeHTML(saved.salary || "Not disclosed")}</p>
        <div class="job-ai-actions">
          <button type="button" class="primary small apply-saved-btn" data-saved-index="${index}">Apply Now</button>
          <button type="button" class="outline small remove-saved-btn" data-job-key="${escapeHTML(saved.jobKey)}">Remove</button>
        </div>
      </article>
    `).join("");
  } catch (error) {
    container.innerHTML = `<div class="empty-state"><h3>Unable to load saved jobs</h3><p>${escapeHTML(error.message)}</p></div>`;
  }
}

async function openCoverLetterModal(job) {
  if (!currentUser) {
    showPage("auth");
    setAuthMode("login");
    return;
  }

  const role = getJobTitle(job);
  const companyName = getJobCompany(job);

  openModal("AI COVER LETTER", `${role} — ${companyName}`, "<p>Generating tailored cover letter with AI...</p>");

  try {
    const data = await request("/ai/cover-letter", {
      method: "POST",
      body: JSON.stringify({
        role,
        companyName,
        description: job.description || "",
        requiredSkills: job.skills || []
      })
    });

    openModal(
      "AI COVER LETTER",
      `${role} — ${companyName}`,
      `
        <div id="coverLetterOutput" class="ai-output-box">${escapeHTML(data.coverLetter)}</div>
        <div class="form-actions" style="margin-top: 14px;">
          <button type="button" class="primary small" id="copyCoverLetterBtn">Copy Cover Letter</button>
        </div>
      `
    );
  } catch (error) {
    openModal("AI COVER LETTER", role, `<p class="notice error">${escapeHTML(error.message)}</p>`);
  }
}

async function openRoadmapModal(job) {
  if (!currentUser) {
    showPage("auth");
    setAuthMode("login");
    return;
  }

  const role = getJobTitle(job);

  openModal("SKILL-GAP ROADMAP", role, "<p>Building your personalized learning roadmap...</p>");

  try {
    const data = await request("/ai/roadmap", {
      method: "POST",
      body: JSON.stringify({
        role,
        requiredSkills: job.skills || [],
        userSkills: applicantSkills
      })
    });

    openModal(
      "SKILL-GAP ROADMAP",
      role,
      `<div class="ai-output-box">${escapeHTML(data.roadmap)}</div>`
    );
  } catch (error) {
    openModal("SKILL-GAP ROADMAP", role, `<p class="notice error">${escapeHTML(error.message)}</p>`);
  }
}

function renderInterviewModal() {
  const threadHtml = interviewState.history.map(msg => `
    <div class="chat-message ${msg.role === "user" ? "user" : "assistant"}">
      <div class="message-avatar">${msg.role === "user" ? "You" : "AI"}</div>
      <div class="message-content">
        <strong>${msg.role === "user" ? "You" : "Interviewer AI"}</strong>
        <p>${escapeHTML(msg.content)}</p>
      </div>
    </div>
  `).join("");

  openModal(
    "AI MOCK INTERVIEW",
    `${interviewState.role}${interviewState.companyName ? ` — ${interviewState.companyName}` : ""}`,
    `
      <div id="interviewThread" class="interview-thread">${threadHtml}</div>
      <form id="interviewForm" class="feature-form">
        <textarea id="interviewAnswer" rows="3" required placeholder="Type your interview answer..."></textarea>
        <div class="form-actions">
          <button type="submit" class="primary small" id="sendInterviewBtn">Submit Answer</button>
        </div>
      </form>
    `
  );

  const thread = $("interviewThread");
  if (thread) thread.scrollTop = thread.scrollHeight;
}

async function startMockInterview(job) {
  if (!currentUser) {
    showPage("auth");
    setAuthMode("login");
    return;
  }

  interviewState = {
    role: getJobTitle(job),
    companyName: getJobCompany(job),
    history: []
  };

  openModal("AI MOCK INTERVIEW", interviewState.role, "<p>Starting your 5-question mock interview...</p>");

  try {
    const data = await request("/ai/interview", {
      method: "POST",
      body: JSON.stringify({
        role: interviewState.role,
        companyName: interviewState.companyName,
        history: []
      })
    });

    interviewState.history.push({ role: "assistant", content: data.reply });
    renderInterviewModal();
  } catch (error) {
    openModal("AI MOCK INTERVIEW", interviewState.role, `<p class="notice error">${escapeHTML(error.message)}</p>`);
  }
}

async function openCompanyJobsModal(companyId, companyName) {
  openModal("LIVE VACANCIES", companyName, "<p>Searching live openings for this company...</p>");

  try {
    const data = await request(`/companies/${encodeURIComponent(companyId)}/jobs`);
    const list = getArray(data, ["jobs"]);

    if (!list.length) {
      openModal(
        "LIVE VACANCIES",
        companyName,
        `<p class="muted">${escapeHTML(data.message || "No live vacancies found for this company right now.")}</p>`
      );
      return;
    }

    openModal(
      "LIVE VACANCIES",
      `${companyName} (${list.length})`,
      list.map(job => `
        <article class="employer-app-row" style="margin-bottom: 12px;">
          <div>
            <h3>${escapeHTML(job.role)}</h3>
            <p>📍 ${escapeHTML(job.location || "India")} · 💰 ${escapeHTML(job.salary || "Not disclosed")}</p>
          </div>
          ${
            job.applicationUrl
              ? `<a class="primary small" href="${escapeHTML(job.applicationUrl)}" target="_blank" rel="noopener noreferrer">Apply</a>`
              : ""
          }
        </article>
      `).join("")
    );
  } catch (error) {
    openModal("LIVE VACANCIES", companyName, `<p class="notice error">${escapeHTML(error.message)}</p>`);
  }
}

document.addEventListener("click", async (event) => {
  const bookmarkBtn = event.target.closest(".bookmark-btn");
  if (bookmarkBtn) {
    const idx = Number(bookmarkBtn.dataset.jobIndex);
    if (jobs[idx]) toggleSaveJob(jobs[idx]);
    return;
  }

  const coverBtn = event.target.closest(".ai-cover-letter-btn");
  if (coverBtn) {
    const idx = Number(coverBtn.dataset.jobIndex);
    if (jobs[idx]) openCoverLetterModal(jobs[idx]);
    return;
  }

  const roadmapBtn = event.target.closest(".ai-roadmap-btn");
  if (roadmapBtn) {
    const idx = Number(roadmapBtn.dataset.jobIndex);
    if (jobs[idx]) openRoadmapModal(jobs[idx]);
    return;
  }

  const interviewBtn = event.target.closest(".ai-interview-btn");
  if (interviewBtn) {
    const idx = Number(interviewBtn.dataset.jobIndex);
    if (jobs[idx]) startMockInterview(jobs[idx]);
    return;
  }

  const companyJobsBtn = event.target.closest(".view-company-jobs-btn");
  if (companyJobsBtn) {
    openCompanyJobsModal(companyJobsBtn.dataset.companyId, companyJobsBtn.dataset.companyName || "Company");
    return;
  }

  if (event.target.closest("#copyCoverLetterBtn")) {
    const text = $("coverLetterOutput")?.textContent || "";
    try {
      await navigator.clipboard.writeText(text);
      event.target.textContent = "Copied!";
    } catch {
      alert("Select and copy the cover letter text manually.");
    }
    return;
  }

  const applySavedBtn = event.target.closest(".apply-saved-btn");
  if (applySavedBtn) {
    const idx = Number(applySavedBtn.dataset.savedIndex);
    const saved = savedJobsList[idx];
    if (saved) {
      applyForJob({
        ...saved,
        _id: saved.jobId || undefined
      });
    }
    return;
  }

  const removeSavedBtn = event.target.closest(".remove-saved-btn");
  if (removeSavedBtn) {
    try {
      await request(`/saved-jobs/${encodeURIComponent(removeSavedBtn.dataset.jobKey)}`, { method: "DELETE" });
      savedJobKeys.delete(removeSavedBtn.dataset.jobKey);
      loadSavedJobs();
      renderVisibleJobs();
    } catch (error) {
      alert(error.message);
    }
    return;
  }

  const toggleJobBtn = event.target.closest(".toggle-employer-job-btn");
  if (toggleJobBtn) {
    try {
      const nextActive = toggleJobBtn.dataset.active !== "true";
      await request(`/employer/jobs/${encodeURIComponent(toggleJobBtn.dataset.jobId)}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextActive })
      });
      loadEmployerDashboard();
      loadJobs();
    } catch (error) {
      alert(error.message);
    }
  }
});

document.addEventListener("submit", async (event) => {
  if (event.target.id !== "interviewForm") return;
  event.preventDefault();

  const answerInput = $("interviewAnswer");
  const sendBtn = $("sendInterviewBtn");
  const answer = answerInput?.value.trim();
  if (!answer) return;

  interviewState.history.push({ role: "user", content: answer });
  renderInterviewModal();

  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.textContent = "Thinking...";
  }

  try {
    const data = await request("/ai/interview", {
      method: "POST",
      body: JSON.stringify({
        role: interviewState.role,
        companyName: interviewState.companyName,
        history: interviewState.history.slice(0, -1),
        answer
      })
    });

    interviewState.history.push({ role: "assistant", content: data.reply });
    renderInterviewModal();
  } catch (error) {
    alert(error.message);
  }
});

/* =========================================
   EDITABLE APPLICANT PROFILE
========================================= */

async function loadApplicantProfile() {
  if (!currentUser || currentUser.role !== "applicant") return;

  try {
    const data = await request("/profiles/me");
    const profile = data.profile;
    if (!profile) return;

    if ($("profileCareerType")) $("profileCareerType").value = profile.careerType || "Fresher";
    if ($("profileEducation")) $("profileEducation").value = profile.education || "";
    if ($("profileGraduationYear")) $("profileGraduationYear").value = profile.graduationYear || "";
    if ($("profileDesignation")) $("profileDesignation").value = profile.designation || "";
    if ($("profileExperienceYears")) $("profileExperienceYears").value = profile.experienceYears ?? "";
    if ($("profilePreviousCompany")) $("profilePreviousCompany").value = profile.previousCompany || "";
    if ($("profileSkills")) $("profileSkills").value = (profile.skills || []).join(", ");
    if ($("profileProjects")) $("profileProjects").value = profile.projects || "";

    applicantSkills = profile.skills || [];
  } catch (error) {
    console.warn("Unable to load profile:", error.message);
  }
}

$("profileForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const btn = $("saveProfileBtn");
  const msg = $("profileMessage");

  const skills = String($("profileSkills")?.value || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);

  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Saving...";
    }

    const data = await request("/profiles", {
      method: "POST",
      body: JSON.stringify({
        careerType: $("profileCareerType")?.value,
        education: $("profileEducation")?.value.trim(),
        graduationYear: $("profileGraduationYear")?.value,
        designation: $("profileDesignation")?.value.trim(),
        experienceYears: $("profileExperienceYears")?.value,
        previousCompany: $("profilePreviousCompany")?.value.trim(),
        skills,
        projects: $("profileProjects")?.value.trim()
      })
    });

    applicantSkills = data.profile?.skills || skills;
    showMessage(msg, "Profile saved successfully!", "success");

    if (jobs.length) {
      renderVisibleJobs();
      renderJobList(jobs.slice(0, 6), $("featuredJobs"));
    }
  } catch (error) {
    showMessage(msg, error.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Save Profile";
    }
  }
});

/* =========================================
   AI RESUME ANALYZER
========================================= */

function renderResumeAnalysis(analysis) {
  const container = $("resumeResult");
  if (!container) return;

  if (!analysis) {
    container.innerHTML = "";
    return;
  }

  const skillsHtml = (analysis.extractedSkills || [])
    .map(s => `<span>${escapeHTML(s)}</span>`)
    .join("");

  const matchesHtml = (analysis.matches || []).length
    ? analysis.matches.map(m => `
        <article class="employer-app-row">
          <div>
            <h3>${escapeHTML(m.role)}</h3>
            <p>${escapeHTML(m.companyName)} · 📍 ${escapeHTML(m.location || "India")}</p>
            <p>${escapeHTML(m.explanation || "")}</p>
          </div>
          <span class="match-badge">${Number(m.score) || 0}% match</span>
        </article>
      `).join("")
    : `<p class="muted">No matching employer jobs found yet.</p>`;

  container.innerHTML = `
    <section class="feature-card">
      <p class="eyebrow">LATEST ANALYSIS · ${escapeHTML(analysis.fileName || "Resume.pdf")}</p>
      <h2>Summary</h2>
      <p>${escapeHTML(analysis.summary || "No summary available.")}</p>

      <h3>Extracted Skills (${(analysis.extractedSkills || []).length})</h3>
      <div class="job-tags">${skillsHtml || "<span>None detected</span>"}</div>

      <div class="resume-grid">
        <div>
          <h3>Strengths</h3>
          <ul class="resume-list">
            ${(analysis.strengths || []).map(item => `<li>${escapeHTML(item)}</li>`).join("")}
          </ul>
        </div>
        <div>
          <h3>Recommended Skills &amp; Improvements</h3>
          <ul class="resume-list">
            ${(analysis.missingSkills || []).map(item => `<li>Add skill: ${escapeHTML(item)}</li>`).join("")}
            ${(analysis.recommendations || []).map(item => `<li>${escapeHTML(item)}</li>`).join("")}
          </ul>
        </div>
      </div>
    </section>

    <section class="feature-card">
      <h2>Top Job Matches</h2>
      <div class="application-list">${matchesHtml}</div>
    </section>
  `;
}

async function loadLatestResumeAnalysis() {
  if (!currentUser || currentUser.role !== "applicant") return;

  try {
    const data = await request("/resume/latest");
    if (data.analysis) {
      if (Array.isArray(data.analysis.extractedSkills) && !applicantSkills.length) {
        applicantSkills = data.analysis.extractedSkills;
      }
      renderResumeAnalysis(data.analysis);
    }
  } catch (error) {
    console.warn("Unable to load resume analysis:", error.message);
  }
}

$("resumeForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser || currentUser.role !== "applicant") {
    showMessage($("resumeMessage"), "Please log in as an applicant to analyze your resume.", "error");
    return;
  }

  const fileInput = $("resumeFile");
  const file = fileInput?.files?.[0];
  if (!file) {
    showMessage($("resumeMessage"), "Please choose a PDF file.", "error");
    return;
  }

  const btn = $("analyzeResumeBtn");
  const msg = $("resumeMessage");
  const formData = new FormData();
  formData.append("resume", file);

  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Analyzing...";
    }
    showMessage(msg, "Reading PDF and running AI analysis...", "");

    const data = await request("/resume/analyze", {
      method: "POST",
      body: formData
    });

    if (data.analysis?.extractedSkills?.length) {
      applicantSkills = [...new Set([...applicantSkills, ...data.analysis.extractedSkills])];
    }

    renderResumeAnalysis(data.analysis);
    showMessage(msg, "Resume analyzed successfully!", "success");

    if (jobs.length) {
      renderVisibleJobs();
      renderJobList(jobs.slice(0, 6), $("featuredJobs"));
    }
  } catch (error) {
    showMessage(msg, error.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Analyze Resume with AI";
    }
  }
});

/* =========================================
   EMPLOYER DASHBOARD
========================================= */

async function loadEmployerDashboard() {
  if (!currentUser || currentUser.role !== "employer") return;

  const jobsContainer = $("employerJobsList");
  const appsContainer = $("employerApplicationsList");

  try {
    const [jobsRes, appsRes] = await Promise.all([
      request("/employer/jobs"),
      request("/employer/applications")
    ]);

    const myJobs = getArray(jobsRes, ["jobs"]);
    const myApps = getArray(appsRes, ["applications"]);

    if (jobsContainer) {
      jobsContainer.innerHTML = myJobs.length
        ? myJobs.map(job => `
            <article class="employer-app-row">
              <div>
                <h3>${escapeHTML(job.role)}</h3>
                <p>${escapeHTML(job.companyName)} · 📍 ${escapeHTML(job.location || "India")} · ${escapeHTML(job.jobType)}</p>
                <p>Skills: ${escapeHTML((job.skills || []).join(", ") || "None")}</p>
              </div>
              <button
                type="button"
                class="outline small toggle-employer-job-btn"
                data-job-id="${escapeHTML(job._id)}"
                data-active="${Boolean(job.isActive)}"
              >
                ${job.isActive ? "Active (Pause)" : "Paused (Activate)"}
              </button>
            </article>
          `).join("")
        : `<p class="muted">You haven't posted any jobs yet.</p>`;
    }

    if (appsContainer) {
      appsContainer.innerHTML = myApps.length
        ? myApps.map(app => {
            const job = app.jobId || {};
            const applicant = app.userId || {};
            return `
              <article class="employer-app-row">
                <div>
                  <h3>${escapeHTML(applicant.fullName || "Applicant")} (${escapeHTML(applicant.email || "")})</h3>
                  <p>Applied for: <strong>${escapeHTML(job.role || "Job")}</strong> · Match Score: <strong>${Number(app.matchScore) || 0}%</strong></p>
                </div>
                <div class="status-controls">
                  <select class="status-select employer-status-select" data-app-id="${escapeHTML(app._id)}" aria-label="Application status">
                    ${["Submitted", "Under Review", "Shortlisted", "Rejected"].map(st =>
                      `<option value="${st}" ${app.status === st ? "selected" : ""}>${st}</option>`
                    ).join("")}
                  </select>
                </div>
              </article>
            `;
          }).join("")
        : `<p class="muted">No candidate applications received yet.</p>`;
    }
  } catch (error) {
    if (jobsContainer) jobsContainer.innerHTML = `<p class="notice error">${escapeHTML(error.message)}</p>`;
  }
}

document.addEventListener("change", async (event) => {
  const select = event.target.closest(".employer-status-select");
  if (!select) return;

  try {
    await request(`/employer/applications/${encodeURIComponent(select.dataset.appId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: select.value })
    });
  } catch (error) {
    alert(error.message);
  }
});

$("postJobForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const btn = $("postJobBtn");
  const msg = $("postJobMessage");
  const formData = new FormData(form);

  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Posting...";
    }

    await request("/jobs", {
      method: "POST",
      body: JSON.stringify({
        role: formData.get("role")?.trim(),
        companyName: formData.get("companyName")?.trim(),
        location: formData.get("location")?.trim(),
        jobType: formData.get("jobType"),
        salary: formData.get("salary")?.trim(),
        vacancies: formData.get("vacancies"),
        skills: formData.get("skills"),
        description: formData.get("description")?.trim()
      })
    });

    form.reset();
    showMessage(msg, "Job posted successfully!", "success");
    loadEmployerDashboard();
    loadJobs();
  } catch (error) {
    showMessage(msg, error.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Post Job";
    }
  }
});

/* =========================================
   CHANGE PASSWORD
========================================= */

$("changePasswordForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const btn = $("changePasswordBtn");
  const msg = $("passwordMessage");
  const formData = new FormData(form);

  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (newPassword !== confirmPassword) {
    showMessage(msg, "New password and confirmation do not match.", "error");
    return;
  }

  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Updating...";
    }

    const data = await request("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword })
    });

    form.reset();
    showMessage(msg, data.message || "Password updated successfully!", "success");
  } catch (error) {
    showMessage(msg, error.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Update Password";
    }
  }
});

/* =========================================
   INITIAL LOAD
========================================= */

async function loadData() {
  await Promise.allSettled([
    loadJobs(),
    loadCompanies()
  ]);
}

async function initializeApp() {
  try {
    const savedUser = localStorage.getItem("cn_user");

    if (savedUser) {
      currentUser = JSON.parse(savedUser);
    }

  } catch {
    currentUser = null;
  }

  updateAuthUI();

  await restoreSession();
  await Promise.allSettled([
    loadData(),
    loadUserFeatureData()
  ]);

  showPage("home");
}

document.addEventListener(
  "DOMContentLoaded",
  initializeApp
);

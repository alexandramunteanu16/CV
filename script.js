// ====== CONFIG ======
const GITHUB_USERNAME = "alexandramunteanu16";
const STORAGE_KEY = "studies";

// ====== STARE GLOBALĂ ======
let allRepos = [];
let studies = [];

// ====== ELEMENTE DOM ======
const reposContainer = document.getElementById("repos");
const errorBox = document.getElementById("error");
const loadingEl = document.getElementById("loading");
const searchInput = document.getElementById("search");
const languageSelect = document.getElementById("language-filter");
const sortSelect = document.getElementById("sort");
const studiesForm = document.getElementById("studies-form");
const studiesList = document.getElementById("studies-list");
const studiesError = document.getElementById("studies-error");

function showError(el, message) {
  el.textContent = message;
  el.classList.remove("hidden");
}
function hideError(el) {
  el.classList.add("hidden");
}

// ====== 1. FETCH DATE DIN GITHUB ======
async function fetchRepos() {
  try {
    hideError(errorBox);
    const response = await fetch(`https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100`);
    if (!response.ok) {
      if (response.status === 404) throw new Error(`Utilizatorul "${GITHUB_USERNAME}" nu există.`);
      throw new Error(`Eroare API GitHub (cod ${response.status}).`);
    }
    allRepos = await response.json();
    populateLanguages();
    updateUI();
  } catch (err) {
    showError(errorBox, err.message || "Nu s-au putut încărca proiectele. Încearcă mai târziu.");
  } finally {
    loadingEl.classList.add("hidden");
  }
}

function renderRepos(repos) {
  reposContainer.innerHTML = "";
  if (repos.length === 0) {
    reposContainer.textContent = "Niciun proiect găsit.";
    return;
  }
  repos.forEach(repo => {
    const card = document.createElement("div");
    card.className = "card";

    const title = document.createElement("h3");
    const link = document.createElement("a");
    link.href = repo.html_url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = repo.name;
    title.appendChild(link);

    const desc = document.createElement("p");
    desc.textContent = repo.description || "Fără descriere.";

    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `⭐ ${repo.stargazers_count} · ${repo.language || "N/A"}`;

    card.append(title, desc, meta);
    reposContainer.appendChild(card);
  });
}

// ====== 2. FILTRARE + SORTARE ======
function populateLanguages() {
  const languages = [...new Set(allRepos.map(r => r.language).filter(Boolean))].sort();
  languages.forEach(lang => {
    const option = document.createElement("option");
    option.value = lang;
    option.textContent = lang;
    languageSelect.appendChild(option);
  });
}

function updateUI() {
  const text = searchInput.value.trim().toLowerCase();
  const lang = languageSelect.value;
  const order = sortSelect.value;

  const result = allRepos
    .filter(r => r.name.toLowerCase().includes(text))
    .filter(r => lang === "all" || r.language === lang)
    .sort((a, b) => {
      const diff = new Date(a.created_at) - new Date(b.created_at);
      return order === "newest" ? -diff : diff;
    });

  renderRepos(result);
}

searchInput.addEventListener("input", updateUI);
languageSelect.addEventListener("change", updateUI);
sortSelect.addEventListener("change", updateUI);

// ====== 3. STUDII (localStorage) ======
function loadStudies() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    studies = data ? JSON.parse(data) : [];
  } catch (err) {
    studies = [];
    showError(studiesError, "Datele salvate sunt corupte și nu au putut fi citite.");
  }
  renderStudies();
}

function saveStudies() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(studies));
  } catch (err) {
    showError(studiesError, "Nu s-au putut salva datele în browser.");
  }
}

function renderStudies() {
  studiesList.innerHTML = "";
  studies.forEach(item => {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.id = item.id;

    const h = document.createElement("h3");
    h.textContent = item.institution;
    const p = document.createElement("p");
    p.className = "meta";
    p.textContent = item.period;
    const d = document.createElement("p");
    d.textContent = item.description;

    // BONUS: buton Delete
    const del = document.createElement("button");
    del.className = "delete-btn";
    del.textContent = "Șterge";
    del.addEventListener("click", () => deleteStudy(item.id));

    card.append(h, p, d, del);
    studiesList.appendChild(card);
  });
}

studiesForm.addEventListener("submit", e => {
  e.preventDefault();
  hideError(studiesError);
  const entry = {
    id: Date.now(),
    institution: document.getElementById("institution").value.trim(),
    period: document.getElementById("period").value.trim(),
    description: document.getElementById("description").value.trim()
  };
  studies.push(entry);
  saveStudies();
  renderStudies();
  studiesForm.reset();
});

// BONUS: ștergere
function deleteStudy(id) {
  studies = studies.filter(s => s.id !== id);   // 1. scoate din array
  saveStudies();                                 // 2. actualizează localStorage
  const card = studiesList.querySelector(`[data-id="${id}"]`);
  if (card) card.remove();                       // 3. scoate din DOM
}

// ====== 4. NAVIGARE (doar clase CSS) ======
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".section").forEach(s => s.classList.add("hidden"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.section).classList.remove("hidden");
  });
});

// ====== INIT ======
fetchRepos();
loadStudies();
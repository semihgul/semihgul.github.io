(() => {
  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  const state = {
    lang: getInitialLang(),
    filter: "all",
    lightboxItems: [],
    lightboxIndex: 0
  };

  function getInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get("lang");
    if (paramLang === "tr" || paramLang === "en") return paramLang;
    try {
      const saved = localStorage.getItem("semihgul_lang");
      if (saved === "tr" || saved === "en") return saved;
    } catch (_) {}
    return "tr";
  }

  function t(key) {
    return (DATA.i18n[state.lang] && DATA.i18n[state.lang][key]) || key;
  }

  function pick(val) {
    if (val && typeof val === "object" && ("tr" in val || "en" in val)) {
      return val[state.lang] || val.tr || val.en || "";
    }
    return val || "";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const ICONS = {
    gamepad: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="4"/></svg>`,
    cube: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
    smartphone: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`,
    compass: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`
  };

  /* ===========================
     Renderers
     =========================== */
  function applyStaticI18n() {
    document.documentElement.lang = state.lang;
    document.title = t("pageTitle");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (key === "hero.subtitle") {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const active = btn.getAttribute("data-lang") === state.lang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const filterBar = document.getElementById("filterBar");
    if (filterBar) filterBar.setAttribute("aria-label", t("ariaFilterBar"));
    if (lightbox) lightbox.setAttribute("aria-label", t("ariaLightbox"));
    if (modalClose) modalClose.setAttribute("aria-label", t("ariaClose"));
    if (lbClose) lbClose.setAttribute("aria-label", t("ariaClose"));
    if (lbPrev) lbPrev.setAttribute("aria-label", t("ariaPrev"));
    if (lbNext) lbNext.setAttribute("aria-label", t("ariaNext"));
  }

  function getVisibleProjects() {
    return DATA.projects.filter((p) => !p.hidden);
  }

  function renderHeroQuicklinks() {
    const container = document.getElementById("heroQuicklinks");
    if (!container) return;
    const links = DATA.liveLinks || [];
    if (links.length === 0) {
      container.hidden = true;
      return;
    }
    container.hidden = false;
    container.innerHTML = `
      <span class="mono-label">${escapeHtml(t("hero.liveLabel"))}</span>
      ${links
        .map(
          (l) => `
          <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(l.label)} ↗
          </a>`
        )
        .join('<span class="dot-sep" aria-hidden="true">·</span>')}
    `;
  }

  function renderMetrics() {
    const container = document.getElementById("profileMetrics");
    if (!container) return;
    container.innerHTML = DATA.metrics
      .map(
        (m) => `
        <div class="metric-box">
          <div class="metric-value">${escapeHtml(m.value)}</div>
          <div class="metric-label">${escapeHtml(pick(m.label))}</div>
        </div>`
      )
      .join("");
  }

  function renderDomains() {
    const container = document.getElementById("domainsGrid");
    if (!container) return;
    container.innerHTML = DATA.domains
      .map(
        (d) => `
        <button type="button" class="domain-card" data-jump-filter="${escapeHtml(d.id)}">
          <div class="domain-top">
            <span class="domain-icon" aria-hidden="true">${ICONS[d.icon] || ""}</span>
            <span class="domain-arrow" aria-hidden="true">↗</span>
          </div>
          <div class="domain-title">${escapeHtml(pick(d.title))}</div>
          <div class="domain-desc">${escapeHtml(pick(d.desc))}</div>
        </button>`
      )
      .join("");

    container.querySelectorAll("[data-jump-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.getAttribute("data-jump-filter");
        renderFilters();
        renderProjects();
        const section = document.getElementById("projects");
        if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function renderFilters() {
    const container = document.getElementById("filterBar");
    if (!container) return;

    const visible = getVisibleProjects();
    const counts = {
      all: visible.length,
      game: visible.filter((p) => p.category === "game").length,
      app: visible.filter((p) => p.category === "app").length,
      "3d": visible.filter((p) => p.category === "3d").length
    };

    const activeCategories = ["game", "app", "3d"].filter((c) => counts[c] > 0);
    if (activeCategories.length <= 1) {
      container.innerHTML = "";
      container.hidden = true;
      return;
    }
    container.hidden = false;

    const items = [
      { id: "all", label: t("filterAll") },
      { id: "game", label: t("filterGame") },
      { id: "app", label: t("filterApp") },
      { id: "3d", label: t("filter3d") }
    ].filter((item) => item.id === "all" || counts[item.id] > 0);

    container.innerHTML = items
      .map((item) => {
        const active = state.filter === item.id;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${active}"
            class="filter-pill ${active ? "is-active" : ""}"
            data-filter="${item.id}"
          >
            <span>${escapeHtml(item.label)}</span>
            <span class="filter-count">${counts[item.id]}</span>
          </button>`;
      })
      .join("");

    container.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.getAttribute("data-filter");
        renderFilters();
        renderProjects();
      });
    });
  }

  function renderProjects() {
    const container = document.getElementById("projectsGrid");
    if (!container) return;

    const visible = getVisibleProjects();
    const list =
      state.filter === "all"
        ? visible
        : visible.filter((p) => p.category === state.filter);

    if (list.length === 0) {
      container.innerHTML = `
        <div class="projects-empty">
          <p>${escapeHtml(t("emptyCategory"))}</p>
          <button type="button" class="btn btn-secondary btn-sm" id="resetFilterBtn">
            ${escapeHtml(t("showAllBtn"))}
          </button>
        </div>`;
      const resetBtn = document.getElementById("resetFilterBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          state.filter = "all";
          renderFilters();
          renderProjects();
        });
      }
      return;
    }

    container.innerHTML = list
      .map((p) => {
        const isFeatured = Boolean(p.featured && state.filter === "all");
        const galleryCount = p.gallery ? p.gallery.length : 0;

        let mediaHtml = "";
        if (p.cover) {
          mediaHtml = `
            <img src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.title)}" loading="lazy" />
            ${p.badge ? `<span class="media-badge">${escapeHtml(pick(p.badge))}</span>` : ""}
            ${galleryCount > 1 ? `<span class="media-count">1 / ${galleryCount}</span>` : ""}
          `;
        } else if (p.typoCover) {
          const toneClass = p.typoCover.tone === "award" ? "tone-award" : "";
          mediaHtml = `
            <div class="project-typo-cover ${toneClass}">
              <span class="typo-kicker">${escapeHtml(p.typoCover.kicker)}</span>
              <div>
                <div class="typo-title">${escapeHtml(p.typoCover.title)}</div>
                <div class="typo-sub">${escapeHtml(pick(p.typoCover.sub))}</div>
              </div>
            </div>
          `;
        }

        const primaryLinks = (p.links || [])
          .slice(0, 2)
          .map(
            (l) => `
            <a
              href="${escapeHtml(l.url)}"
              target="_blank"
              rel="noopener noreferrer"
              class="text-link ${l.primary ? "is-primary" : ""}"
            >
              <span>${escapeHtml(pick(l.label))}</span>
              <span aria-hidden="true">↗</span>
            </a>`
          )
          .join("");

        return `
          <article class="project-card ${isFeatured ? "is-featured" : ""}" data-project-id="${escapeHtml(p.id)}">
            <div class="project-media" data-open-project="${escapeHtml(p.id)}" role="button" tabindex="0" aria-label="${escapeHtml(p.title)}">
              ${mediaHtml}
            </div>
            <div class="project-content">
              <div>
                <div class="project-meta-row">
                  <span class="project-category">${escapeHtml(pick(p.categoryLabel))}</span>
                  <span class="project-year">${escapeHtml(pick(p.year))}</span>
                </div>
                <h3 class="project-title">${escapeHtml(p.title)}</h3>
                <p class="project-summary">${escapeHtml(pick(p.summary))}</p>
                <div class="project-tags">
                  ${(p.tags || []).map((tag) => `<span class="chip">${escapeHtml(tag)}</span>`).join("")}
                </div>
              </div>

              <div class="project-footer">
                <div class="project-links">${primaryLinks}</div>
                <button type="button" class="text-link" data-open-project="${escapeHtml(p.id)}">
                  ${escapeHtml(t("detailsBtn"))} →
                </button>
              </div>
            </div>
          </article>`;
      })
      .join("");

    container.querySelectorAll("[data-open-project]").forEach((trigger) => {
      const open = () => openProjectModal(trigger.getAttribute("data-open-project"));
      trigger.addEventListener("click", open);
      trigger.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function renderLookbook() {
    const section = document.getElementById("visuals");
    const container = document.getElementById("lookbookGrid");
    const navLinks = document.querySelectorAll("[data-nav-visuals]");
    const items = DATA.showLookbook === false ? [] : (DATA.lookbook || []).filter((it) => !it.hidden);

    if (items.length === 0) {
      if (section) section.hidden = true;
      navLinks.forEach((el) => { el.hidden = true; });
      return;
    }

    if (section) section.hidden = false;
    navLinks.forEach((el) => { el.hidden = false; });
    if (!container) return;

    container.innerHTML = items
      .map(
        (item, index) => `
        <figure class="lookbook-item" data-lookbook-index="${index}" role="button" tabindex="0">
          <div class="lookbook-thumb">
            <img src="${escapeHtml(item.src)}" alt="${escapeHtml(pick(item.title))}" loading="lazy" />
          </div>
          <figcaption class="lookbook-caption">
            <strong>${escapeHtml(pick(item.title))}</strong>
            <span>${escapeHtml(item.tag)}</span>
          </figcaption>
        </figure>`
      )
      .join("");

    container.querySelectorAll("[data-lookbook-index]").forEach((el) => {
      const open = () => {
        const idx = Number(el.getAttribute("data-lookbook-index"));
        const lbItems = items.map((it) => ({
          src: it.src,
          caption: `${pick(it.title)} — ${it.tag}`
        }));
        openLightbox(lbItems, idx);
      };
      el.addEventListener("click", open);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function renderAbout() {
    const pContainer = document.getElementById("aboutParagraphs");
    if (pContainer) {
      pContainer.innerHTML = (DATA.about[state.lang] || [])
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join("");
    }

    const tContainer = document.getElementById("toolkitGroups");
    if (tContainer) {
      tContainer.innerHTML = DATA.toolkit
        .map(
          (g) => `
          <div>
            <div class="toolkit-group-label">${escapeHtml(pick(g.label))}</div>
            <div class="toolkit-chips">
              ${g.items.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join("")}
            </div>
          </div>`
        )
        .join("");
    }
  }

  function renderRecognition() {
    const container = document.getElementById("recognitionGrid");
    if (!container) return;

    container.innerHTML = DATA.recognition
      .map(
        (item) => `
        <article class="rec-card ${item.highlight ? "is-highlight" : ""}">
          <div class="rec-top">
            <span class="rec-type">${escapeHtml(pick(item.type))}</span>
            <span class="rec-year">${escapeHtml(item.year)}</span>
          </div>
          <h3 class="rec-title">${escapeHtml(pick(item.title))}</h3>
          <p class="rec-org">${escapeHtml(item.org)}</p>
          <p class="rec-desc">${escapeHtml(pick(item.desc))}</p>
          ${
            item.certificateImage
              ? `<div class="rec-action">
                  <button
                    type="button"
                    class="text-link"
                    data-cert-img="${escapeHtml(item.certificateImage)}"
                    data-cert-caption="${escapeHtml(pick(item.title))} (${escapeHtml(item.year)})"
                  >
                    ${escapeHtml(t("viewCertBtn"))} ↗
                  </button>
                </div>`
              : ""
          }
        </article>`
      )
      .join("");

    container.querySelectorAll("[data-cert-img]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openLightbox(
          [
            {
              src: btn.getAttribute("data-cert-img"),
              caption: btn.getAttribute("data-cert-caption")
            }
          ],
          0
        );
      });
    });
  }

  function renderContactLinks() {
    const container = document.getElementById("contactLinks");
    if (!container) return;

    container.innerHTML = DATA.socials
      .map(
        (s) => `
        <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="social-row">
          <div>
            <div class="social-label">${escapeHtml(s.name)}</div>
            <div class="social-handle">${escapeHtml(s.handle)}</div>
          </div>
          <span aria-hidden="true">↗</span>
        </a>`
      )
      .join("");
  }

  function renderAll() {
    applyStaticI18n();
    renderHeroQuicklinks();
    renderMetrics();
    renderDomains();
    renderFilters();
    renderProjects();
    renderLookbook();
    renderAbout();
    renderRecognition();
    renderContactLinks();
  }

  /* ===========================
     Project Detail Modal
     =========================== */
  const modal = document.getElementById("projectModal");
  const modalBody = document.getElementById("modalBody");
  const modalClose = document.getElementById("modalClose");

  function openProjectModal(projectId) {
    const project = DATA.projects.find((p) => p.id === projectId);
    if (!project || !modal || !modalBody) return;

    const gallery = project.gallery || (project.cover ? [{ src: project.cover, caption: project.title }] : []);
    const highlights = pick(project.highlights);

    const galleryHtml =
      gallery.length > 0
        ? `
          <img
            class="modal-hero-img"
            id="modalHeroImg"
            src="${escapeHtml(gallery[0].src)}"
            alt="${escapeHtml(gallery[0].caption || project.title)}"
            title="${escapeHtml(t("zoomHint"))}"
          />
          ${
            gallery.length > 1
              ? `<div class="modal-thumbs">
                  ${gallery
                    .map(
                      (img, idx) => `
                      <button type="button" class="modal-thumb ${idx === 0 ? "is-active" : ""}" data-thumb-idx="${idx}">
                        <img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.caption || project.title)}" />
                      </button>`
                    )
                    .join("")}
                </div>`
              : ""
          }
        `
        : "";

    const highlightsHtml =
      Array.isArray(highlights) && highlights.length > 0
        ? `
          <p class="eyebrow" style="margin-bottom:10px">${escapeHtml(t("highlightsTitle"))}</p>
          <ul class="modal-highlights">
            ${highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        `
        : "";

    const linksHtml =
      project.links && project.links.length > 0
        ? `<div class="modal-actions">
            ${project.links
              .map(
                (l) => `
                <a
                  href="${escapeHtml(l.url)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn ${l.primary ? "btn-primary" : "btn-secondary"} btn-sm"
                >
                  <span>${escapeHtml(pick(l.label))}</span>
                  <span aria-hidden="true">↗</span>
                </a>`
              )
              .join("")}
          </div>`
        : "";

    modalBody.innerHTML = `
      ${galleryHtml}
      <div class="modal-content-pad">
        <div class="modal-meta">
          <span class="chip chip-accent">${escapeHtml(pick(project.categoryLabel))}</span>
          <span class="chip">${escapeHtml(pick(project.year))}</span>
          ${project.badge ? `<span class="chip">${escapeHtml(pick(project.badge))}</span>` : ""}
        </div>
        <h2 class="modal-title" id="modalTitle">${escapeHtml(project.title)}</h2>
        <p class="modal-desc">${escapeHtml(pick(project.fullDesc || project.summary))}</p>
        ${highlightsHtml}
        <div class="project-tags" style="margin-bottom:${linksHtml ? "18px" : "0"}">
          ${(project.tags || []).map((tag) => `<span class="chip">${escapeHtml(tag)}</span>`).join("")}
        </div>
        ${linksHtml}
      </div>
    `;

    let activeIdx = 0;
    const heroImg = document.getElementById("modalHeroImg");
    const thumbs = modalBody.querySelectorAll("[data-thumb-idx]");

    thumbs.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeIdx = Number(btn.getAttribute("data-thumb-idx"));
        if (heroImg && gallery[activeIdx]) {
          heroImg.src = gallery[activeIdx].src;
          heroImg.alt = gallery[activeIdx].caption || project.title;
        }
        thumbs.forEach((b, i) => b.classList.toggle("is-active", i === activeIdx));
      });
    });

    if (heroImg && gallery.length > 0) {
      heroImg.addEventListener("click", () => {
        openLightbox(gallery, activeIdx);
      });
    }

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  }

  function closeProjectModal() {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!lightbox.classList.contains("is-open")) {
      document.body.classList.remove("no-scroll");
    }
  }

  if (modalClose) modalClose.addEventListener("click", closeProjectModal);
  if (modal) {
    modal.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", closeProjectModal);
    });
  }

  /* ===========================
     Lightbox
     =========================== */
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lbImg");
  const lbCaption = document.getElementById("lbCaption");
  const lbClose = document.getElementById("lbClose");
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");

  function updateLightboxView() {
    const item = state.lightboxItems[state.lightboxIndex];
    if (!item || !lbImg || !lbCaption) return;
    lbImg.src = item.src;
    lbImg.alt = item.caption || "";
    lbCaption.textContent = item.caption || "";

    const multi = state.lightboxItems.length > 1;
    if (lbPrev) lbPrev.style.display = multi ? "flex" : "none";
    if (lbNext) lbNext.style.display = multi ? "flex" : "none";
  }

  function openLightbox(items, index = 0) {
    state.lightboxItems = items;
    state.lightboxIndex = index;
    updateLightboxView();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    if (!modal.classList.contains("is-open")) {
      document.body.classList.remove("no-scroll");
    }
  }

  function stepLightbox(delta) {
    if (state.lightboxItems.length <= 1) return;
    state.lightboxIndex =
      (state.lightboxIndex + delta + state.lightboxItems.length) % state.lightboxItems.length;
    updateLightboxView();
  }

  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", () => stepLightbox(-1));
  if (lbNext) lbNext.addEventListener("click", () => stepLightbox(1));
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (lightbox.classList.contains("is-open")) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    } else if (modal.classList.contains("is-open")) {
      if (e.key === "Escape") closeProjectModal();
    }
  });

  /* ===========================
     Language, Mobile Menu & Copy Email
     =========================== */
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-lang");
      if (next === state.lang) return;
      state.lang = next;
      try {
        localStorage.setItem("semihgul_lang", next);
      } catch (_) {}
      renderAll();
    });
  });

  const menuToggle = document.getElementById("menuToggle");
  const mobileMenu = document.getElementById("mobileMenu");
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!expanded));
      mobileMenu.hidden = expanded;
    });

    mobileMenu.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        mobileMenu.hidden = true;
      });
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  document.querySelectorAll(".copy-email-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const email = btn.getAttribute("data-email") || DATA.email;
      try {
        await navigator.clipboard.writeText(email);
        showToast(t("toastCopied"));
      } catch (_) {
        const input = document.createElement("input");
        input.value = email;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
        showToast(t("toastCopied"));
      }
    });
  });

  renderAll();
})();

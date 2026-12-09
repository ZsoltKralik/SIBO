/* =========================================================================
   SIBO Plate - Shared layout (vanilla JS, no build, works from file://)
   Injects the header + footer on every page, marks the active tab, and owns
   the theme toggle, mobile-nav toggle and reveal-on-scroll behaviour.
   Loads on every page BEFORE app.js.
   ========================================================================= */
(function () {
  "use strict";

  /* The tab bar. Each page also has basic links for use without scripts. */
  const NAV = [
    { href: "index.html",      label: "Home",            page: "home" },
    { href: "foods.html",      label: "Food&nbsp;List",  page: "foods" },
    { href: "swaps.html",      label: "Swaps",           page: "swaps" },
    { href: "meals.html",      label: "A&nbsp;Week's&nbsp;Food", page: "meals" },
    { href: "recipes.html",    label: "Recipes",         page: "recipes" },
    { href: "eating-out.html", label: "Eating&nbsp;Out", page: "eatout" },
    { href: "journey.html",    label: "The&nbsp;Journey",page: "journey" }
  ];

  const active = document.body.dataset.page || "";
  const main = document.querySelector("main");
  if (main) {
    main.id ||= "main-content";
    main.tabIndex = -1;
  }

  const navLinks = NAV.map(n => {
    const on = n.page === active;
    return `<a href="${n.href}"${on ? ' class="is-active" aria-current="page"' : ""}>${n.label}</a>`;
  }).join("");

  const headerHTML = `
    ${main ? `<a class="skip-link" href="#${main.id}">Skip to content</a>` : ""}
    <header class="site-header" id="top">
      <div class="header-inner">
        <a class="brand" href="index.html" aria-label="SIBO Plate home">
          <span class="brand-mark" aria-hidden="true"><img src="assets/img/logo-v2.webp" alt="" class="brand-logo" onerror="this.closest('.brand-mark').classList.add('noimg')"><span class="brand-emoji">🍃</span></span>
          <span class="brand-text">SIBO&nbsp;Plate</span>
        </a>
        <nav id="primaryNav" class="main-nav" aria-label="Primary">${navLinks}</nav>
        <div class="header-actions">
          <button id="themeToggle" class="icon-btn" type="button" aria-label="Dark mode" aria-pressed="false">
            <svg class="theme-moon" aria-hidden="true" viewBox="0 0 24 24"><path d="M20.5 14a8.7 8.7 0 0 1-10.5-10.5A8.8 8.8 0 1 0 20.5 14Z"/></svg>
            <svg class="theme-sun" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>
          </button>
          <button id="navToggle" class="icon-btn nav-toggle" type="button" aria-label="Open menu" aria-controls="primaryNav" aria-expanded="false">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          </button>
        </div>
      </div>
    </header>`;

  const footerHTML = `
    <footer class="site-footer">
      <div class="footer-inner">
        <div class="footer-brand"><span class="brand-mark footer-mark" aria-hidden="true"><img src="assets/img/logo-v2.webp" alt="" class="brand-logo" onerror="this.closest('.brand-mark').classList.add('noimg')"><span class="brand-emoji">🍃</span></span><span class="brand-text">SIBO&nbsp;Plate</span></div>
        <p class="footer-note">
          Built as a free, educational reference following the Low-FODMAP framework. Not a substitute for
          personalised medical or dietetic advice. Always confirm your own tolerances with a professional.
        </p>
        <p class="footer-meta"><a href="index.html">Home</a> · <a href="#top" class="to-top">Back to top ↑</a></p>
        <p class="footer-credit">Produced by SPECTRA STUDIO</p>
      </div>
    </footer>`;

  document.body.insertAdjacentHTML("afterbegin", headerHTML);
  document.querySelector(".basic-nav")?.remove();
  document.body.insertAdjacentHTML("beforeend", footerHTML);

  /* --------------------------- THEME TOGGLE --------------------------- */
  const themeToggle = document.getElementById("themeToggle");
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
    try { localStorage.setItem("sibo-theme", theme); } catch (e) {}
  }
  let saved = null;
  try { saved = localStorage.getItem("sibo-theme"); } catch (e) {}
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  /* --------------------------- MOBILE NAV --------------------------- */
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.querySelector(".main-nav");
  const mobileNav = window.matchMedia("(max-width: 920px)");
  function setMenu(open) {
    mainNav.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) mainNav.querySelector("a").focus();
  }
  navToggle.addEventListener("click", () => setMenu(!mainNav.classList.contains("open")));
  mobileNav.addEventListener("change", () => setMenu(false));
  function closeMenuOutside(e) {
    if (!mainNav.classList.contains("open") || mainNav.contains(e.target) || navToggle.contains(e.target)) return;
    setMenu(false);
  }
  document.addEventListener("focusin", closeMenuOutside);
  document.addEventListener("pointerdown", closeMenuOutside);
  mainNav.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !mainNav.classList.contains("open")) return;
    setMenu(false);
    if (mobileNav.matches) navToggle.focus();
  });

  /* --------------------------- BACK TO TOP --------------------------- */
  const toTop = document.querySelector(".to-top");
  if (toTop) toTop.addEventListener("click", (e) => {
    e.preventDefault();
    document.querySelector(".site-header .brand").focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  });

  /* --------------------------- REVEAL ON SCROLL --------------------------- */
  /* The fade-up is a progressive enhancement and must never gate content:
     anything already in view is revealed synchronously (so the food list - one
     ~12,500px section - shows on first paint without waiting on the observer),
     and only below-the-fold sections are animated in as they scroll into view.
     An earlier version observed every section with a 0.06 visibility ratio,
     which is unreachable for any element taller than viewport / 0.06 - so the
     food list stayed at opacity:0 until a scroll happened to nudge it. */
  const revealTargets = Array.from(document.querySelectorAll(".section"));
  const revealNow = (el) => el.classList.add("reveal", "in");
  const inViewport = (el) => {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    return r.top < vh && r.bottom > 0;
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { revealNow(en.target); io.unobserve(en.target); } });
    }, { threshold: 0 });
    revealTargets.forEach(el => {
      // Measuring after applying the hidden style starts a fade even above the fold.
      if (inViewport(el)) return revealNow(el);
      el.classList.add("reveal");
      io.observe(el);
    });
  } else {
    revealTargets.forEach(revealNow);
  }
})();

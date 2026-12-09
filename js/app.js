/* =========================================================================
   SIBO Plate - Content rendering (vanilla JS, no build, works from file://)
   Page-aware: every block runs only if its container exists on the current
   page, so the SAME file drives all pages. Header/theme/nav live in layout.js.
   ========================================================================= */
(function () {
  "use strict";

  // Keep the static navigation and recovery notice if the data file failed.
  if (typeof FOODS === "undefined") return;

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const byId = (id) => document.getElementById(id);
  const STATUS_LABEL = { green: "Enjoy", yellow: "Moderate", red: "Avoid" };

  function selectFilterButton(buttons, activeButton) {
    buttons.forEach(button => {
      const selected = button === activeButton;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  const SHOW_ABBREVIATION_TOOLTIPS = document.body.dataset.page !== "home";
  const ABBREVIATIONS = {
    FODMAP: "Fermentable carbohydrates that can draw water into the gut and ferment, often causing gas, bloating or pain in sensitive people.",
    GOS: "Galacto-oligosaccharides - a FODMAP group found in beans, lentils, soybeans and some nuts.",
    HFCS: "High-fructose corn syrup - a sweetener used in some processed foods and drinks. It can be high in excess fructose, a FODMAP for some people.",
    POLYOLS: "Sugar alcohols that can be poorly absorbed and ferment in the gut. Sorbitol and mannitol are common examples.",
    SORBITOL: "A polyol found naturally in some fruit and used as a sweetener. When poorly absorbed, it can draw water into the bowel and cause digestive symptoms.",
    FRUCTANS: "Fermentable chains of fructose found in foods such as wheat, onion and garlic. They are a FODMAP group.",
    MANNITOL: "A polyol found in foods such as button mushrooms and celery, and in some sweeteners. It can be poorly absorbed and trigger digestive symptoms in sensitive people.",
    SIBO: "Small Intestinal Bacterial Overgrowth - too many bacteria in the small intestine, often linked with bloating and changed bowel habits.",
    IBS: "Irritable Bowel Syndrome - a gut-brain condition that can overlap with SIBO symptoms."
  };
  const ABBR_PATTERN = /\b(FODMAPs?|GOS|HFCS|Polyols?|Sorbitol|Fructans?|Mannitol|SIBO|IBS)\b/gi;

  /* Render `html` into #id only if that element exists on this page. */
  function fill(id, html) {
    const el = byId(id);
    if (!el) return;
    el.innerHTML = html;
    if (SHOW_ABBREVIATION_TOOLTIPS) annotateAbbreviations(el);
  }

  function annotateAbbreviations(root) {
    if (!root) return;
    // Keep every occurrence available by touch and mouse, but only tab to the
    // first definition of each term in long lists. Rebuild after filtering.
    const seen = root.matches("#foodGrid, #swapGrid") ? new Set() : null;
    const skipTags = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || skipTags.has(parent.tagName) || parent.closest(".abbr-term, .faq-extra, #sources")) return NodeFilter.FILTER_REJECT;
        ABBR_PATTERN.lastIndex = 0;
        return ABBR_PATTERN.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    textNodes.forEach(node => {
      const frag = document.createDocumentFragment();
      const text = node.nodeValue;
      let lastIndex = 0;
      ABBR_PATTERN.lastIndex = 0;
      text.replace(ABBR_PATTERN, (match, _term, index) => {
        if (index > lastIndex) frag.append(document.createTextNode(text.slice(lastIndex, index)));
        const normalizedTerm = match.toUpperCase();
        const key = normalizedTerm.startsWith("FODMAP") ? "FODMAP"
          : normalizedTerm === "POLYOL" ? "POLYOLS"
          : normalizedTerm === "FRUCTAN" ? "FRUCTANS"
          : normalizedTerm;
        const span = document.createElement("span");
        span.className = "abbr-term";
        span.textContent = match;
        span.dataset.tooltip = ABBREVIATIONS[key];
        if (!node.parentElement.closest("a, button, summary") && !seen?.has(key)) {
          span.tabIndex = 0;
          seen?.add(key);
        }
        frag.append(span);
        lastIndex = index + match.length;
        return match;
      });
      if (lastIndex < text.length) frag.append(document.createTextNode(text.slice(lastIndex)));
      node.replaceWith(frag);
    });
  }

  function initAbbreviationTooltips() {
    const tooltip = document.createElement("div");
    tooltip.id = "abbrTooltip";
    tooltip.className = "abbr-tooltip";
    tooltip.setAttribute("role", "tooltip");
    tooltip.hidden = true;
    document.body.append(tooltip);

    let activeTerm = null;

    function hide() {
      activeTerm?.removeAttribute("aria-describedby");
      activeTerm = null;
      tooltip.classList.remove("is-visible");
      tooltip.hidden = true;
    }

    function placeTooltip() {
      if (!activeTerm) return;
      const rect = activeTerm.getBoundingClientRect();
      const panel = activeTerm.closest("#modalBody");
      const bounds = panel?.getBoundingClientRect();
      const topEdge = bounds?.top ?? $(".site-header")?.getBoundingClientRect().bottom ?? 0;
      if (!activeTerm.isConnected || rect.bottom <= topEdge || rect.top >= (bounds?.bottom ?? innerHeight)
          || rect.right <= 0 || rect.left >= innerWidth) return hide();

      const pad = 12;
      const tipRect = tooltip.getBoundingClientRect();
      const centered = rect.left + (rect.width / 2) - (tipRect.width / 2);
      const below = rect.top < tipRect.height + pad + 10;
      const top = below ? rect.bottom + 10 : rect.top - tipRect.height - 10;
      tooltip.classList.toggle("below", below);
      tooltip.style.left = `${Math.max(pad, Math.min(centered, innerWidth - tipRect.width - pad))}px`;
      tooltip.style.top = `${Math.max(pad, Math.min(top, innerHeight - tipRect.height - pad))}px`;
    }

    function show(term) {
      if (term === activeTerm) return;
      hide();
      // Only descendants of the active dialog can appear in its top layer.
      (term.closest("dialog[open]") || document.body).append(tooltip);
      activeTerm = term;
      tooltip.textContent = term.dataset.tooltip || "";
      term.setAttribute("aria-describedby", tooltip.id);
      tooltip.hidden = false;
      tooltip.classList.add("is-visible");
      placeTooltip();
    }

    // Opening a dialog under a stationary mouse can fire mouseover. Wait for
    // actual pointer movement so keyboard users can still close it with Escape.
    let hoveredTerm = null;
    document.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch" || e.target === hoveredTerm || !e.target.classList.contains("abbr-term")) return;
      hoveredTerm = e.target;
      show(hoveredTerm);
    });
    document.addEventListener("mouseout", (e) => {
      if (e.target === hoveredTerm) hoveredTerm = null;
      if (!activeTerm || (e.target !== activeTerm && e.target !== tooltip)) return;
      if (e.relatedTarget !== tooltip && e.relatedTarget !== activeTerm && document.activeElement !== activeTerm) hide();
    });
    document.addEventListener("focusin", (e) => {
      if (e.target.classList && e.target.classList.contains("abbr-term")) show(e.target);
    });
    document.addEventListener("focusout", (e) => {
      if (e.target === activeTerm) hide();
    });
    document.addEventListener("pointerdown", (e) => {
      if (e.target.classList.contains("abbr-term")) show(e.target);
      else if (e.target !== tooltip) hide();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !activeTerm) return;
      e.preventDefault();
      hide();
    }, true);
    document.addEventListener("close", hide, true);
    document.addEventListener("scroll", placeTooltip, { capture: true, passive: true });
    window.addEventListener("resize", placeTooltip);
  }

  function recipeImage(i) {
    return RECIPE_SLUGS[i] ? `assets/img/recipes/${RECIPE_SLUGS[i]}.webp` : "";
  }

  function recipeThumbnail(r, i) {
    const src = recipeImage(i);
    return `<span class="recipe-thumb${src ? "" : " noimg"}">
      ${src ? `<img src="${src}" alt="" loading="lazy" decoding="async" onerror="this.closest('.recipe-thumb').classList.add('noimg')">` : ""}
      <span class="recipe-emoji" aria-hidden="true">${r.icon}</span>
    </span>`;
  }

  /* --------------------------- HOME --------------------------- */
  (function () {
    const grid = byId("homeRecipes");
    if (!grid) return;

    byId("statFoods").textContent = `Browse all ${FOODS.length} foods`;
    byId("statRecipes").textContent = RECIPES.length;
    byId("statDays").textContent = WEEK_PLAN.length;
    byId("statCuisines").textContent = CUISINES.length;

    const recipeLink = slug => `recipes.html?recipe=${encodeURIComponent(slug)}`;

    grid.innerHTML = HOME_RECIPE_SLUGS.map(slug => {
      const i = RECIPE_SLUGS.indexOf(slug);
      const r = RECIPES[i];
      if (!r) return "";
      const category = RECIPE_CATS.find(c => c.id === r.meal);
      return `
        <a class="home-recipe action-card" href="${recipeLink(slug)}">
          ${recipeThumbnail(r, i)}
          <div class="home-recipe-body">
            <span class="home-label">${category.label}</span>
            <h3>${r.name}</h3>
            <div class="home-recipe-meta">
              <span>${r.time} · ${r.serves}</span>
              <span class="card-arrow" aria-hidden="true">→</span>
            </div>
          </div>
        </a>`;
    }).join("");
    grid.hidden = !grid.childElementCount;
  })();

  /* --------------------------- AT A GLANCE --------------------------- */
  fill("glanceEat", CHEAT_SHEET.eat.map(r =>
    `<li><span class="g-group">${r.group}</span><span class="g-items">${r.items}</span></li>`).join(""));
  if (byId("glanceModerate")) {
    const foods = CHEAT_SHEET.moderate
      .map(name => FOODS.find(food => food.name === name && food.status === "yellow"))
      .filter(Boolean);
    fill("glanceModerate", foods.map(food =>
      `<li><span class="g-group">${food.name}</span><span class="g-items">${food.note}</span></li>`).join(""));
  }
  fill("glanceAvoid", CHEAT_SHEET.avoid.map(r =>
    `<li><span class="g-group">${r.group}</span><span class="g-items">${r.items}</span></li>`).join(""));
  fill("principles", PRINCIPLES.map(p => `
    <article class="principle info-card">
      <div class="principle-icon" aria-hidden="true">${p.icon}</div>
      <h3>${p.title}</h3>
      <p>${p.body}</p>
    </article>`).join(""));

  /* --------------------------- FOOD EXPLORER --------------------------- */
  (function () {
    const foodGrid = byId("foodGrid");
    if (!foodGrid) return;

    const foodSearch = byId("foodSearch");
    const statusFilters = $(".status-filters");
    const statusButtons = $$(".chip-status", statusFilters);
    const catFilters = byId("catFilters");
    const resultCount = byId("resultCount");
    const noResults = byId("noResults");
    const foods = FOODS.map(food => ({
      food,
      searchNames: [food.name, ...(food.aliases || [])].map(normalizeFoodSearch)
    }));

    catFilters.innerHTML = [`<button class="cat-chip is-active" type="button" data-cat="all" aria-pressed="true">All categories</button>`]
      .concat(FOOD_CATEGORIES.map(c =>
        `<button class="cat-chip" type="button" data-cat="${c.id}" aria-pressed="false"><span class="cat-ico"><img src="assets/img/categories/${c.id}.webp" alt="" loading="lazy" onerror="this.closest('.cat-ico').classList.add('noimg')"><span class="cat-emoji" aria-hidden="true">${c.icon}</span></span> ${c.label}</button>`
      )).join("");

    const catButtons = $$(".cat-chip", catFilters);
    let state;

    function restoreFilters() {
      const params = new URLSearchParams(window.location.search);
      // Some browsers only allow file pages to save state without changing the URL.
      const saved = window.location.protocol === "file:" && history.state?.foodFilters;
      const { query, status, cat } = saved || {
        query: params.get("q") || "", status: params.get("status"), cat: params.get("cat")
      };
      const statusButton = statusButtons.find(b => b.dataset.status === status) || statusButtons[0];
      const catButton = catButtons.find(b => b.dataset.cat === cat) || catButtons[0];
      if (foodSearch.value !== query) foodSearch.value = query;
      const next = { query: foodSearch.value, status: statusButton.dataset.status, cat: catButton.dataset.cat };
      if (state && state.query === next.query && state.status === next.status && state.cat === next.cat) return;
      state = next;
      selectFilterButton(statusButtons, statusButton);
      selectFilterButton(catButtons, catButton);
      renderFoods();
    }

    function updateFilters(changes) {
      Object.assign(state, changes);
      try {
        if (window.location.protocol === "file:") {
          history.replaceState({ ...history.state, foodFilters: state }, "");
        } else {
          const url = new URL(window.location.href);
          const params = url.searchParams;
          if (state.query) params.set("q", state.query);
          else params.delete("q");
          for (const key of ["status", "cat"]) {
            if (state[key] === "all") params.delete(key);
            else params.set(key, state[key]);
          }
          history.replaceState(history.state, "", url);
        }
      } catch (e) { /* Filtering still works when browser history is unavailable. */ }
      renderFoods();
    }

    function foodCard(f) {
      const instead = f.instead
        ? `<div class="food-instead rating-surface s-green">→ try instead: <b>${f.instead}</b></div>` : "";
      return `
        <article class="food-card info-card rating-surface s-${f.status}">
          <div class="food-card-top">
            <h2 class="food-name">${f.name}</h2>
            <span class="food-badge">${STATUS_LABEL[f.status]}</span>
          </div>
          <p class="food-note">${f.note}</p>
          ${instead}
        </article>`;
    }

    function normalizeFoodSearch(value) {
      return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    }

    function renderFoods() {
      const query = normalizeFoodSearch(state.query);
      const list = foods
        .filter(({food, searchNames}) =>
          (state.status === "all" || food.status === state.status) &&
          (state.cat === "all" || food.cat === state.cat) &&
          searchNames.some(name => name.startsWith(query) || name.includes(" " + query)))
        .map(({food}) => food);
      foodGrid.innerHTML = list.map(foodCard).join("");
      annotateAbbreviations(foodGrid);
      noResults.hidden = list.length !== 0;
      const counts = Object.fromEntries(Object.keys(STATUS_LABEL).map(key => [key, 0]));
      list.forEach(food => { counts[food.status] += 1; });
      const breakdown = Object.keys(STATUS_LABEL)
        .filter(key => counts[key])
        .map(key => `${counts[key]} ${STATUS_LABEL[key].toLowerCase()}`);
      const total = `${list.length} ${list.length === 1 ? "food" : "foods"}`;
      resultCount.textContent = list.length ? [total, ...breakdown].join(" · ") : "No matching foods";
    }

    statusFilters.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-status");
      if (!btn) return;
      selectFilterButton(statusButtons, btn);
      updateFilters({ status: btn.dataset.status });
    });
    catFilters.addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-chip");
      if (!btn) return;
      selectFilterButton(catButtons, btn);
      updateFilters({ cat: btn.dataset.cat });
    });
    foodSearch.addEventListener("input", () => updateFilters({ query: foodSearch.value }));
    foodSearch.form.addEventListener("submit", (event) => {
      event.preventDefault();
      const results = byId("foodResults");
      results.focus({ preventScroll: true });
      results.scrollIntoView({ block: "start" });
    });
    window.addEventListener("pageshow", restoreFilters);
    window.addEventListener("popstate", restoreFilters);
    restoreFilters();
  })();

  /* --------------------------- SWAPS --------------------------- */
  fill("swapGrid", SWAPS.map(s => `
    <article class="swap-card info-card">
      <header class="swap-head">
        <span class="swap-emoji" aria-hidden="true">${s.icon}</span>
        <h2>${s.avoid}</h2>
      </header>
      <div class="swap-body">
        <div class="swap-skip rating-surface s-red">
          <span class="swap-tag skip"><span class="swap-mark" aria-hidden="true">✕</span> Skip</span>
          <p class="swap-why">${s.avoidWhy}</p>
        </div>
        <div class="swap-connector" aria-hidden="true"><span>↓</span></div>
        <div class="swap-pick rating-surface s-green">
          <span class="swap-tag pick"><span class="swap-mark" aria-hidden="true">✓</span> Enjoy instead</span>
          <p class="swap-eat">${s.eat}</p>
          <p class="swap-how">${s.eatHow}</p>
        </div>
      </div>
    </article>`).join(""));

  /* --------------------------- WEEK PLAN --------------------------- */
  fill("weekPlan", (typeof WEEK_PLAN !== "undefined" ? WEEK_PLAN : []).map(d => `
    <article class="day-card info-card">
      <h2 class="day-name">${d.day}</h2>
      <ul class="day-meals">
        ${d.meals.map(m => `
          <li class="day-meal">
            <span class="meal-emoji" aria-hidden="true">${m.icon}</span>
            <div class="day-meal-text">
              <span class="meal-slot-label">${m.slot}</span>
              <span class="meal-title">${m.title}</span>
              <span class="meal-detail">${m.detail}</span>
            </div>
          </li>`).join("")}
      </ul>
    </article>`).join(""));

  /* --------------------------- RECIPES + FILTER + MODAL --------------------------- */
  (function () {
    const recipeGrid = byId("recipeGrid");
    if (!recipeGrid) return;

    const filtersEl = byId("recipeFilters");
    const countEl   = byId("recipeCount");
    const hasCats   = typeof RECIPE_CATS !== "undefined";
    let activeCat = "all";

    function recipeCard(r, i) {
      return `
      <h2 class="recipe-heading" aria-labelledby="recipeName-${i}">
        <button class="recipe-card action-card" type="button" data-recipe="${i}" aria-haspopup="dialog">
          ${recipeThumbnail(r, i)}
          <span class="recipe-card-body">
            <span class="recipe-name" id="recipeName-${i}">${r.name}</span>
            <span class="recipe-tagline">${r.tagline}</span>
            <span class="recipe-meta"><span>⏱️ ${r.time}</span><span>🍽️ ${r.serves}</span></span>
            <span class="recipe-open">Open recipe <span class="card-arrow" aria-hidden="true">→</span></span>
          </span>
        </button>
      </h2>`;
    }

    function renderRecipes() {
      // Keep each recipe's ORIGINAL index so the modal lookup stays correct when filtered.
      const items = RECIPES
        .map((r, i) => ({ r, i }))
        .filter(o => activeCat === "all" || o.r.meal === activeCat);
      recipeGrid.innerHTML = items.map(o => recipeCard(o.r, o.i)).join("");
      annotateAbbreviations(recipeGrid);
      if (countEl) {
        if (activeCat === "all") {
          countEl.textContent = `${RECIPES.length} recipes`;
        } else {
          const cat = hasCats ? RECIPE_CATS.find(c => c.id === activeCat) : null;
          countEl.textContent = `${items.length} ${cat ? cat.label : "recipes"}`;
        }
      }
    }

    if (filtersEl && hasCats) {
      filtersEl.innerHTML = [`<button class="cat-chip is-active" type="button" data-cat="all" aria-pressed="true">All recipes</button>`]
        .concat(RECIPE_CATS.map(c =>
          `<button class="cat-chip" type="button" data-cat="${c.id}" aria-pressed="false"><span class="cat-ico"><img src="assets/img/recipe-cats/${c.id}.webp" alt="" loading="lazy" onerror="this.closest('.cat-ico').classList.add('noimg')"><span class="cat-emoji" aria-hidden="true">${c.icon}</span></span> ${c.label}</button>`
        )).join("");
      filtersEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".cat-chip");
        if (!btn) return;
        selectFilterButton($$(".cat-chip", filtersEl), btn);
        activeCat = btn.dataset.cat;
        renderRecipes();
      });
    }

    renderRecipes();

    const modal = byId("recipeModal");
    const modalBody = byId("modalBody");
    const modalClose = $(".modal-close", modal);
    const pageUrl = new URL(window.location.href);
    let recipeTrigger = null;

    function openRecipe(i, trigger = null) {
      const r = RECIPES[i];
      if (!r) return;
      const src = recipeImage(i);
      const figure = src
        ? `<div class="modal-figure"><img src="${src}" alt="${r.name}" loading="lazy" onerror="this.closest('.modal-figure').classList.add('noimg')"><span class="modal-emoji" aria-hidden="true">${r.icon}</span></div>`
        : `<div class="modal-figure noimg"><span class="modal-emoji" aria-hidden="true">${r.icon}</span></div>`;
      modalBody.innerHTML = `
        ${figure}
        <h2 id="modalTitle">${r.name}</h2>
        <p class="modal-tagline">${r.tagline}</p>
        <div class="modal-meta"><span class="pill">⏱️ ${r.time}</span><span class="pill">🍽️ ${r.serves}</span></div>
        <div class="modal-why"><strong>Why it works:</strong> ${r.why}</div>
        <p class="modal-section-title">Ingredients</p>
        <ul class="modal-ingredients">${r.ingredients.map(x => `<li>${x}</li>`).join("")}</ul>
        <p class="modal-section-title">Method</p>
        <ol class="modal-steps">${r.steps.map(x => `<li>${x}</li>`).join("")}</ol>
        ${r.safety ? `<div class="modal-safety">⚠️ ${r.safety}</div>` : ""}`;
      annotateAbbreviations(modalBody);
      recipeTrigger = trigger;
      modal.showModal();
      document.body.style.overflow = "hidden";
      modalBody.scrollTop = 0;
    }

    recipeGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-recipe]");
      if (card) openRecipe(Number(card.dataset.recipe), card);
    });

    modalClose.addEventListener("click", () => modal.close());
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
    modal.addEventListener("close", () => {
      document.body.style.overflow = "";
      if (recipeTrigger) {
        recipeTrigger.focus({ preventScroll: true });
      } else {
        // History cannot always rewrite a file: URL.
        pageUrl.searchParams.delete("recipe");
        try { window.history.replaceState(window.history.state, "", pageUrl); } catch (e) {}
        $(".cat-chip.is-active", filtersEl)?.focus({ preventScroll: true });
      }
    });

    if (pageUrl.searchParams.has("recipe")) {
      const linkedRecipe = RECIPE_SLUGS.indexOf(pageUrl.searchParams.get("recipe"));
      if (linkedRecipe !== -1) {
        openRecipe(linkedRecipe);
      } else {
        const notice = byId("recipeNotice");
        notice.hidden = false;
        notice.focus({ preventScroll: true });
      }
    }
  })();

  /* --------------------------- CUISINES --------------------------- */
  fill("cuisineGrid", CUISINES.map((c, i) => {
    const slug = (typeof CUISINE_SLUGS !== "undefined") ? CUISINE_SLUGS[i] : "";
    const ico = slug
      ? `<span class="cuisine-ico"><img src="assets/img/cuisines/${slug}.webp" alt="" loading="lazy" onerror="this.closest('.cuisine-ico').classList.add('noimg')"><span class="cuisine-emoji" aria-hidden="true">${c.icon}</span></span>`
      : `<span class="cuisine-ico noimg"><span class="cuisine-emoji" aria-hidden="true">${c.icon}</span></span>`;
    return `
    <article class="cuisine-card info-card">
      <div class="cuisine-head">
        ${ico}
        <h2>${c.name}</h2>
        <span class="verdict ${c.verdict}">${c.verdictLabel}</span>
      </div>
      <div class="cuisine-options rating-surface s-green">
        <p class="cuisine-list-label">Order this</p>
        <ul class="cuisine-list order">${c.order.map(x => `<li>${x}</li>`).join("")}</ul>
      </div>
      <div class="cuisine-options rating-surface s-red">
        <p class="cuisine-list-label">Skip / ask to change</p>
        <ul class="cuisine-list skip">${c.skip.map(x => `<li>${x}</li>`).join("")}</ul>
      </div>
    </article>`;
  }).join(""));

  /* --------------------------- PHASES --------------------------- */
  fill("phaseTrack", PHASES.map(p => `
    <article class="phase-card info-card p-${p.color}">
      <div class="phase-num">${p.num}</div>
      <h2>${p.name}</h2>
      <span class="phase-duration">${p.duration}</span>
      <p>${p.blurb}</p>
    </article>`).join(""));

  /* --------------------------- TIPS --------------------------- */
  fill("tipGrid", TIPS.map(t => `
    <article class="tip-card info-card">
      <span class="tip-emoji" aria-hidden="true">${t.icon}</span>
      <div><h3>${t.title}</h3><p>${t.body}</p></div>
    </article>`).join(""));

  /* --------------------------- SOURCES --------------------------- */
  fill("sourceList", SOURCES.map(s =>
    `<li><a class="action-card" href="${s.url}" rel="external noreferrer"><span>${s.name}</span><span class="card-arrow external-icon" aria-hidden="true">↗</span></a></li>`).join(""));

  if (SHOW_ABBREVIATION_TOOLTIPS) {
    annotateAbbreviations($("main"));
    initAbbreviationTooltips();
  }
  document.body.classList.add("app-ready");
})();

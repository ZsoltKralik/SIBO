# 🍃 SIBO Plate

A free, **multi-page static** guide that explains **SIBO** (small intestinal bacterial
overgrowth) and how the **low-FODMAP diet** is used for digestive symptoms.

The site includes a searchable Food List, portion notes, suggested swaps, recipes, a
seven-day sample meal plan and a guide to eating out.

> ⚠️ **Educational guidance, not medical advice.** See the [disclaimer](#️-important-disclaimer).

---

## Contents
- [How to open it](#️-how-to-open-it)
- [What's inside](#-whats-inside)
- [Recent changes](#recent-changes)
- [Project structure](#-project-structure)
- [How it works (architecture)](#️-how-it-works-architecture)
- [Editing the content](#️-editing-the-content)
- [Adding a new page / tab](#-adding-a-new-page--tab)
- [Publishing on Cloudflare](#-publishing)
- [Methodology & sources](#-methodology--sources)
- [Roadmap / parked ideas](#️-roadmap--parked-ideas)
- [Disclaimer](#️-important-disclaimer)

---

## ▶️ How to open it

It's a plain **multi-page static** website with **no dependencies and no build step**.
Open `index.html` (the Home page) and use the top tabs to move between pages.

**Option 1 - Just double-click (simplest):** open `index.html` in any modern browser
(Chrome, Edge, Firefox). Every page works straight from `file://`.

**Option 2 - Run a tiny local server (recommended):**
```sh
python -m http.server 8000 --bind 127.0.0.1
```

Run the command from the repository and open [localhost:8000](http://localhost:8000/).

---

## 🧭 What's inside

Each tab is its own page.

| Tab / page | What it gives you |
|---|---|
| **Home** (`index.html`) | SIBO and low-FODMAP explainers, food lookup, a three-rating quick reference and links to recipes and meal planning |
| **Food List** (`foods.html`) | Searchable food entries with Enjoy, Moderate and Avoid ratings, portion notes and suggested alternatives |
| **Swaps** (`swaps.html`) | Ingredient and preparation alternatives for familiar foods and meals |
| **A Week's Food** (`meals.html`) | A full 7-day Low-FODMAP meal plan (breakfast / lunch / dinner / snack each day) shown as a **horizontal scroll strip** you swipe or scroll left-to-right through the week (always starting on Monday), mostly drawn from the recipes |
| **Recipes** (`recipes.html`) | 90 recipes across 8 categories (basics, breakfast, mains, soups, salads, snacks, sweets, drinks), filterable by type |
| **Eating Out** (`eating-out.html`) | What to order / skip across 21 cuisines (Japanese, Vietnamese, café, seafood, Brazilian, French, Korean, pub, bakery and more) |
| **The Journey** (`journey.html`) | The three low-FODMAP phases, FAQ, tips and a shortcut to the full Sources section |

Features: a fresh-green, modern-wellbeing design with a self-hosted font, light/dark
mode, live search & filtering, a recipe modal, responsive layout, printable, a concise glossary for common FODMAP terms on applicable content pages, and
**fully offline** (no CDNs, no trackers).

---

## Recent changes

- Faint diagonal lines fade towards the centre of the page in light and dark mode. The pattern uses CSS gradients and is disabled in print and forced colours.
- Home opens with short SIBO and low-FODMAP explainers, then the lookup. Enjoy, Moderate and Avoid use subtle green, orange and red backgrounds.
- The November 15 food audit reviewed 42 unrated entries and updated foods covered by Monash's published retesting. The revised Food List has 356 entries, each with an Enjoy, Moderate or Avoid rating and a public Monash University or NHS reference.
- Food and recipe category filters announce the selected state and use higher contrast colours.
- Food, swap, meal-plan and recipe quantities use metric measurements (grams or millilitres) and Celsius temperatures where a quantity or temperature is stated.
- Common terms such as FODMAP, GOS, HFCS, polyols, sorbitol, fructans and mannitol offer concise hover and keyboard-focus explanations on applicable content pages.
- Glossary popups are intentionally disabled on Home and inside The Journey FAQ and sources sections, where they interrupt reading.
- The Journey includes a five-question FAQ.

## 📁 Project structure

```
SIBO/
├── index.html         # Home (hero, at-a-glance, quick links)
├── foods.html         # Food List (searchable explorer)
├── swaps.html         # Eat this, not that
├── meals.html         # A week's food (7-day meal plan)
├── recipes.html       # Recipes (+ modal)
├── eating-out.html    # Eating out by cuisine
├── journey.html       # The 3 phases, FAQ, tips, sources
├── css/
│   ├── styles.css     # Shared layout, theme and subtle page background
│   └── home.css       # Home layout and hero styling
├── js/
│   ├── data.js        # ALL content lives here (foods, swaps, recipes, ...) - edit this
│   ├── layout.js      # Shared header/footer, active tab, theme, mobile nav, back-to-top
│   └── app.js         # Page-aware content rendering (search, filters, recipe modal)
├── fonts/             # Self-hosted Nunito Sans (offline, no CDN)
├── assets/
│   └── img/           # Pre-generated recipe photos + category icons (referenced by the site)
├── tools/             # Local-only image generator - NOT shipped with the site
│   ├── generate_images.py   # Leonardo / OpenAI GPT Image → assets/img/
│   ├── image_manifest.json  # what to generate (slugs + prompts)
│   └── README.md            # how to run it
├── .env.example       # Copy to .env (git-ignored) for the image-generator API key
├── .assetsignore     # Public asset allowlist for Cloudflare
├── wrangler.jsonc    # Cloudflare Worker configuration
└── README.md
```

---

## 🛠️ How it works (architecture)

A deliberately simple, **build-free** static site. Three scripts load on every page,
in order: `data.js` → `layout.js` → `app.js`.

- **`data.js`** defines plain global arrays/objects (the entire content of the site).
  No fetching - it's just `<script>` globals, so everything works from `file://`.
- **`layout.js`** injects the shared **header + footer** into every page (so the nav
  lives in exactly one place), marks the **active tab** from `<body data-page="...">`,
  and wires the **theme toggle**, **mobile nav**, **back-to-top**, and reveal-on-scroll.
- **`app.js`** renders the page content. It is **page-aware**: each block runs only if
  its target element exists on the current page (via a small `fill(id, html)` guard and
  `if (!el) return` checks). The *same* `app.js` therefore drives all 7 pages and only
  renders what's present - no per-page scripts. It also enhances common abbreviations with
  hover/focus explanations, except on Home and in the Journey FAQ and sources sections.
- **Imagery** (recipe photos, food-category / recipe-category / cuisine icons, the logo, and
  the Home SIBO illustration) is **pre-generated locally** with **GPT Image 2** (via the Leonardo API - see `tools/`) and
  committed as plain WebP files under `assets/img/`. The site just references them and **falls
  back to an emoji** if an image is missing - so it stays fully offline and the published site
  never calls an API or holds a key.
- Shared CSS/JS includes may use a small relative cache-busting query string
  (`css/styles.css?v=...`, `js/app.js?v=...`). Keep it relative; bump it when the
  local browser keeps serving an old shared asset.

Each page's HTML is just `<head>` (page-specific `<title>`/description) + `<body
data-page="...">` containing that page's section(s) + the three script tags. All asset
paths are **relative** (`css/...`, `js/...`, `fonts/...`, `foods.html`), so the site works
unchanged from `file://`, a project subpath (e.g. `.../SIBO/`), or a domain root.

---

## ✏️ Editing the content

Edit the food, recipe and other shared data in [`js/data.js`](js/data.js) and refresh the page.
The homepage explainers and Journey FAQ are in `index.html` and `journey.html`.
The main data shapes are:

```js
// Food list. status is "green" (enjoy), "yellow" (moderate) or "red" (avoid).
// `source` points to FOOD_SOURCES. `aliases` and `instead` are optional.
FOODS = [
  { name: "Steak (plain grilled)", cat: "popular", status: "green",
    note: "Plain steak is low FODMAP. Ask for sauces and marinades on the side.", source: "foodList" },
  { name: "Canned chickpeas", cat: "protein", status: "yellow",
    note: "Monash lists 42 g drained as a low-FODMAP serving.", source: "legumes" },
];

FOOD_CATEGORIES = [ { id: "popular", label: "Popular & Fast Food", icon: "🍟" }, ... ];
//                    └ a food's `cat` must match one of these `id`s

CHEAT_SHEET = { eat: [ { group, items } ], moderate: [ { group, items, foods: [foodName] } ], avoid: [ { group, items } ] };
PRINCIPLES  = [ { icon, title, body } ];                                    // Home golden rules
SWAPS       = [ { icon, avoid, avoidWhy, eat, eatHow } ];                    // Swaps page
WEEK_PLAN   = [ { day, meals: [ { slot, icon, title, detail } ] } ];         // A Week's Food (7 days)
RECIPE_CATS = [ { id, label, icon } ];                                       // Recipe filter chips
RECIPES     = [ { meal, icon, name, tagline, time, serves, why,
                  ingredients: [], steps: [], safety } ];                    // Recipes (+ filter + modal)
                // meal: a RECIPE_CATS id  (powers the on-page filter)
RECIPE_SLUGS  = [ "marinara", ... ];                   // image filename per recipe (same order as RECIPES)
CUISINES    = [ { icon, name, verdict, verdictLabel, order: [], skip: [] } ];// Eating Out
                // verdict: "best" | "ok" | "tricky"  (colours the badge)
CUISINE_SLUGS = [ "japanese", ... ];                   // image filename per cuisine (same order as CUISINES)
PHASES      = [ { num, name, duration, color, blurb } ];                     // Journey
                // color: "red" | "yellow" | "green"  (colours the top bar)
TIPS        = [ { icon, title, body } ];                                     // Journey
SOURCES     = [ { name, url } ];                                             // Journey
```

To **add a food**, give it a category ID and a public reference in `FOOD_SOURCES`.
State the tested preparation and use grams or millilitres for serving examples.
The homepage count and filters update automatically.
Search matches from the start of a word in the food name or an alternate name.

### Measurement and glossary conventions

- Use metric quantities in user-facing content: grams (`g`) or millilitres (`ml`) for portions and Celsius (`C`) for temperatures. Do not add cup, tablespoon, teaspoon, or Fahrenheit measurements.
- Glossary definitions are maintained in `ABBREVIATIONS` in [`js/app.js`](js/app.js). The shared annotation pass is deliberately disabled on the Home page and skips `.faq-extra` and `#sources` on The Journey page. Keep those exclusions when editing the glossary so readable FAQ and citation layouts remain undisturbed.

---

## ➕ Adding a new page / tab

1. **Create `mytab.html`** - copy any sub-page (e.g. `swaps.html`), set
   `<body data-page="mytab">`, update `<title>`/description, and put a `<section>` with a
   unique container id (e.g. `<div id="myGrid"></div>`) inside `<main>`.
2. **Add the nav entry** in [`js/layout.js`](js/layout.js) → the `NAV` array:
   `{ href: "mytab.html", label: "My&nbsp;Tab", page: "mytab" }`.
3. **Render its content** in [`js/app.js`](js/app.js): add the data to `data.js`, then
   `fill("myGrid", ...)` (it no-ops on every other page automatically).
4. (Optional) add a quick-link card on the Home page (`index.html`).

The header/footer, active-tab highlight, theme and back-to-top all come for free.

---

## 🌍 Publishing

The production site is [sibo.zsolt-kralik.workers.dev](https://sibo.zsolt-kralik.workers.dev/).
The `sibo` Cloudflare Worker deploys from `main` on GitHub using [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/).
The site has no build step. [`wrangler.jsonc`](wrangler.jsonc) points at the repository root, and
[`.assetsignore`](.assetsignore) allows the seven HTML pages, CSS, JS, fonts and public WebP assets.
Add a rule there when introducing a new public file type or top-level page.

Before pushing, verify the seven pages locally in both themes and at desktop and mobile widths.
Check the keyboard controls, food lookup, recipe dialog and direct file mode. Verify that project
files and local drafts return 404 in the Worker preview. After pushing, check `Workers Builds: sibo`
on the GitHub commit and open the live site to confirm it serves the new version.

The November 2026 release was checked at 320, 390, 768 and 1440 pixels. The review covered
keyboard navigation, filters, the recipe dialog, offline use, print and forced colours.
Automated axe checks reported no WCAG A or AA violations on the seven pages in either theme.

---

## 📚 Methodology & sources

The Food List uses public references from Monash University and NHS dietetics teams.
Ratings describe the first phase of the diet. Enjoy covers lower-FODMAP choices at the stated
serving. Moderate signals a smaller portion. Avoid covers higher-FODMAP choices in the form
listed. Published amounts are examples. For prepared foods, use a specific formulation or
recipe with a published reference. Omit entries when the source does not support a rating.
The [Monash FODMAP Food Guide](https://www.monashfodmap.com/ibs-central/i-have-ibs/get-the-app/)
provides broader coverage and current tested servings.

The Journey's Sources section lists the food references alongside the American Gastroenterological
Association and American College of Gastroenterology guidance. Each food record stores its
reference in [`js/data.js`](js/data.js).

---

## 🗺️ Roadmap / parked ideas

Not built yet - candidates for future work (owner will prioritise):

- Favourites + printable shopping list (saved in `localStorage`)
- Reintroduction tracker (Phase 2) and/or a simple food-symptom journal
- Meal "FODMAP-stack" builder (warn when small portions stack into a high-FODMAP meal)
- Instant food checker on the Home page / in the header
- Per-food **FODMAP-type tags** (fructan / lactose / polyol / GOS / fructose) + filtering
- Installable **PWA** (offline app for use while shopping)
- Full **accessibility (WCAG AA)** + SEO/Open-Graph pass
- **About / methodology** page (who made it, how rated, last-updated) for public credibility
- Deep-linkable food URLs; multi-language

---

## ⚕️ Important disclaimer

This site offers educational guidance. A clinician evaluates and treats SIBO. A low-FODMAP
diet is best studied for IBS symptoms and begins with a temporary restriction phase, followed
by reintroduction and personalisation. Discuss whether it fits your care with a doctor or
registered dietitian.

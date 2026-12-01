/* All Projects page: filters, load more, GSAP reveals.
   Reuses the global gsap, ScrollTrigger and window.lenis. Creates none of them. */
(function () {
    "use strict";

    var grid = document.querySelector("[data-pp-grid]");
    if (!grid) return;

    var hasGsap = !!(window.gsap && window.ScrollTrigger);
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var animate = hasGsap && !reduce;
    if (hasGsap) gsap.registerPlugin(ScrollTrigger);

    /* ---------- Data (swap for your database output) ---------- */
    var PROJECTS = [
        { name: "Marina House", city: "Chennai", cat: "Residential", tags: ["Architecture", "Residential"], img: "work-1.png" },
        { name: "The Atrium", city: "Bengaluru", cat: "Commercial", tags: ["Architecture", "Commercial"], img: "work-2.png" },
        { name: "Teak Court", city: "Kochi", cat: "Residential", tags: ["Architecture", "Residential"], img: "work-3.png" },
        { name: "Saltwater Villa", city: "Pondicherry", cat: "Commercial", tags: ["Architecture", "Commercial"], img: "work-4.png" },
        { name: "Loft Nine", city: "Mumbai", cat: "Interior Design", tags: ["Interior Design", "Residential"], img: "work-5.png" },
        { name: "Aranya Residence", city: "Coimbatore", cat: "Residential", tags: ["Architecture", "Residential"], img: "work-6.png" },
        { name: "Linen Rooms", city: "Hyderabad", cat: "Interior Design", tags: ["Interior Design", "Residential"], img: "work-5.png" },
        { name: "Verdant Offices", city: "Pune", cat: "Commercial", tags: ["Architecture", "Commercial"], img: "work-2.png" },
        { name: "Courtyard Home", city: "Mysuru", cat: "Residential", tags: ["Architecture", "Residential"], img: "work-6.png" },
        { name: "Atelier Cafe", city: "Goa", cat: "Interior Design", tags: ["Interior Design", "Commercial"], img: "work-4.png" },
        { name: "Stonebridge House", city: "Trivandrum", cat: "Residential", tags: ["Architecture", "Residential"], img: "work-1.png" },
        { name: "Ember Lounge", city: "Chennai", cat: "Interior Design", tags: ["Interior Design", "Commercial"], img: "work-3.png" }
    ];
    var IMG_PATH = "assets/img/";
    var PAGE = 6;
    var PROJECT_URL = "/project"; // replace with your route, e.g. "/projects/" + slug

    /* Editorial rhythm, repeated every six cards (mirrors the homepage grid) */
    var LAYOUT = [
        { col: "col-lg-7", ratio: "wide" },
        { col: "col-lg-5 projects-page-item--drop", ratio: "tall" },
        { col: "col-lg-4", ratio: "tall" },
        { col: "col-lg-8 projects-page-item--drop", ratio: "landscape" },
        { col: "col-lg-5", ratio: "square" },
        { col: "col-lg-7 projects-page-item--drop", ratio: "wide" }
    ];

    var ARROW = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h12M10 4l5 5-5 5"/></svg>';

    var filtersEl = document.querySelector("[data-pp-filters]");
    var statusEl = document.querySelector("[data-pp-status]");
    var moreWrap = document.querySelector("[data-pp-more]");
    var moreCount = document.querySelector("[data-pp-more-count]");
    var moreBtn = document.querySelector("[data-pp-more-btn]");

    var state = { filter: "All", shown: PAGE };
    var ctx = null;

    function esc(s) {
        return String(s).replace(/[&<>"]/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
    }
    function matches(p) {
        return state.filter === "All" || p.tags.indexOf(state.filter) > -1;
    }

    function cardHTML(p, i) {
        var l = LAYOUT[i % LAYOUT.length];
        var n = esc(p.name), c = esc(p.city);
        return (
            '<article class="projects-page-item col-12 col-md-6 ' + l.col + '" data-pp-item>' +
            '<a class="projects-page-card" href="' + PROJECT_URL + '" aria-label="View project: ' + n + ", " + c + '">' +
            '<div class="projects-page-media projects-page-media--' + l.ratio + '" data-pp-media>' +
            '<div class="projects-page-parallax" data-pp-parallax><div class="projects-page-zoom">' +
            '<img class="projects-page-image" src="' + IMG_PATH + p.img + '" alt="' + n + ", a " + esc(p.cat.toLowerCase()) + " project in " + c + '" loading="lazy" decoding="async" sizes="(min-width: 992px) 55vw, (min-width: 768px) 50vw, 100vw">' +
            "</div></div>" +
            '<div class="projects-page-overlay" aria-hidden="true"><span class="projects-page-badge">' + ARROW + "</span></div>" +
            "</div>" +
            '<div class="projects-page-info" data-pp-info><div>' +
            '<h3 class="projects-page-name"><span>' + n + "</span></h3>" +
            '<p class="projects-page-meta"><span>' + c + "</span><span>" + esc(p.cat) + "</span></p></div>" +
            '<span class="projects-page-link" aria-hidden="true"><span>View Project</span>' +
            '<span class="projects-page-arrow">' + ARROW + ARROW + "</span></span>" +
            "</div></a></article>"
        );
    }

    function revealCards(cards) {
        if (!animate) return;
        cards.forEach(function (card) {
            var st = { trigger: card, start: "top 88%", once: true };
            gsap.from(card.querySelector("[data-pp-media]"), {
                clipPath: "inset(100% 0 0 0)", duration: 1.2, ease: "expo.out", scrollTrigger: st
            });
            gsap.from(card.querySelector("[data-pp-info]"), {
                opacity: 0, y: 24, duration: 0.9, delay: 0.15, ease: "power3.out", scrollTrigger: st
            });
            gsap.fromTo(card.querySelector("[data-pp-parallax]"), { yPercent: -5 }, {
                yPercent: 5, ease: "none",
                scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true }
            });
        });
    }

    function render(append, prevCount) {
        var list = PROJECTS.filter(matches);
        var visible = list.slice(0, state.shown);
        var start = append ? prevCount : 0;

        if (!append) {
            if (ctx) ctx.revert();
            ctx = hasGsap ? gsap.context(function () {}) : null;
            grid.innerHTML = "";
        }
        grid.insertAdjacentHTML("beforeend", visible.slice(start).map(function (p, k) { return cardHTML(p, start + k); }).join(""));

        var fresh = Array.prototype.slice.call(grid.querySelectorAll("[data-pp-item]"), start);
        if (ctx) ctx.add(function () { revealCards(fresh); });
        if (hasGsap) ScrollTrigger.refresh();

        statusEl.textContent = "Showing " + visible.length + " of " + list.length + " projects";
        var left = list.length - visible.length;
        moreWrap.hidden = left <= 0;
        moreCount.textContent = left > 0 ? left + " more to explore" : "";
        return fresh;
    }

    /* ---------- Filters ---------- */
    var buttons = Array.prototype.slice.call(filtersEl.querySelectorAll("[data-filter]"));
    buttons.forEach(function (b) {
        var f = b.getAttribute("data-filter");
        var n = f === "All" ? PROJECTS.length : PROJECTS.filter(function (p) { return p.tags.indexOf(f) > -1; }).length;
        b.querySelector("[data-count]").textContent = n;
        b.addEventListener("click", function () {
            if (state.filter === f) return;
            state.filter = f;
            state.shown = PAGE;
            buttons.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
            render(false);
        });
    });

    moreBtn.addEventListener("click", function () {
        var prev = Math.min(state.shown, PROJECTS.filter(matches).length);
        state.shown += PAGE;
        var fresh = render(true, prev);
        var first = fresh[0] && fresh[0].querySelector("a");
        if (first) first.focus({ preventScroll: true });
    });

    render(false);

    /* ---------- Hero + CTA reveals ---------- */
    if (animate) {
        var hero = document.querySelector("[data-pp-hero]");
        var tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.from(hero.querySelector(".projects-page-hero__media"), { scale: 1.08, duration: 2 }, 0)
          .from(hero.querySelectorAll("[data-pp-line]"), { yPercent: 110, duration: 1.3 }, 0.2)
          .from(hero.querySelectorAll("[data-pp-fade]"), { opacity: 0, y: 18, duration: 1, stagger: 0.1 }, 0.35);

        gsap.to("[data-pp-hero-parallax]", {
            yPercent: 12, ease: "none",
            scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
        });
        gsap.utils.toArray("[data-pp-reveal]").forEach(function (el) {
            gsap.from(el, {
                opacity: 0, y: 30, duration: 1, ease: "power3.out",
                scrollTrigger: { trigger: el, start: "top 85%", once: true }
            });
        });
    }

    /* Scroll cue uses the existing Lenis instance when present */
    var cue = document.querySelector("[data-pp-cue]");
    if (cue) {
        cue.addEventListener("click", function (e) {
            var target = document.querySelector(cue.getAttribute("href"));
            if (window.lenis && target) {
                e.preventDefault();
                window.lenis.scrollTo(target, { offset: -40 });
            }
        });
    }

    if (hasGsap) window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
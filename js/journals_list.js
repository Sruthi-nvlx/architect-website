/* ==========================================================================
   Journal & Insights Listing Page
   Category filters + Load More (vanilla JS), GSAP/ScrollTrigger reveals.
   Reuses the global GSAP, ScrollTrigger and Lenis; never creates a second Lenis.
   Load after: gsap, ScrollTrigger, and the script that creates window.lenis.
   ========================================================================== */
(function () {
    "use strict";

    var page = document.querySelector("[data-journal-listing]");
    if (!page) return;

    var PAGE_SIZE = 6; /* articles shown at first, and added per "Load more" */

    var all = function (sel, ctx) {
        return Array.prototype.slice.call((ctx || page).querySelectorAll(sel));
    };
    var one = function (sel, ctx) {
        return (ctx || page).querySelector(sel);
    };

    var hasGsap = !!(window.gsap && window.ScrollTrigger);
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var animate = hasGsap && !reduce;
    var getLenis = function () {
        return window.lenis || window.studioLenis || null;
    };

    /* ---------------------------------------------------------------
       Lenis: reuse the existing instance, wire it to ScrollTrigger once
       --------------------------------------------------------------- */
    if (hasGsap) {
        gsap.registerPlugin(ScrollTrigger);
        var lenis0 = getLenis();
        if (lenis0 && !lenis0.__stWired) {
            lenis0.on("scroll", ScrollTrigger.update);
            lenis0.__stWired = true;
        }
    } else {
        /* No GSAP: never leave content hidden */
        all("[data-jl-line],[data-jl-reveal],[data-jl-item],[data-jl-hero-fade]").forEach(function (el) {
            el.style.opacity = 1;
        });
        all("[data-jl-media],[data-jl-hero-frame]").forEach(function (el) {
            el.style.clipPath = "none";
        });
    }

    /* ---------------------------------------------------------------
       Filters + Load more
       --------------------------------------------------------------- */
    var items = all("[data-jl-item]");
    var filterBtns = all("[data-jl-filter]");
    var statusEl = one("[data-jl-status]");
    var foot = one("[data-jl-foot]");
    var footCount = one("[data-jl-foot-count]");
    var progress = one("[data-jl-progress]");
    var moreBtn = one("[data-jl-more]");

    var state = { category: "all", shown: PAGE_SIZE };
    var visibleNow = [];

    function categoryLabel(value) {
        var btn = filterBtns.filter(function (b) {
            return b.getAttribute("data-jl-filter") === value;
        })[0];
        return btn ? btn.firstChild.textContent.trim() : "";
    }

    function matches() {
        return items.filter(function (el) {
            return state.category === "all" || el.getAttribute("data-category") === state.category;
        });
    }

    /* Per-card reveal: fade up, image clip wipe, zoom-down. Columns stagger. */
    function reveal(card, delay) {
        if (!animate) return;
        if (card._jlTl) {
            if (card._jlTl.scrollTrigger) card._jlTl.scrollTrigger.kill();
            card._jlTl.kill();
        }
        var media = one("[data-jl-media]", card);
        var scale = one(".journal-listing-scale", card);

        var tl = gsap.timeline({
            delay: delay || 0,
            scrollTrigger: { trigger: card, start: "top 92%", once: true },
        });
        tl.fromTo(card, { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", clearProps: "transform" }, 0)
            .fromTo(media, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, ease: "expo.inOut" }, 0)
            /* clearProps hands the transform back to the CSS hover zoom */
            .fromTo(scale, { scale: 1.2 }, { scale: 1, duration: 1.6, ease: "power3.out", clearProps: "transform" }, 0);
        card._jlTl = tl;
    }

    function render(opts) {
        opts = opts || {};
        var list = matches();
        var shown = list.slice(0, state.shown);
        var previous = visibleNow;
        var fresh = shown.filter(function (el) {
            return previous.indexOf(el) === -1;
        });

        items.forEach(function (el) {
            el.hidden = shown.indexOf(el) === -1;
            el.removeAttribute("data-slot");
        });
        shown.forEach(function (el, i) {
            el.setAttribute("data-slot", i % 3);
        });
        visibleNow = shown;

        /* Counts, status text, progress, button */
        var total = list.length;
        var label = state.category === "all" ? "" : " in " + categoryLabel(state.category);
        statusEl.textContent = total
            ? "Showing " + shown.length + " of " + total + " article" + (total === 1 ? "" : "s") + label
            : "No articles in this category yet.";

        footCount.textContent = "Showing " + shown.length + " of " + total;
        progress.parentNode.style.setProperty("--journal-listing-progress", total ? shown.length / total : 0);
        progress.parentNode.style.setProperty("--journal-listing-progress", total ? shown.length / total : 0);
        foot.hidden = total <= PAGE_SIZE;
        moreBtn.hidden = shown.length >= total;

        /* Animate only the cards that just appeared */
        fresh.forEach(function (card, i) {
            reveal(card, (i % 3) * 0.1);
        });
        if (!animate) {
            fresh.forEach(function (card) {
                card.style.opacity = 1;
                var m = one("[data-jl-media]", card);
                if (m) m.style.clipPath = "none";
            });
        }
        if (hasGsap) ScrollTrigger.refresh();

        /* Keyboard users land on the first new article after "Load more" */
        if (opts.focusFresh && fresh[0]) {
            var link = one("a", fresh[0]);
            if (link) link.focus({ preventScroll: true });
        }
    }

    function setCategory(value, updateUrl) {
        state.category = value;
        state.shown = PAGE_SIZE;
        filterBtns.forEach(function (b) {
            b.setAttribute("aria-pressed", b.getAttribute("data-jl-filter") === value ? "true" : "false");
        });
        /* Cards from the previous view are all treated as new again */
        visibleNow = [];
        render();

        if (updateUrl && window.history && history.replaceState) {
            var url = new URL(window.location.href);
            if (value === "all") url.searchParams.delete("category");
            else url.searchParams.set("category", value);
            history.replaceState(null, "", url);
        }
    }

    /* Counts on the buttons */
    filterBtns.forEach(function (btn) {
        var value = btn.getAttribute("data-jl-filter");
        var n = items.filter(function (el) {
            return value === "all" || el.getAttribute("data-category") === value;
        }).length;
        var count = one("[data-jl-count]", btn);
        if (count) count.textContent = n;

        btn.addEventListener("click", function () {
            if (btn.getAttribute("aria-pressed") === "true") return;
            setCategory(value, true);
        });
    });

    moreBtn.addEventListener("click", function () {
        state.shown += PAGE_SIZE;
        render({ focusFresh: true });
    });

    /* Deep link: ?category=materials */
    var wanted = new URLSearchParams(window.location.search).get("category");
    var valid = filterBtns.some(function (b) {
        return b.getAttribute("data-jl-filter") === wanted;
    });
    if (valid) {
        setCategory(wanted, false);
    } else {
        /* Initial view: cards were pre-hidden in the HTML, so treat the first page as new */
        render();
    }

    /* ---------------------------------------------------------------
       Page animations (motion allowed only)
       --------------------------------------------------------------- */
    if (!hasGsap) return;

    var mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", function () {
        /* ---------- Hero ---------- */
        var hero = one("[data-jl-hero]");
        var frame = one("[data-jl-hero-frame]");
        var heroImg = one("[data-jl-hero-img]");
        var heroContent = one("[data-jl-hero-content]");
        var heroLines = all("[data-jl-line]", hero);
        var heroFades = all("[data-jl-hero-fade]", hero);

        gsap.set(heroLines, { opacity: 1, yPercent: 110 });
        gsap.set(heroFades, { opacity: 0, y: 18 });

        var intro = gsap.timeline({ paused: true })
            .fromTo(frame, { clipPath: "inset(36% 0% 36% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut" }, 0)
            .fromTo(heroImg, { scale: 1.25 }, { scale: 1, duration: 2.2, ease: "power3.out" }, 0)
            .to(heroLines, { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: 0.12 }, 0.7)
            .to(heroFades, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.1 }, 1.0);

        /* Wait for fonts so the title never reflows mid-animation */
        (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
            intro.play();
        });

        gsap.to(heroImg, {
            yPercent: 12,
            ease: "none",
            scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
        });
        gsap.to(heroContent, {
            yPercent: -10,
            opacity: 0,
            ease: "none",
            scrollTrigger: { trigger: hero, start: "top top", end: "70% top", scrub: true },
        });

        /* ---------- Headings: masked line rise ---------- */
        all("[data-jl-lines]").forEach(function (heading) {
            if (hero.contains(heading)) return;
            var lines = all("[data-jl-line]", heading);
            gsap.set(lines, { opacity: 1, yPercent: 110 });
            gsap.to(lines, {
                yPercent: 0,
                duration: 1.2,
                ease: "expo.out",
                stagger: 0.12,
                scrollTrigger: { trigger: heading, start: "top 88%", once: true },
            });
        });

        /* ---------- Fade-up reveals ---------- */
        all("[data-jl-reveal]").forEach(function (el, i) {
            gsap.fromTo(
                el,
                { opacity: 0, y: 28 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 1,
                    ease: "power3.out",
                    clearProps: "transform",
                    scrollTrigger: { trigger: el, start: "top 90%", once: true },
                }
            );
        });

        /* ---------- Featured image: clip wipe + parallax ---------- */
        all("[data-jl-media]").forEach(function (media) {
            if (media.closest("[data-jl-item]")) return; /* grid cards reveal themselves */
            var scale = one(".journal-listing-scale", media);
            var tl = gsap.timeline({ scrollTrigger: { trigger: media, start: "top 88%", once: true } });
            tl.fromTo(media, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "expo.inOut" }, 0);
            if (scale) tl.fromTo(scale, { scale: 1.2 }, { scale: 1, duration: 1.8, ease: "power3.out", clearProps: "transform" }, 0);
        });
        all("[data-jl-parallax]").forEach(function (layer) {
            gsap.fromTo(
                layer,
                { yPercent: -5 },
                {
                    yPercent: 5,
                    ease: "none",
                    scrollTrigger: { trigger: layer.parentElement, start: "top bottom", end: "bottom top", scrub: true },
                }
            );
        });
    });

    /* Lazy images shift layout as they load; refresh once everything has settled. */
    window.addEventListener("load", function () {
        ScrollTrigger.refresh();
    });
})();
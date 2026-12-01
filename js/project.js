/* ==========================================================================
   Project Detail Page
   Reuses the global GSAP, ScrollTrigger and Lenis. Vanilla JS only.
   Load after: gsap, ScrollTrigger, and the script that creates window.lenis.
   ========================================================================== */
(function () {
    "use strict";

    var page = document.querySelector("[data-project-detail]");
    if (!page) return;

    var all = function (sel, ctx) {
        return Array.prototype.slice.call((ctx || page).querySelectorAll(sel));
    };
    var one = function (sel, ctx) {
        return (ctx || page).querySelector(sel);
    };

    var hasGsap = !!(window.gsap && window.ScrollTrigger);
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
        all("[data-pd-line],[data-pd-reveal],[data-pd-item],[data-pd-hero-fade]").forEach(function (el) {
            el.style.opacity = 1;
        });
        all("[data-pd-media],[data-pd-hero-frame]").forEach(function (el) {
            el.style.clipPath = "none";
        });
    }

    /* ---------------------------------------------------------------
       Tabs (plans & drawings): arrow keys, Home and End supported
       --------------------------------------------------------------- */
    var tabs = all("[data-pd-tab]");
    var panels = all("[data-pd-panel]");

    function selectTab(index, focus) {
        tabs.forEach(function (tab, i) {
            var on = i === index;
            tab.setAttribute("aria-selected", on ? "true" : "false");
            tab.tabIndex = on ? 0 : -1;
            tab.classList.toggle("is-active", on);
            panels[i].hidden = !on;
        });
        if (focus) tabs[index].focus();

        if (hasGsap && !reduce) {
            gsap.fromTo(
                all("figure", panels[index]),
                { opacity: 0, y: 24 },
                { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.1, clearProps: "transform,opacity" }
            );
        }
        if (hasGsap) ScrollTrigger.refresh();
    }

    tabs.forEach(function (tab, i) {
        tab.addEventListener("click", function () {
            selectTab(i, false);
        });
        tab.addEventListener("keydown", function (e) {
            var next = null;
            if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
            else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
            else if (e.key === "Home") next = 0;
            else if (e.key === "End") next = tabs.length - 1;
            if (next !== null) {
                e.preventDefault();
                selectTab(next, true);
            }
        });
    });

    /* ---------------------------------------------------------------
       Image viewer (native <dialog>: focus trap, Esc to close)
       --------------------------------------------------------------- */
    var dialog = one("[data-pd-lightbox]");
    var lbImage = one("[data-pd-lb-image]", dialog);
    var lbCaption = one("[data-pd-lb-caption]", dialog);
    var lbCount = one("[data-pd-lb-count]", dialog);
    var lbPrev = one("[data-pd-lb-prev]", dialog);
    var lbNext = one("[data-pd-lb-next]", dialog);
    var current = { list: [], index: 0 };

    function show() {
        var btn = current.list[current.index];
        var img = btn.querySelector("img");
        var figcap = btn.closest("figure") && btn.closest("figure").querySelector("figcaption");
        lbImage.src = btn.getAttribute("data-full") || img.currentSrc || img.src;
        lbImage.alt = img.alt;
        lbCaption.textContent = figcap ? figcap.textContent.trim() : "";
        var n = current.list.length;
        lbCount.textContent = n > 1 ? current.index + 1 + " / " + n : "";
        lbPrev.hidden = lbNext.hidden = n < 2;
    }

    function step(dir) {
        var n = current.list.length;
        current.index = (current.index + dir + n) % n;
        show();
    }

    function lockScroll(on) {
        var lenis = getLenis();
        if (lenis) {
            if (on) lenis.stop();
            else lenis.start();
        } else {
            document.documentElement.style.overflow = on ? "hidden" : "";
        }
    }

    if (dialog) {
        all("[data-pd-open]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                var group = btn.getAttribute("data-pd-open");
                current.list = all('[data-pd-open="' + group + '"]');
                current.index = current.list.indexOf(btn);

                if (typeof dialog.showModal !== "function") {
                    /* Very old browsers: open the full image instead */
                    window.open(btn.getAttribute("data-full") || btn.querySelector("img").src, "_blank", "noopener");
                    return;
                }
                show();
                lockScroll(true);
                dialog.showModal();
            });
        });

        dialog.addEventListener("close", function () {
            lockScroll(false);
            lbImage.removeAttribute("src");
        });
        one("[data-pd-lb-close]", dialog).addEventListener("click", function () {
            dialog.close();
        });
        lbPrev.addEventListener("click", function () {
            step(-1);
        });
        lbNext.addEventListener("click", function () {
            step(1);
        });
        /* Click on the dark area (not the image or buttons) closes */
        dialog.addEventListener("click", function (e) {
            if (e.target === dialog) dialog.close();
        });
        dialog.addEventListener("keydown", function (e) {
            if (current.list.length < 2) return;
            if (e.key === "ArrowLeft") step(-1);
            else if (e.key === "ArrowRight") step(1);
        });
    }

    /* ---------------------------------------------------------------
       Animations (motion allowed only)
       --------------------------------------------------------------- */
    if (!hasGsap) return;

    var mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", function () {
        /* ---------- Hero: cinematic open, then parallax on scroll ---------- */
        var hero = one("[data-pd-hero]");
        var frame = one("[data-pd-hero-frame]");
        var heroImg = one("[data-pd-hero-img]");
        var heroContent = one("[data-pd-hero-content]");
        var heroLines = all("[data-pd-line]", hero);
        var heroFades = all("[data-pd-hero-fade]", hero);

        gsap.set(heroLines, { opacity: 1, xPercent: -35 });
        gsap.set(heroFades, { opacity: 0, x: 24 });

        var intro = gsap.timeline({ paused: true })
            .fromTo(frame, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut" }, 0)
            .fromTo(heroImg, { scale: 1.08 }, { scale: 1, duration: 2.2, ease: "power3.out" }, 0)
            .to(heroLines, { xPercent: 0, duration: 1.1, ease: "power3.out", stagger: 0.15 }, 0.35)
            .to(heroFades, { opacity: 1, x: 0, duration: 0.85, ease: "power3.out", stagger: 0.08 }, 0.8);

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
        all("[data-pd-lines]").forEach(function (heading) {
            if (hero.contains(heading)) return;
            var lines = all("[data-pd-line]", heading);
            gsap.set(lines, { opacity: 1, yPercent: 110 });
            gsap.to(lines, {
                yPercent: 0,
                duration: 1.2,
                ease: "expo.out",
                stagger: 0.12,
                scrollTrigger: { trigger: heading, start: "top 88%", once: true },
            });
        });

        /* ---------- Simple fade-up reveals ---------- */
        all("[data-pd-reveal]").forEach(function (el) {
            gsap.fromTo(
                el,
                { opacity: 0, y: 28 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 1,
                    ease: "power3.out",
                    delay: parseFloat(el.getAttribute("data-pd-delay")) || 0,
                    clearProps: "transform",
                    scrollTrigger: { trigger: el, start: "top 90%", once: true },
                }
            );
        });

        /* ---------- Staggered groups ---------- */
        all("[data-pd-group]").forEach(function (group) {
            gsap.fromTo(
                all("[data-pd-item]", group),
                { opacity: 0, y: 30 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.9,
                    ease: "power3.out",
                    stagger: 0.1,
                    clearProps: "transform",
                    scrollTrigger: { trigger: group, start: "top 85%", once: true },
                }
            );
        });

        /* ---------- Cinematic image reveals ---------- */
        var clipFrom = {
            up: "inset(100% 0% 0% 0%)",
            left: "inset(0% 100% 0% 0%)",
            right: "inset(0% 0% 0% 100%)",
        };
        all("[data-pd-media]").forEach(function (media) {
            var dir = media.getAttribute("data-pd-media") || "up";
            var scale = one(".project-detail-scale", media);
            var tl = gsap.timeline({ scrollTrigger: { trigger: media, start: "top 88%", once: true } });

            tl.fromTo(media, { clipPath: clipFrom[dir] || clipFrom.up }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "expo.inOut" }, 0);
            if (scale) {
                /* clearProps hands the transform back to the CSS hover zoom */
                tl.fromTo(scale, { scale: 1.2 }, { scale: 1, duration: 1.8, ease: "power3.out", clearProps: "transform" }, 0);
            }
        });

        /* ---------- Subtle parallax inside image frames ---------- */
        all("[data-pd-parallax]").forEach(function (layer) {
            var speed = parseFloat(layer.getAttribute("data-pd-speed")) || 5;
            gsap.fromTo(
                layer,
                { yPercent: -speed },
                {
                    yPercent: speed,
                    ease: "none",
                    scrollTrigger: { trigger: layer.parentElement, start: "top bottom", end: "bottom top", scrub: true },
                }
            );
        });

        /* ---------- Previous / next: image drifts in as it enters ---------- */
        all("[data-pd-pager-media]").forEach(function (m) {
            gsap.fromTo(
                m,
                { scale: 1.15 },
                {
                    scale: 1,
                    duration: 1.8,
                    ease: "power3.out",
                    clearProps: "transform",
                    scrollTrigger: { trigger: m, start: "top 90%", once: true },
                }
            );
        });
    });

    /* Reduced motion: nothing is hidden (the CSS only hides content when motion is allowed). */

    /* Lazy images shift layout as they load; refresh once everything has settled. */
    window.addEventListener("load", function () {
        ScrollTrigger.refresh();
    });
})();
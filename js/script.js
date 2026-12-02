/* Halden Studio: Hero
   Lenis smooth scroll + GSAP intro, parallax and menu motion.
   Falls back to plain CSS/native scroll if a library fails to load
   or the visitor prefers reduced motion. */
(() => {
    "use strict";

    const root = document.documentElement;
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

    /* ---------- Mobile menu navigation ---------- */
    const mobileMenu = $("#siteMenu");
    if (mobileMenu) {
        $$("a[href]", mobileMenu).forEach((link) => {
            link.addEventListener("click", (event) => {
                const href = link.getAttribute("href");
                if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href === "#") return;

                event.preventDefault();
                const offcanvas = window.bootstrap?.Offcanvas.getOrCreateInstance(mobileMenu);
                if (offcanvas) offcanvas.hide();
                setTimeout(() => {
                    window.location.assign(link.href);
                }, 180);
            });
        });
    }

    const hero = $("[data-hero]");
    const nav = $("[data-nav]");
    if (!hero) return;
    const anchorOffset = () => {
        const navHeight =
            parseFloat(getComputedStyle(root).getPropertyValue("--nav-h")) || 0;
        return -(navHeight + 16);
    };

    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasGsap = window.gsap && window.ScrollTrigger;

    // Without GSAP the CSS pre-animation states must not hide anything.
    if (!hasGsap) root.classList.remove("js");

    const sectionLinks = $$(".studio-nav__link, .studio-menu__link")
        .map((link) => {
            const destination = new URL(link.href, window.location.href);
            if (
                destination.origin !== window.location.origin ||
                destination.pathname !== window.location.pathname ||
                !destination.hash
            ) {
                return null;
            }
            const section = document.getElementById(destination.hash.slice(1));
            return section ? { link, section } : null;
        })
        .filter(Boolean);
    const navSections = [...new Set(sectionLinks.map(({ section }) => section))];

    const updateActiveNav = () => {
        let activeSection = navSections[0];
        let activeTop = -Infinity;
        const activationLine = window.innerHeight * 0.35;

        navSections.forEach((section) => {
            const top = section.getBoundingClientRect().top;
            if (top <= activationLine && top >= activeTop) {
                activeSection = section;
                activeTop = top;
            }
        });

        sectionLinks.forEach(({ link, section }) => {
            const isActive = section === activeSection;
            link.classList.toggle("is-active", isActive);
            if (isActive) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
        });
    };

    /* ---------- Navbar state (solid on scroll, hides on scroll down) ---------- */
    let lastY = 0;
    const updateNav = (y) => {
        if (!nav) return;
        nav.classList.toggle("is-solid", y > 40);
        updateActiveNav();
        const dy = y - lastY;
        if (Math.abs(dy) > 4) {
            nav.classList.toggle("is-hidden", dy > 0 && y > 320);
            lastY = y;
        }
    };

    if (reduceMotion || !hasGsap) {
        addEventListener("scroll", () => updateNav(scrollY), { passive: true });
        updateNav(scrollY);
        return;
    }

    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    /* ---------- Lenis (touch devices keep native momentum scrolling) ---------- */
    let lenis = null;
    if (window.Lenis) {
        lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
        window.studioLenis = lenis; // shared with later sections (studio-intro.js)
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
        lenis.on("scroll", (e) => updateNav(e.scroll));
    } else {
        addEventListener("scroll", () => updateNav(scrollY), { passive: true });
    }
    updateNav(scrollY);

    const initialHashTarget = window.location.hash
        ? document.getElementById(window.location.hash.slice(1))
        : null;
    if (initialHashTarget) {
        requestAnimationFrame(() => {
            if (lenis) {
                lenis.scrollTo(initialHashTarget, {
                    immediate: true,
                    offset: initialHashTarget.id === "home" ? 0 : anchorOffset(),
                });
            } else {
                initialHashTarget.scrollIntoView();
            }
        });
    }

    /* ---------- Mobile menu: pause Lenis, stagger the links in ---------- */
    const menu = $("#siteMenu");
    if (menu) {
        menu.addEventListener("show.bs.offcanvas", () => {
            if (lenis) lenis.stop();
            gsap.fromTo(
                $$(".studio-menu__item", menu),
                { y: 28, autoAlpha: 0 },
                {
                    y: 0,
                    autoAlpha: 1,
                    duration: 0.8,
                    ease: "expo.out",
                    stagger: 0.06,
                    delay: 0.15,
                },
            );
        });
        menu.addEventListener("hidden.bs.offcanvas", () => {
            if (lenis) lenis.start();
        });
    }

    /* ---------- Optional background video (desktop, no Save-Data) ---------- */
    const video = $("video[data-video-src]", hero);
    const saveData = navigator.connection && navigator.connection.saveData;
    if (video && !saveData && matchMedia("(min-width: 768px)").matches) {
        video.muted = true;
        video.src = video.dataset.videoSrc;
        video.play().catch(() => {});
    }

    /* ---------- Intro: widescreen reveal, headline masks, inset image ---------- */
    const frame = $("[data-hero-frame]", hero);
    const bg = $("[data-hero-bg]", hero);
    const content = $("[data-hero-content]", hero);
    const lines = $$("[data-line]", hero);
    const intro = $$("[data-intro]", hero);
    const inset = $("[data-hero-inset]", hero);
    const insetMedia = $("[data-inset-media]", hero);
    const insetImg = $("[data-inset-img]", hero);
    const insetCaption = $("[data-inset-caption]", hero);

    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.fromTo(
        frame,
        { clipPath: "inset(36% 0% 36% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1.7, ease: "expo.inOut" },
        0,
    )
        .fromTo(bg, { scale: 1.28 }, { scale: 1, duration: 2.4 }, 0)
        .fromTo(
            lines,
            { yPercent: 110, opacity: 1 },
            { yPercent: 0, duration: 1.25, stagger: 0.14 },
            0.85,
        )
        .fromTo(
            intro,
            { opacity: 0, y: 24 },
            { opacity: 1, y: 0, duration: 1, stagger: 0.1 },
            1.3,
        )
        .add(() => root.classList.add("is-ready"), 1.1);

    if (inset) {
        tl.fromTo(
            insetMedia,
            { clipPath: "inset(100% 0% 0% 0%)" },
            {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 1.5,
                ease: "expo.inOut",
            },
            1.1,
        )
            .fromTo(insetImg, { scale: 1.35 }, { scale: 1.08, duration: 1.9 }, 1.1)
            .fromTo(
                insetCaption,
                { opacity: 0, y: 12 },
                { opacity: 1, y: 0, duration: 0.9 },
                1.9,
            );
    }

    /* ---------- Parallax + pointer motion (responsive via matchMedia) ---------- */
    const mm = gsap.matchMedia();
    mm.add(
        {
            desktop: "(min-width: 992px)",
            finePointer: "(hover: hover) and (pointer: fine)",
        },
        (ctx) => {
            const { desktop, finePointer } = ctx.conditions;
            const scrub = {
                trigger: hero,
                start: "top top",
                end: "bottom top",
                scrub: true,
            };

            gsap.to(bg, {
                yPercent: desktop ? 7 : 4,
                ease: "none",
                scrollTrigger: scrub,
            });
            gsap.to(content, {
                yPercent: desktop ? -8 : -4,
                opacity: 0,
                ease: "none",
                scrollTrigger: {
                    trigger: hero,
                    start: "top top",
                    end: "bottom 35%",
                    scrub: true,
                },
            });
            if (inset && desktop) {
                gsap.fromTo(
                    inset,
                    { yPercent: 0 },
                    { yPercent: -18, ease: "none", scrollTrigger: scrub },
                );
            }

            if (desktop && finePointer) {
                const bx = gsap.quickTo(bg, "x", {
                    duration: 1.2,
                    ease: "power3",
                });
                const by = gsap.quickTo(bg, "y", {
                    duration: 1.2,
                    ease: "power3",
                });
                const ix =
                    inset &&
                    gsap.quickTo(inset, "x", { duration: 1.2, ease: "power3" });
                const iy =
                    inset &&
                    gsap.quickTo(inset, "y", { duration: 1.2, ease: "power3" });

                const onMove = (e) => {
                    const nx = e.clientX / innerWidth - 0.5;
                    const ny = e.clientY / innerHeight - 0.5;
                    bx(nx * -24);
                    by(ny * -16);
                    if (inset) {
                        ix(nx * 28);
                        iy(ny * 20);
                    }
                };
                hero.addEventListener("pointermove", onMove);
                return () => hero.removeEventListener("pointermove", onMove);
            }
        },
    );

    /* ---------- Scroll indicator: smooth jump to the next section ---------- */
    const cue = $("[data-scroll-cue]", hero);
    if (cue) {
        cue.addEventListener("click", (e) => {
            const target =
                $(cue.getAttribute("href")) || hero.nextElementSibling;
            if (!target) return;
            e.preventDefault();
            if (lenis) lenis.scrollTo(target, { duration: 1.4, offset: anchorOffset() });
            else target.scrollIntoView({ behavior: "smooth" });
        });
    }
})();

/* Section 02: Studio Introduction
   Text reveals, image mask reveal and subtle parallax with GSAP + ScrollTrigger.
   Reuses the Lenis instance created by hero.js (window.studioLenis); it does not create its own.
   With reduced motion, or if GSAP is missing, CSS shows everything immediately. */
(() => {
    "use strict";

    const root = document.documentElement;
    const section = document.querySelector("[data-studio-intro]");
    if (!section) return;

    if (!window.gsap || !window.ScrollTrigger) {
        root.classList.remove("js");
        return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    const $ = (sel) => section.querySelector(sel);
    const $$ = (sel) => [...section.querySelectorAll(sel)];
    const lenis = window.studioLenis || null;

    const title = $("[data-si-title]");
    const lines = $$("[data-si-line]");
    const fades = $$("[data-si-fade]");
    const media = $("[data-si-media]");
    const panel = $("[data-si-panel]");
    const mask = $("[data-si-mask]");
    const parallax = $("[data-si-parallax]");
    const image = $("[data-si-image]");
    const caption = $("[data-si-caption]");

    /* Heading: each line rises out of its mask */
    gsap.fromTo(
        lines,
        { yPercent: 110, opacity: 1 },
        {
            yPercent: 0,
            duration: 1.25,
            ease: "expo.out",
            stagger: 0.12,
            scrollTrigger: { trigger: title, start: "top 85%", once: true },
        },
    );

    /* Label, paragraphs and principles: batched so neighbours stagger together */
    ScrollTrigger.batch(fades, {
        start: "top 90%",
        once: true,
        onEnter: (batch) => {
            batch.forEach((el) => el.classList.add("is-in")); // draws the champagne rule on principles
            gsap.fromTo(
                batch,
                { opacity: 0, y: 28 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 1,
                    ease: "expo.out",
                    stagger: 0.12,
                    overwrite: true,
                },
            );
        },
    });

    /* Image: masked reveal, settling zoom, then caption */
    gsap.timeline({
        scrollTrigger: { trigger: media, start: "top 78%", once: true },
    })
        .fromTo(
            mask,
            { clipPath: "inset(100% 0% 0% 0%)" },
            {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 1.6,
                ease: "expo.inOut",
            },
            0,
        )
        .fromTo(
            image,
            { scale: 1.3 },
            { scale: 1, duration: 2, ease: "expo.out" },
            0,
        )
        .fromTo(
            panel,
            { clipPath: "inset(0% 0% 100% 0%)" },
            {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 1.4,
                ease: "expo.inOut",
            },
            0.35,
        )
        .fromTo(
            caption,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.9, ease: "expo.out" },
            1.2,
        );

    /* Parallax: gentler on small screens, panel drifts against the image on desktop */
    const mm = gsap.matchMedia();
    mm.add({ desktop: "(min-width: 992px)" }, (ctx) => {
        const { desktop } = ctx.conditions;
        const amount = desktop ? 6 : 3;
        const scrub = {
            trigger: media,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
        };

        gsap.fromTo(
            parallax,
            { yPercent: -amount },
            { yPercent: amount, ease: "none", scrollTrigger: scrub },
        );
        if (desktop) {
            gsap.fromTo(
                panel,
                { y: 28 },
                { y: -28, ease: "none", scrollTrigger: scrub },
            );
        }
    });

    /* Recalculate once images and fonts settle so trigger points stay accurate */
    addEventListener("load", () => {
        ScrollTrigger.refresh();
        if (lenis) lenis.resize();
    });
})();

/* Section 03: Featured Projects
   Staggered card reveals, image parallax and a cursor-follow "View" label with GSAP + ScrollTrigger.
   Reuses the Lenis instance created by hero.js (window.studioLenis); it does not create its own.
   With reduced motion, or if GSAP is missing, CSS shows everything immediately.
   No extra animation library is needed: hover zoom, the arrow swap and the underline are CSS. */
(() => {
    "use strict";

    const root = document.documentElement;
    const section = document.querySelector("[data-featured-projects]");
    if (!section) return;

    if (!window.gsap || !window.ScrollTrigger) {
        root.classList.remove("js");
        return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    const q = (sel, ctx = section) => ctx.querySelector(sel);
    const qa = (sel, ctx = section) => [...ctx.querySelectorAll(sel)];
    const lenis = window.studioLenis || null;

    /* ---------- Header ---------- */
    gsap.fromTo(
        qa("[data-fp-line]"),
        { yPercent: 110, opacity: 1 },
        {
            yPercent: 0,
            duration: 1.25,
            ease: "expo.out",
            stagger: 0.12,
            scrollTrigger: {
                trigger: q("[data-fp-title]"),
                start: "top 85%",
                once: true,
            },
        },
    );

    ScrollTrigger.batch(qa("[data-fp-fade]"), {
        start: "top 90%",
        once: true,
        onEnter: (batch) =>
            gsap.fromTo(
                batch,
                { opacity: 0, y: 28 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 1,
                    ease: "expo.out",
                    stagger: 0.12,
                    overwrite: true,
                },
            ),
    });

    /* ---------- Cards: mask reveal, settling zoom, then the text. Cards entering together stagger. ---------- */
    const items = qa("[data-fp-item]");

    const revealCard = (item) =>
        gsap
            .timeline({ defaults: { ease: "expo.out" } })
            .fromTo(
                q("[data-fp-media]", item),
                { clipPath: "inset(100% 0% 0% 0%)" },
                {
                    clipPath: "inset(0% 0% 0% 0%)",
                    duration: 1.5,
                    ease: "expo.inOut",
                },
                0,
            )
            .fromTo(
                q("[data-fp-image]", item),
                { scale: 1.3 },
                { scale: 1, duration: 2 },
                0,
            )
            .fromTo(
                q("[data-fp-info]", item),
                { opacity: 0, y: 18 },
                { opacity: 1, y: 0, duration: 0.9 },
                0.9,
            );

    ScrollTrigger.batch(items, {
        start: "top 88%",
        once: true,
        onEnter: (batch) => {
            const master = gsap.timeline();
            batch.forEach((item, i) => master.add(revealCard(item), i * 0.18));
        },
    });

    /* ---------- Parallax: images drift inside their frames; offset cards drift at their own pace ---------- */
    const mm = gsap.matchMedia();
    mm.add({ desktop: "(min-width: 992px)" }, (ctx) => {
        const { desktop } = ctx.conditions;
        const amount = desktop ? 6 : 3;

        items.forEach((item) => {
            const media = q("[data-fp-media]", item);
            gsap.fromTo(
                q("[data-fp-parallax]", item),
                { yPercent: -amount },
                {
                    yPercent: amount,
                    ease: "none",
                    scrollTrigger: {
                        trigger: media,
                        start: "top bottom",
                        end: "bottom top",
                        scrub: true,
                    },
                },
            );

            const speed = parseFloat(item.dataset.fpSpeed || 0);
            if (desktop && speed) {
                gsap.fromTo(
                    item,
                    { y: speed },
                    {
                        y: -speed,
                        ease: "none",
                        scrollTrigger: {
                            trigger: item,
                            start: "top bottom",
                            end: "bottom top",
                            scrub: true,
                        },
                    },
                );
            }
        });
    });

    /* ---------- Cursor-follow "View" label (mouse only) ---------- */
    const cursor = q("[data-fp-cursor]");
    if (cursor && matchMedia("(hover: hover) and (pointer: fine)").matches) {
        cursor.style.display = "flex";
        gsap.set(cursor, { scale: 0, autoAlpha: 0 });

        const cx = gsap.quickTo(cursor, "x", { duration: 0.5, ease: "power3" });
        const cy = gsap.quickTo(cursor, "y", { duration: 0.5, ease: "power3" });
        section.addEventListener(
            "pointermove",
            (e) => {
                cx(e.clientX);
                cy(e.clientY);
            },
            { passive: true },
        );

        qa("[data-fp-media]").forEach((media) => {
            media.addEventListener("pointerenter", () =>
                gsap.to(cursor, {
                    scale: 1,
                    autoAlpha: 1,
                    duration: 0.45,
                    ease: "expo.out",
                    overwrite: "auto",
                }),
            );
            media.addEventListener("pointerleave", () =>
                gsap.to(cursor, {
                    scale: 0,
                    autoAlpha: 0,
                    duration: 0.35,
                    ease: "expo.out",
                    overwrite: "auto",
                }),
            );
        });
    }

    /* ---------- Recalculate once images and fonts settle ---------- */
    addEventListener("load", () => {
        ScrollTrigger.refresh();
        if (lenis) lenis.resize();
    });
})();

/* Section 05: Our Services
   Staggered card entrances and subtle image parallax with GSAP + ScrollTrigger.
   Reuses the Lenis instance created by hero.js (window.studioLenis); it does not create its own.
   Hover zoom, image crossfade and the arrow swap are pure CSS, so no extra library is loaded.
   With reduced motion, or if GSAP is missing, CSS shows everything immediately. */
(() => {
    "use strict";

    const root = document.documentElement;
    const section = document.querySelector("[data-services]");
    if (!section) return;

    if (!window.gsap || !window.ScrollTrigger) {
        root.classList.remove("js");
        return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    const q = (sel, ctx = section) => ctx.querySelector(sel);
    const qa = (sel, ctx = section) => [...ctx.querySelectorAll(sel)];
    const lenis = window.studioLenis || null;

    /* ---------- Header ---------- */
    gsap.fromTo(
        qa("[data-sv-line]"),
        { yPercent: 110, opacity: 1 },
        {
            yPercent: 0,
            duration: 1.25,
            ease: "expo.out",
            stagger: 0.12,
            scrollTrigger: {
                trigger: q("[data-sv-title]"),
                start: "top 85%",
                once: true,
            },
        },
    );

    ScrollTrigger.batch(qa("[data-sv-fade]"), {
        start: "top 90%",
        once: true,
        onEnter: (batch) =>
            gsap.fromTo(
                batch,
                { opacity: 0, y: 28 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 1,
                    ease: "expo.out",
                    stagger: 0.12,
                    overwrite: true,
                },
            ),
    });

    /* ---------- Cards: rise in, image unveils left to right, text follows. Cards entering together stagger. ---------- */
    const items = qa("[data-sv-item]");

    const enterCard = (item) =>
        gsap
            .timeline({ defaults: { ease: "expo.out" } })
            .fromTo(
                item,
                { opacity: 0, y: 36 },
                { opacity: 1, y: 0, duration: 1.1 },
                0,
            )
            .fromTo(
                q("[data-sv-media]", item),
                { clipPath: "inset(0% 100% 0% 0%)" },
                {
                    clipPath: "inset(0% 0% 0% 0%)",
                    duration: 1.4,
                    ease: "expo.inOut",
                },
                0.1,
            )
            .fromTo(
                q("[data-sv-image]", item),
                { scale: 1.25 },
                { scale: 1, duration: 1.9 },
                0.1,
            )
            .fromTo(
                qa("[data-sv-part]", item),
                { opacity: 0, y: 16 },
                { opacity: 1, y: 0, duration: 0.8, stagger: 0.08 },
                0.7,
            );

    ScrollTrigger.batch(items, {
        start: "top 88%",
        once: true,
        onEnter: (batch) => {
            const master = gsap.timeline();
            batch.forEach((item, i) => master.add(enterCard(item), i * 0.16));
        },
    });

    /* ---------- Parallax: images drift gently inside their frames (gentler on small screens) ---------- */
    const mm = gsap.matchMedia();
    mm.add({ desktop: "(min-width: 992px)" }, (ctx) => {
        const amount = ctx.conditions.desktop ? 4 : 2;
        items.forEach((item) => {
            gsap.fromTo(
                q("[data-sv-parallax]", item),
                { yPercent: -amount },
                {
                    yPercent: amount,
                    ease: "none",
                    scrollTrigger: {
                        trigger: q("[data-sv-media]", item),
                        start: "top bottom",
                        end: "bottom top",
                        scrub: true,
                    },
                },
            );
        });
    });

    /* ---------- Recalculate once images and fonts settle ---------- */
    addEventListener("load", () => {
        ScrollTrigger.refresh();
        if (lenis) lenis.resize();
    });
})();

/* ==========================================================================
   Section 13: Journal & Insights (GSAP + ScrollTrigger, reuses the global Lenis)
   Load after: gsap, ScrollTrigger, and the script that creates window.lenis.
   ========================================================================== */
(function () {
    "use strict";

    var section = document.querySelector("[data-journal]");
    if (!section) return;

    var all = function (sel, ctx) {
        return Array.prototype.slice.call((ctx || section).querySelectorAll(sel));
    };

    /* If GSAP is missing, show everything instead of leaving it hidden. */
    if (!window.gsap || !window.ScrollTrigger) {
        all("[data-jr-line],[data-jr-fade],[data-jr-item],[data-jr-part]").forEach(function (el) {
            el.style.opacity = 1;
        });
        all("[data-jr-media]").forEach(function (el) {
            el.style.clipPath = "none";
        });
        return;
    }

    gsap.registerPlugin(ScrollTrigger);

    /* Reuse the existing Lenis instance; never create a second one.
       Wire it to ScrollTrigger once, even if another section already did. */
    var lenis = window.lenis || window.studioLenis || null;
    if (lenis && !lenis.__stWired) {
        lenis.on("scroll", ScrollTrigger.update);
        lenis.__stWired = true;
    }

    var mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", function () {
        var lines = all("[data-jr-line]");
        var fades = all("[data-jr-fade]"); /* [0] label, [1] intro, [2] "All articles" */

        /* Header: label, masked line rise, intro and link */
        gsap.set(lines, { opacity: 1, yPercent: 110 });
        gsap.set(fades, { opacity: 0, y: 16 });

        gsap.timeline({
            scrollTrigger: { trigger: ".journal-header", start: "top 82%", once: true },
        })
            .to(fades[0], { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" })
            .to(lines, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: 0.12 }, "-=0.5")
            .to(fades.slice(1), { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.1 }, "-=0.8");

        /* Cards: staggered editorial reveal, batched by row */
        var items = all("[data-jr-item]");
        gsap.set(items, { opacity: 1 });
        gsap.set(all("[data-jr-part]"), { y: 14 });

        ScrollTrigger.batch(items, {
            start: "top 88%",
            once: true,
            onEnter: function (batch) {
                batch.forEach(function (item, i) {
                    var zoom = item.querySelector(".journal-zoom");
                    gsap.timeline({ delay: i * 0.15 })
                        .fromTo(item, { y: 56 }, { y: 0, duration: 1.2, ease: "expo.out", clearProps: "transform" }, 0)
                        .fromTo(
                            all("[data-jr-media]", item),
                            { clipPath: "inset(100% 0 0 0)" },
                            { clipPath: "inset(0% 0 0 0)", duration: 1.3, ease: "expo.inOut" },
                            0
                        )
                        /* clearProps hands the transform back to the CSS hover zoom */
                        .fromTo(zoom, { scale: 1.2 }, { scale: 1, duration: 1.7, ease: "power3.out", clearProps: "transform" }, 0)
                        .to(
                            all("[data-jr-part]", item),
                            { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.09 },
                            0.55
                        );
                });
            },
        });

        /* Subtle parallax inside each image frame */
        all("[data-jr-parallax]").forEach(function (layer) {
            gsap.fromTo(
                layer,
                { yPercent: -4 },
                {
                    yPercent: 4,
                    ease: "none",
                    scrollTrigger: {
                        trigger: layer.parentElement,
                        start: "top bottom",
                        end: "bottom top",
                        scrub: true,
                    },
                }
            );
        });
    });

    /* Reduced motion: nothing is hidden (the CSS only hides content when motion is allowed). */

    /* Lazy images can shift layout; refresh once everything has loaded. */
    window.addEventListener("load", function () {
        ScrollTrigger.refresh();
    });
})();

/* ==========================================================================
   Section 14: Contact / Start a Project
   Vanilla JS validation + GSAP/ScrollTrigger animation. Reuses the global Lenis.
   Load after: gsap, ScrollTrigger, and the script that creates window.lenis.

   Sending: set data-endpoint="https://..." on the form (your API, Formspree,
   Web3Forms, etc.). It receives a multipart POST of the form fields and should
   answer with a 2xx status. With no endpoint the submit is only simulated.
   ========================================================================== */
(function () {
    "use strict";

    var section = document.querySelector("[data-contact]");
    if (!section) return;

    var all = function (sel, ctx) {
        return Array.prototype.slice.call((ctx || section).querySelectorAll(sel));
    };
    var one = function (sel, ctx) {
        return (ctx || section).querySelector(sel);
    };

    var hasGsap = !!(window.gsap && window.ScrollTrigger);
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var animate = hasGsap && !reduce;

    /* ---------------------------------------------------------------
       Lenis: reuse the existing instance, wire it to ScrollTrigger once
       --------------------------------------------------------------- */
    if (hasGsap) {
        gsap.registerPlugin(ScrollTrigger);
        var lenis = window.lenis || window.studioLenis || null;
        if (lenis && !lenis.__stWired) {
            lenis.on("scroll", ScrollTrigger.update);
            lenis.__stWired = true;
        }
    }

    /* If GSAP is missing, make sure nothing stays hidden. */
    if (!hasGsap) {
        all("[data-ct-line],[data-ct-fade],[data-ct-field],[data-ct-panel]").forEach(function (el) {
            el.style.opacity = 1;
        });
        all("[data-ct-frame]").forEach(function (el) {
            el.style.clipPath = "none";
        });
    }

    /* ---------------------------------------------------------------
       Validation
       --------------------------------------------------------------- */
    var form = one("[data-ct-form]");
    var submitBtn = one("[data-ct-submit]");
    var successBox = one("[data-ct-success]");
    var errorBox = one("[data-ct-error]");
    var resetBtn = one("[data-ct-reset]");
    var label = one(".contact-submit-label");

    var rules = {
        name: function (v) {
            if (!v.trim()) return "Please enter your name.";
            if (v.trim().length < 2) return "Your name looks too short.";
            return "";
        },
        email: function (v, el) {
            if (!v.trim()) return "Please enter your email address.";
            if (!el.checkValidity()) return "Please enter a valid email, such as name@example.com.";
            return "";
        },
        phone: function (v) {
            if (!v.trim()) return "Please enter a phone number.";
            var digits = v.replace(/\D/g, "");
            if (!/^[+()\d\s.-]+$/.test(v) || digits.length < 7 || digits.length > 15)
                return "Please enter a valid phone number.";
            return "";
        },
        project_type: function (v) {
            return v ? "" : "Please choose a project type.";
        },
        message: function (v) {
            if (!v.trim()) return "Please tell us a little about your project.";
            if (v.trim().length < 10) return "Please add a few more details (at least 10 characters).";
            return "";
        },
    };

    var fieldMap = {
        name: "contact-name",
        email: "contact-email",
        phone: "contact-phone",
        project_type: "contact-type",
        message: "contact-message",
    };

    function errorEl(el) {
        return document.getElementById(el.id + "-error") || null;
    }

    function check(el) {
        var rule = rules[el.name];
        if (!rule) return "";
        return rule(el.value, el);
    }

    function show(el, msg) {
        var out = errorEl(el);
        if (!out) return;
        el.classList.toggle("is-invalid", !!msg);
        if (msg) el.setAttribute("aria-invalid", "true");
        else el.removeAttribute("aria-invalid");
        out.textContent = msg;
    }

    function validateAll() {
        var firstBad = null;
        Object.keys(fieldMap).forEach(function (name) {
            var el = form.elements[name];
            var msg = check(el);
            show(el, msg);
            if (msg && !firstBad) firstBad = el;
        });
        return firstBad;
    }

    if (form) {
        /* Validate on blur, then live once a field has been touched */
        Object.keys(fieldMap).forEach(function (name) {
            var el = form.elements[name];
            if (!el) return;
            var touched = false;
            el.addEventListener("blur", function () {
                touched = true;
                show(el, check(el));
            });
            ["input", "change"].forEach(function (evt) {
                el.addEventListener(evt, function () {
                    if (touched || el.classList.contains("is-invalid")) show(el, check(el));
                });
            });
        });

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            errorBox.hidden = true;

            var bad = validateAll();
            if (bad) {
                bad.focus();
                if (animate) {
                    var wrap = bad.closest("[data-ct-field]");
                    gsap.fromTo(
                        wrap,
                        { x: -6 },
                        { x: 0, duration: 0.6, ease: "elastic.out(1, 0.35)", clearProps: "transform" }
                    );
                }
                return;
            }

            /* Honeypot filled: pretend success, send nothing */
            if (form.elements.company && form.elements.company.value) {
                showSuccess();
                return;
            }

            setLoading(true);
            send(new FormData(form))
                .then(function () {
                    setLoading(false);
                    showSuccess();
                })
                .catch(function () {
                    setLoading(false);
                    errorBox.hidden = false;
                });
        });

        if (resetBtn) {
            resetBtn.addEventListener("click", function () {
                form.reset();
                all(".is-invalid", form).forEach(function (el) {
                    show(el, "");
                });
                swap(successBox, form, function () {
                    var first = form.elements.name;
                    if (first) first.focus({ preventScroll: true });
                });
            });
        }
    }

    function send(data) {
        var endpoint = form.getAttribute("data-endpoint");
        if (!endpoint) {
            /* No endpoint configured: simulate so the UI can be reviewed */
            return new Promise(function (resolve) {
                setTimeout(resolve, 700);
            });
        }
        return fetch(endpoint, {
            method: "POST",
            body: data,
            headers: { Accept: "application/json" },
        }).then(function (res) {
            if (!res.ok) throw new Error("Request failed: " + res.status);
        });
    }

    function setLoading(on) {
        submitBtn.disabled = on;
        submitBtn.setAttribute("aria-busy", on ? "true" : "false");
        label.textContent = on ? "Sending…" : "Submit Enquiry";
    }

    /* Cross-fade between the form and the success panel */
    function swap(from, to, done) {
        function finish() {
            from.hidden = true;
            to.hidden = false;
            if (hasGsap) ScrollTrigger.refresh();
            if (animate) {
                gsap.fromTo(
                    to,
                    { opacity: 0, y: 18 },
                    { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", clearProps: "transform,opacity", onComplete: done }
                );
            } else if (done) {
                done();
            }
        }
        if (animate) {
            gsap.to(from, { opacity: 0, y: -12, duration: 0.4, ease: "power2.in", onComplete: function () {
                gsap.set(from, { clearProps: "all" });
                finish();
            } });
        } else {
            finish();
        }
    }

    function showSuccess() {
        swap(form, successBox, function () {
            successBox.focus({ preventScroll: true });
        });
        if (!animate) successBox.focus({ preventScroll: true });
    }

    /* ---------------------------------------------------------------
       Entrance animations + button interaction (motion allowed only)
       --------------------------------------------------------------- */
    if (hasGsap) {
        var mm = gsap.matchMedia();

        mm.add("(prefers-reduced-motion: no-preference)", function () {
            var lines = all("[data-ct-line]");
            var fades = all("[data-ct-fade]"); /* label, intro, links */
            var frame = one("[data-ct-frame]");
            var panel = one("[data-ct-panel]");
            var fields = all("[data-ct-field]");

            gsap.set(lines, { opacity: 1, yPercent: 110 });
            gsap.set(fades, { opacity: 0, y: 16 });
            gsap.set(panel, { opacity: 0, y: 48 });
            gsap.set(fields, { opacity: 0, y: 22 });

            /* Left column */
            gsap.timeline({
                scrollTrigger: { trigger: section, start: "top 70%", once: true },
            })
                .to(fades[0], { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" })
                .to(lines, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: 0.12 }, "-=0.5")
                .to(fades.slice(1), { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.12 }, "-=0.8");

            /* Form panel: frame draws, panel rises, fields stagger in */
            gsap.timeline({
                scrollTrigger: { trigger: panel, start: "top 85%", once: true },
            })
                .to(frame, { clipPath: "inset(0 0 0% 0)", duration: 1.3, ease: "expo.inOut" }, 0)
                .to(panel, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", clearProps: "transform" }, 0.1)
                .to(
                    fields,
                    { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, clearProps: "transform" },
                    0.5
                );
        });

        /* Magnetic submit button: fine pointers only */
        mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", function () {
            if (!submitBtn) return;
            var xTo = gsap.quickTo(submitBtn, "x", { duration: 0.5, ease: "power3.out" });
            var yTo = gsap.quickTo(submitBtn, "y", { duration: 0.5, ease: "power3.out" });

            function move(e) {
                var r = submitBtn.getBoundingClientRect();
                xTo((e.clientX - (r.left + r.width / 2)) * 0.18);
                yTo((e.clientY - (r.top + r.height / 2)) * 0.28);
            }
            function leave() {
                xTo(0);
                yTo(0);
            }
            submitBtn.addEventListener("pointermove", move);
            submitBtn.addEventListener("pointerleave", leave);
            return function () {
                submitBtn.removeEventListener("pointermove", move);
                submitBtn.removeEventListener("pointerleave", leave);
                gsap.set(submitBtn, { clearProps: "transform" });
            };
        });

        /* Lazy images above can shift layout; refresh once everything has loaded. */
        window.addEventListener("load", function () {
            ScrollTrigger.refresh();
        });
    }
})();

/* ==========================================================================
   Section 15: Footer
   Vanilla JS + GSAP/ScrollTrigger reveal. Reuses the global Lenis instance.
   Load after: gsap, ScrollTrigger, and the script that creates window.lenis.
   ========================================================================== */
(function () {
    "use strict";

    /* ---------------------------------------------------------------
       Configure once here (leave a value empty to keep the HTML default)
       --------------------------------------------------------------- */
    var FOOTER_CONFIG = {
        address: [], // e.g. ["12 Studio Lane, Race Course", "Coimbatore, Tamil Nadu 641018"]
        phone: "", // e.g. "+91 98765 43210"
        email: "", // e.g. "hello@haldenstudio.in"
        socials: { instagram: "", linkedin: "", facebook: "", youtube: "" },
        newsletterEndpoint: "", // POST target for the subscribe form (multipart). Empty = simulated.
    };

    var footer = document.querySelector("[data-footer]");
    if (!footer) return;

    var all = function (sel, ctx) {
        return Array.prototype.slice.call((ctx || footer).querySelectorAll(sel));
    };
    var one = function (sel, ctx) {
        return (ctx || footer).querySelector(sel);
    };

    var hasGsap = !!(window.gsap && window.ScrollTrigger);
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var getLenis = function () {
        return window.lenis || window.studioLenis || null;
    };

    /* ---------------------------------------------------------------
       Config → DOM
       --------------------------------------------------------------- */
    var addr = one("[data-footer-address]");
    if (addr && FOOTER_CONFIG.address.length) {
        addr.textContent = "";
        FOOTER_CONFIG.address.forEach(function (line, i) {
            if (i) addr.appendChild(document.createElement("br"));
            addr.appendChild(document.createTextNode(line));
        });
    }
    var phone = one("[data-footer-phone]");
    if (phone && FOOTER_CONFIG.phone) {
        phone.textContent = FOOTER_CONFIG.phone;
        phone.href = "tel:" + FOOTER_CONFIG.phone.replace(/(?!^\+)[^\d]/g, "");
    }
    var mail = one("[data-footer-email]");
    if (mail && FOOTER_CONFIG.email) {
        mail.textContent = FOOTER_CONFIG.email;
        mail.href = "mailto:" + FOOTER_CONFIG.email;
    }
    all("[data-footer-social]").forEach(function (a) {
        var url = FOOTER_CONFIG.socials[a.getAttribute("data-footer-social")];
        if (url) a.href = url;
    });

    /* Dynamic year */
    all("[data-footer-year]").forEach(function (el) {
        el.textContent = new Date().getFullYear();
    });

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
        all("[data-ft-fade],[data-ft-mark]").forEach(function (el) {
            el.style.opacity = 1;
        });
        all("[data-ft-rule]").forEach(function (el) {
            el.style.transform = "none";
        });
    }

    /* ---------------------------------------------------------------
       Smooth in-page links (uses Lenis when available)
       --------------------------------------------------------------- */
    all("[data-ft-anchor]").forEach(function (a) {
        a.addEventListener("click", function (e) {
            var lenis = getLenis();
            var destination = new URL(a.href, window.location.href);
            if (
                destination.origin !== window.location.origin ||
                destination.pathname !== window.location.pathname
            ) {
                return;
            }
            var id = destination.hash.slice(1);
            var target = id ? document.getElementById(id) : null;

            /* A home link without a matching target scrolls to the top. */
            if (!target && id !== "home") return;
            e.preventDefault();

            if (lenis) {
                var navHeight = parseFloat(
                    getComputedStyle(document.documentElement).getPropertyValue(
                        "--nav-h",
                    ),
                ) || 0;
                lenis.scrollTo(target || 0, {
                    duration: reduce ? 0 : 1.4,
                    offset: target ? -(navHeight + 16) : 0,
                });
            } else {
                if (target) {
                    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
                } else {
                    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
                }
            }
        });
    });

    /* ---------------------------------------------------------------
       Newsletter
       --------------------------------------------------------------- */
    var form = one("[data-ft-newsletter]");
    if (form) {
        var input = form.elements.email;
        var msg = one(".footer-newsletter-msg", form);
        var btn = one(".footer-subscribe", form);
        var btnLabel = one(".footer-subscribe-label", form);

        var setState = function (state, text) {
            form.classList.toggle("is-invalid", state === "invalid");
            form.classList.toggle("is-success", state === "success");
            if (state === "invalid") input.setAttribute("aria-invalid", "true");
            else input.removeAttribute("aria-invalid");
            msg.textContent = text || "";
        };
        var emailError = function () {
            var v = input.value.trim();
            if (!v) return "Please enter your email address.";
            if (!input.checkValidity()) return "Please enter a valid email, such as name@example.com.";
            return "";
        };

        input.addEventListener("input", function () {
            if (form.classList.contains("is-invalid")) {
                var err = emailError();
                setState(err ? "invalid" : "", err);
            }
        });

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var err = emailError();
            if (err) {
                setState("invalid", err);
                input.focus();
                return;
            }
            /* Honeypot filled: pretend success, send nothing */
            if (form.elements.company && form.elements.company.value) {
                setState("success", "Thank you for subscribing.");
                form.reset();
                return;
            }

            btn.disabled = true;
            btn.setAttribute("aria-busy", "true");
            btnLabel.textContent = "Sending…";
            setState("", "");

            var endpoint = FOOTER_CONFIG.newsletterEndpoint || form.getAttribute("data-endpoint");
            var request = endpoint
                ? fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } }).then(function (r) {
                      if (!r.ok) throw new Error("Request failed: " + r.status);
                  })
                : new Promise(function (resolve) {
                      setTimeout(resolve, 600); /* no endpoint: simulated */
                  });

            request
                .then(function () {
                    form.reset();
                    setState("success", "Thank you for subscribing.");
                })
                .catch(function () {
                    setState("invalid", "Something went wrong. Please try again.");
                })
                .then(function () {
                    btn.disabled = false;
                    btn.removeAttribute("aria-busy");
                    btnLabel.textContent = "Subscribe";
                });
        });
    }

    /* ---------------------------------------------------------------
       Back to top: appears after scrolling, ring shows page progress
       --------------------------------------------------------------- */
    var top = document.querySelector("[data-footer-top]");
    if (top) {
        var ring = top.querySelector(".footer-top-progress");
        var C = 163.36; /* 2πr for r = 26 */
        var ticking = false;

        var update = function () {
            ticking = false;
            var y = window.scrollY || window.pageYOffset;
            var max = document.documentElement.scrollHeight - window.innerHeight;
            var ratio = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
            ring.style.strokeDashoffset = (C * (1 - ratio)).toFixed(2);
            top.classList.toggle("is-visible", y > window.innerHeight * 0.8);
        };
        var onScroll = function () {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(update);
            }
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        update();

        top.addEventListener("click", function () {
            var lenis = getLenis();
            if (lenis) {
                lenis.scrollTo(0, { duration: reduce ? 0 : 1.6 });
            } else {
                window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
            }
        });
    }

    /* ---------------------------------------------------------------
       Footer reveal (motion allowed only)
       --------------------------------------------------------------- */
    if (hasGsap) {
        var mm = gsap.matchMedia();

        mm.add("(prefers-reduced-motion: no-preference)", function () {
            var rule = one("[data-ft-rule]");
            var cols = all("[data-ft-fade]").filter(function (el) {
                return !el.classList.contains("footer-bottom");
            });
            var bottom = one(".footer-bottom");
            var mark = one("[data-ft-mark]");

            gsap.set(cols, { opacity: 0, y: 36 });
            gsap.set(bottom, { opacity: 0, y: 16 });
            gsap.set(mark, { opacity: 0, yPercent: 30 });

            gsap.timeline({
                scrollTrigger: { trigger: footer, start: "top 82%", once: true },
            })
                .to(rule, { scaleX: 1, duration: 1.4, ease: "expo.inOut" }, 0)
                .to(cols, { opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: 0.12, clearProps: "transform" }, 0.15)
                .to(mark, { opacity: 1, duration: 1.2, ease: "power2.out" }, 0.5)
                .to(bottom, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", clearProps: "transform" }, 0.8);

            /* Wordmark settles upward as the footer scrolls into view */
            gsap.to(mark, {
                yPercent: 0,
                ease: "none",
                scrollTrigger: {
                    trigger: ".footer-mark-wrap",
                    start: "top bottom",
                    end: "bottom bottom",
                    scrub: true,
                },
            });
        });

        window.addEventListener("load", function () {
            ScrollTrigger.refresh();
        });
    }
})();
/* Project Detail: gallery + motion
   Libraries: GSAP, ScrollTrigger, SplitType (text splitting), Lenis (optional smooth scroll). */
(function () {
    "use strict";

    var html = document.documentElement;
    var qs = function (s, c) {
        return (c || document).querySelector(s);
    };
    var qsa = function (s, c) {
        return [].slice.call((c || document).querySelectorAll(s));
    };
    var motionOn = function () {
        return html.classList.contains("pd-js") && !!window.gsap;
    };

    /* ------------------------------------------------------------------ */
    /* Gallery                                                             */
    /* ------------------------------------------------------------------ */
    (function gallery() {
        var root = qs("[data-pd-gallery]");
        if (!root) return;

        var slides = qsa("[data-pd-slide]", root);
        var thumbs = qsa("[data-pd-thumb]", root);
        var counter = qs("[data-pd-current]", root);
        var stage = qs(".project-detail-stage", root);
        var index = 0;

        function go(i) {
            index = (i + slides.length) % slides.length;
            slides.forEach(function (s, n) {
                s.classList.toggle("is-active", n === index);
            });
            thumbs.forEach(function (t, n) {
                t.classList.toggle("is-active", n === index);
                if (n === index) t.setAttribute("aria-current", "true");
                else t.removeAttribute("aria-current");
            });
            if (counter) counter.textContent = index + 1;

            var current = slides[index].querySelector("img");
            if (current && motionOn()) {
                /* the incoming image settles in while the slide cross-fades */
                gsap.fromTo(
                    current,
                    { scale: 1.1 },
                    {
                        scale: 1,
                        duration: 1.8,
                        ease: "power3.out",
                        overwrite: true,
                    },
                );
            }
            var next = slides[(index + 1) % slides.length].querySelector("img");
            if (next) next.loading = "eager"; /* preload the next one */
        }

        qs("[data-pd-prev]", root).addEventListener("click", function () {
            go(index - 1);
        });
        qs("[data-pd-next]", root).addEventListener("click", function () {
            go(index + 1);
        });
        thumbs.forEach(function (t, n) {
            t.addEventListener("click", function () {
                go(n);
            });
        });

        stage.addEventListener("keydown", function (e) {
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                go(index - 1);
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                go(index + 1);
            }
        });

        /* Swipe on touch screens */
        var startX = null;
        stage.addEventListener("pointerdown", function (e) {
            startX = e.clientX;
        });
        stage.addEventListener("pointerup", function (e) {
            if (startX === null) return;
            var dx = e.clientX - startX;
            startX = null;
            if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        });
    })();

    /* Film: click to play, show native controls, pause when scrolled away */
    (function film() {
        qsa("[data-pd-video]").forEach(function (box) {
            var video = qs("video", box);
            var play = qs("[data-pd-video-play]", box);
            if (!video || !play) return;

            play.addEventListener("click", function () {
                box.classList.add("is-playing");
                video.controls = true;
                video.play();
                video.focus();
            });
            video.addEventListener("ended", function () {
                box.classList.remove("is-playing");
                video.controls = false;
                video.currentTime = 0;
            });
            if ("IntersectionObserver" in window) {
                new IntersectionObserver(
                    function (entries) {
                        if (!entries[0].isIntersecting && !video.paused)
                            video.pause();
                    },
                    { threshold: 0.25 },
                ).observe(box);
            }
        });
    })();

    /* ------------------------------------------------------------------ */
    /* Motion                                                              */
    /* ------------------------------------------------------------------ */
    if (!html.classList.contains("pd-js"))
        return; /* reduced motion: static page */

    if (!window.gsap || !window.ScrollTrigger) {
        html.classList.remove(
            "pd-js",
        ); /* libraries blocked: show the page as is */
        return;
    }

    gsap.registerPlugin(ScrollTrigger);

    var canSplit = typeof window.SplitType === "function";
    var HERO_SCALE = 1.12; /* resting scale of the hero image, leaves room for parallax */
    var ctx = null;
    var splits = [];
    var introPlayed = false;
    var failsafe = setTimeout(function () {
        html.classList.remove("pd-js");
    }, 5000);

    /* Smooth scroll, only if the shared script hasn't already started Lenis */
    if (window.Lenis && !window.lenis) {
        var lenis = new Lenis({ lerp: 0.1 });
        window.lenis = lenis;
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(function (t) {
            lenis.raf(t * 1000);
        });
        gsap.ticker.lagSmoothing(0);
    }

    /* Split an element into masked lines (and optionally words/chars) */
    function split(el, types) {
        var s = new SplitType(el, {
            types: types,
            tagName: "span",
            lineClass: "pd-line",
            wordClass: "pd-word",
            charClass: "pd-char",
        });
        s.lines.forEach(function (line) {
            var mask = document.createElement("span");
            mask.className = "pd-mask";
            line.parentNode.insertBefore(mask, line);
            mask.appendChild(line);
        });
        splits.push(s);
        return s;
    }

    function build(playIntro) {
        ctx = gsap.context(function () {
            var hero = qs("[data-pd-hero]");
            var heroImg = qs("[data-pd-hero-img]");
            var heroContent = qs("[data-pd-hero-content]");
            var title = qs("[data-pd-title]");
            var crumbItems = qsa("[data-pd-crumb] li");

            /* 1. Hero: the one orchestrated moment.
                  Image is unmasked left to right, then the title rises out of its line masks. */
            var titleTargets = title;
            if (title && canSplit)
                titleTargets = split(title, "lines,words,chars").chars;

            if (playIntro) {
                var tl = gsap.timeline({ defaults: { ease: "power4.out" } });
                tl.fromTo(
                    heroImg,
                    { clipPath: "inset(0 100% 0 0)", scale: 1.3 },
                    {
                        clipPath: "inset(0 0% 0 0)",
                        scale: HERO_SCALE,
                        duration: 1.8,
                        ease: "expo.inOut",
                    },
                    0,
                );
                if (canSplit)
                    tl.from(
                        titleTargets,
                        { yPercent: 115, duration: 1.2, stagger: 0.03 },
                        0.7,
                    );
                else
                    tl.from(title, { autoAlpha: 0, y: 40, duration: 1.2 }, 0.7);
                tl.from(
                    crumbItems,
                    { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.08 },
                    1.0,
                );
                introPlayed = true;
            } else {
                gsap.set(heroImg, { scale: HERO_SCALE });
            }

            /* 2. Hero parallax: image drifts slower than the page, text drifts up */
            gsap.to(heroImg, {
                yPercent: 5,
                ease: "none",
                scrollTrigger: {
                    trigger: hero,
                    start: "top top",
                    end: "bottom top",
                    scrub: true,
                },
            });
            gsap.to(heroContent, {
                y: -50,
                ease: "none",
                scrollTrigger: {
                    trigger: hero,
                    start: "top top",
                    end: "bottom top",
                    scrub: true,
                },
            });

            /* 3. Text reveals: story title, lead paragraph and CTA heading rise line by line */
            qsa("[data-pd-lines]").forEach(function (el) {
                if (!canSplit) {
                    return;
                }
                var s = split(el, "lines");
                gsap.from(s.lines, {
                    yPercent: 110,
                    duration: 1.1,
                    ease: "power4.out",
                    stagger: 0.1,
                    scrollTrigger: {
                        trigger: el,
                        start: "top 85%",
                        once: true,
                    },
                });
            });

            /* 4. Image masking: the gallery opens like a window as it scrolls into view */
            var stage = qs("[data-pd-mask]");
            if (stage) {
                gsap.fromTo(
                    stage,
                    { clipPath: "inset(14% 10% 14% 10%)" },
                    {
                        clipPath: "inset(0% 0% 0% 0%)",
                        ease: "none",
                        scrollTrigger: {
                            trigger: stage,
                            start: "top 92%",
                            end: "top 35%",
                            scrub: true,
                        },
                    },
                );
            }

            /* 5. Pager cards: same mask, plus the picture drifts inside the card */
            qsa("[data-pd-pager]").forEach(function (card) {
                gsap.fromTo(
                    card,
                    { clipPath: "inset(12% 8% 12% 8%)" },
                    {
                        clipPath: "inset(0% 0% 0% 0%)",
                        ease: "none",
                        scrollTrigger: {
                            trigger: card,
                            start: "top 95%",
                            end: "top 45%",
                            scrub: true,
                        },
                    },
                );
                var media = qs("[data-pd-parallax]", card);
                if (media) {
                    gsap.fromTo(
                        media,
                        { yPercent: -6 },
                        {
                            yPercent: 6,
                            ease: "none",
                            scrollTrigger: {
                                trigger: card,
                                start: "top bottom",
                                end: "bottom top",
                                scrub: true,
                            },
                        },
                    );
                }
            });

            html.classList.add(
                "pd-ready",
            ); /* lifts the CSS hold; inline GSAP states take over */
            clearTimeout(failsafe);
        });
    }

    function teardown() {
        if (ctx) ctx.revert();
        splits.forEach(function (s) {
            s.revert();
        });
        splits = [];
    }

    /* Wait for fonts so line breaks are measured with the real typefaces */
    var fontsReady =
        document.fonts && document.fonts.ready
            ? document.fonts.ready
            : Promise.resolve();
    fontsReady.then(function () {
        build(true);
    });

    /* Re-split on width changes only (mobile address bars fire height-only resizes) */
    var lastWidth = window.innerWidth;
    var resizeTimer;
    window.addEventListener("resize", function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            if (!introPlayed || window.innerWidth === lastWidth) return;
            lastWidth = window.innerWidth;
            teardown();
            build(false);
            ScrollTrigger.refresh();
        }, 250);
    });

    /* 4. Image masking: the gallery and the film open like a window as they scroll into view */
    qsa("[data-pd-mask]").forEach(function (stage) {
        gsap.fromTo(
            stage,
            { clipPath: "inset(14% 10% 14% 10%)" },
            {
                clipPath: "inset(0% 0% 0% 0%)",
                ease: "none",
                scrollTrigger: {
                    trigger: stage,
                    start: "top 92%",
                    end: "top 35%",
                    scrub: true,
                },
            },
        );
    });

    /* Images change layout once loaded */
    window.addEventListener("load", function () {
        ScrollTrigger.refresh();
    });
})();

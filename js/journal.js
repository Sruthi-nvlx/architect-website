/* Journal Article page: reveals, image masks, parallax, reading progress,
   share links and subscribe validation. Reuses the global gsap, ScrollTrigger
   and window.lenis. Creates none of them. */
(function () {
    "use strict";

    var hasGsap = !!(window.gsap && window.ScrollTrigger);
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var animate = hasGsap && !reduce;
    if (hasGsap) gsap.registerPlugin(ScrollTrigger);

    /* ---------- Share links ---------- */
    var url = encodeURIComponent(location.href.split("#")[0]);
    var text = encodeURIComponent(document.title);
    var targets = {
        x: "https://twitter.com/intent/tweet?url=" + url + "&text=" + text,
        linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + url,
        facebook: "https://www.facebook.com/sharer/sharer.php?u=" + url
    };
    document.querySelectorAll("[data-ja-share]").forEach(function (a) {
        a.href = targets[a.getAttribute("data-ja-share")];
    });

    var copyBtn = document.querySelector("[data-ja-copy]");
    var copied = document.querySelector("[data-ja-copied]");
    if (copyBtn) {
        copyBtn.addEventListener("click", function () {
            var link = location.href.split("#")[0];
            var done = function (msg) {
                copied.textContent = msg;
                setTimeout(function () { copied.textContent = ""; }, 2500);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(link).then(function () { done("Link copied"); }, function () { done("Copy failed. Select the address bar instead."); });
            } else {
                done("Copy the link from your address bar");
            }
        });
    }

    /* ---------- Subscribe form (front-end validation; wire action to your endpoint) ---------- */
    var form = document.querySelector("[data-ja-form]");
    if (form) {
        var msg = form.querySelector("[data-ja-msg]");
        var input = form.querySelector("input[type=email]");
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            form.classList.remove("is-invalid", "is-success");
            if (!input.value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) {
                form.classList.add("is-invalid");
                input.setAttribute("aria-invalid", "true");
                msg.textContent = "Enter a valid email address, like name@example.com.";
                input.focus();
                return;
            }
            input.removeAttribute("aria-invalid");
            /* TODO: POST to your endpoint here, e.g. fetch(form.action, { method: "POST", body: new FormData(form) }) */
            form.classList.add("is-success");
            msg.textContent = "You are subscribed. Thank you.";
            form.reset();
        });
    }

    if (!animate) return;

    /* ---------- Reading progress ---------- */
    var bar = document.querySelector("[data-ja-progress]");
    var article = document.querySelector(".journal-article-section");
    if (bar && article) {
        gsap.to(bar, {
            scaleX: 1, ease: "none",
            scrollTrigger: { trigger: article, start: "top top", end: "bottom bottom", scrub: 0.2 }
        });
    }

    /* ---------- Hero ---------- */
    var hero = document.querySelector("[data-ja-hero]");
    if (hero) {
        var tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.from(hero.querySelector(".journal-article-hero__media"), { scale: 1.08, duration: 2 }, 0)
          .from(hero.querySelectorAll("[data-ja-fade]"), { opacity: 0, y: 16, duration: 1, stagger: 0.12 }, 0.15)
          .from(hero.querySelectorAll("[data-ja-line]"), { yPercent: 110, duration: 1.3, stagger: 0.12 }, 0.4);

        gsap.to("[data-ja-hero-parallax]", {
            yPercent: 12, ease: "none",
            scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
        });
    }

    /* Aside fades in once */
    gsap.from(".journal-article-aside[data-ja-fade]", {
        opacity: 0, y: 20, duration: 1, ease: "power3.out", delay: 0.2,
        scrollTrigger: { trigger: ".journal-article-section", start: "top 80%", once: true }
    });

    /* ---------- Text / block reveals ---------- */
    gsap.utils.toArray("[data-ja-reveal]").forEach(function (el) {
        gsap.from(el, {
            opacity: 0, y: 28, duration: 1, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 88%", once: true }
        });
    });

    /* ---------- Image masks + parallax ---------- */
    gsap.utils.toArray("[data-ja-mask]").forEach(function (mask) {
        gsap.from(mask, {
            clipPath: "inset(100% 0 0 0)", duration: 1.3, ease: "expo.out",
            scrollTrigger: { trigger: mask, start: "top 88%", once: true }
        });
        var layer = mask.querySelector("[data-ja-parallax]");
        if (layer) {
            gsap.fromTo(layer, { yPercent: -5 }, {
                yPercent: 5, ease: "none",
                scrollTrigger: { trigger: mask, start: "top bottom", end: "bottom top", scrub: true }
            });
        }
    });

    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
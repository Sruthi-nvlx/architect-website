/* Films & Stories page
   - Shared navbar behaviour (solid on scroll, hides on scroll down, offcanvas menu)
   - Lenis smooth scrolling synced to ScrollTrigger
   - GSAP hero intro, parallax and staggered card reveals
   - Video modal: loads the clicked film, plays it, and pauses/unloads it on close
   The modal works even if GSAP or Lenis fail to load. With reduced motion, CSS shows everything. */
(() => {
    'use strict';

    const root = document.documentElement;
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

    const nav = $('[data-nav]');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGsap = !!(window.gsap && window.ScrollTrigger);

    // Without GSAP the CSS pre-animation states must not hide anything.
    if (!hasGsap) root.classList.remove('js');
    requestAnimationFrame(() => root.classList.add('is-ready')); // fades the navbar in

    /* ---------- Lenis (touch devices keep native momentum scrolling) ---------- */
    let lenis = null;
    if (hasGsap && !reduceMotion && window.Lenis) {
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ ignoreMobileResize: true });
        lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
        window.studioLenis = lenis; // same global name the other sections use
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
    }

    /* ---------- Navbar state ---------- */
    let lastY = 0;
    const updateNav = (y) => {
        if (!nav) return;
        nav.classList.toggle('is-solid', y > 40);
        const dy = y - lastY;
        if (Math.abs(dy) > 4) {
            nav.classList.toggle('is-hidden', dy > 0 && y > 320);
            lastY = y;
        }
    };
    if (lenis) lenis.on('scroll', (e) => updateNav(e.scroll));
    else addEventListener('scroll', () => updateNav(scrollY), { passive: true });
    updateNav(scrollY);

    /* ---------- Mobile menu: pause Lenis, stagger the links in ---------- */
    const menu = $('#siteMenu');
    if (menu) {
        menu.addEventListener('show.bs.offcanvas', () => {
            if (lenis) lenis.stop();
            if (hasGsap && !reduceMotion) {
                gsap.fromTo($$('.studio-menu__item', menu), { y: 28, autoAlpha: 0 },
                    { y: 0, autoAlpha: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06, delay: 0.15 });
            }
        });
        menu.addEventListener('hidden.bs.offcanvas', () => { if (lenis) lenis.start(); });
    }

    /* ---------- Video modal ---------- */
    const modalEl = $('#filmsModal');
    if (modalEl) {
        const video = $('[data-films-video]', modalEl);
        const titleEl = $('[data-films-modal-title]', modalEl);

        modalEl.addEventListener('show.bs.modal', (e) => {
            const card = e.relatedTarget;
            if (!card) return;
            titleEl.textContent = card.dataset.filmTitle || '';
            video.poster = card.dataset.filmPoster || '';
            video.src = card.dataset.filmSrc || '';
            if (lenis) lenis.stop();
        });
        modalEl.addEventListener('shown.bs.modal', () => { video.play().catch(() => {}); });

        // Pause the moment closing starts, then unload so nothing keeps buffering or playing.
        modalEl.addEventListener('hide.bs.modal', () => video.pause());
        modalEl.addEventListener('hidden.bs.modal', () => {
            video.pause();
            video.removeAttribute('src');
            video.removeAttribute('poster');
            video.load();
            if (lenis) lenis.start();
        });
    }

    if (!hasGsap || reduceMotion) return;

    /* ---------- Hero intro: widescreen reveal, title mask, intro text ---------- */
    const heroMedia = $('[data-films-hero-media]');
    const heroImage = $('[data-films-hero-image]');
    gsap.timeline({ defaults: { ease: 'expo.out' } })
        .fromTo(heroMedia, { clipPath: 'inset(36% 0% 36% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.7, ease: 'expo.inOut' }, 0)
        .fromTo(heroImage, { scale: 1.25 }, { scale: 1, duration: 2.4 }, 0)
        .fromTo($$('[data-films-line]'), { yPercent: 110, opacity: 1 }, { yPercent: 0, duration: 1.25, stagger: 0.14 }, 0.85)
        .fromTo($$('[data-films-fade]'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 1.3);

    /* ---------- Hero parallax (gentler on small screens) ---------- */
    const mm = gsap.matchMedia();
    mm.add({ desktop: '(min-width: 992px)' }, (ctx) => {
        gsap.to(heroImage, {
            yPercent: ctx.conditions.desktop ? 7 : 4, ease: 'none',
            scrollTrigger: { trigger: '[data-films-hero]', start: 'top top', end: 'bottom top', scrub: true },
        });
    });

    /* ---------- Cards: thumbnail unveils top to bottom, text follows. Cards entering together stagger. ---------- */
    const revealCard = (item) => gsap.timeline({ defaults: { ease: 'expo.out' } })
        .fromTo($('[data-films-thumb]', item), { clipPath: 'inset(0% 0% 100% 0%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' }, 0)
        .fromTo($('[data-films-image]', item), { scale: 1.3 }, { scale: 1, duration: 1.9 }, 0)
        .fromTo($('[data-films-info]', item), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8 }, 0.8);

    ScrollTrigger.batch($$('[data-films-item]'), {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => {
            const master = gsap.timeline();
            batch.forEach((item, i) => master.add(revealCard(item), i * 0.16));
        },
    });

    /* ---------- Recalculate once images and fonts settle ---------- */
    addEventListener('load', () => {
        ScrollTrigger.refresh();
        if (lenis) lenis.resize();
    });
})();
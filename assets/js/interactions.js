/**
 * Interactions: scroll-aware navbar, reading progress, back-to-top, a cursor
 * spotlight on cards and a pointer tilt on images.
 *
 * Pointer effects only run where a fine pointer can hover (not on phones), and
 * all of them stand down under prefers-reduced-motion.
 */
(function () {
    'use strict';

    var media = function (query) { return window.matchMedia && window.matchMedia(query).matches; };
    var reduceMotion = media('(prefers-reduced-motion: reduce)');
    var finePointer = media('(hover: hover) and (pointer: fine)');
    var forEach = function (list, fn) { Array.prototype.forEach.call(list, fn); };

    /* -- 1. Scroll UI: navbar state, progress bar, back-to-top ------------- */
    function initScrollUI() {
        var nav = document.getElementById('site-navbar');
        var bar = document.querySelector('.scroll-progress span');
        var toTop = document.getElementById('back-to-top');
        var phone = window.matchMedia('(max-width: 767.98px)');
        var lastY = window.pageYOffset;
        var queued = false;

        function navMenuOpen() {
            return !!(nav && nav.querySelector('.navbar-collapse.show, .navbar-collapse.collapsing'));
        }

        function update() {
            queued = false;
            var y = window.pageYOffset;
            var max = document.documentElement.scrollHeight - window.innerHeight;
            var progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;

            if (bar) bar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
            if (toTop) {
                toTop.style.setProperty('--progress', progress.toFixed(4));
                toTop.classList.toggle('is-shown', y > 480);
            }
            if (!nav) return;

            // Flat and transparent at the very top; frosted glass once scrolled.
            nav.classList.toggle('is-top', y < 8);

            // On phones, tuck the bar away while reading down and bring it back
            // on any scroll up. Small moves accumulate until they pass 6px.
            var dy = y - lastY;
            if (y <= 120 || !phone.matches) {
                nav.classList.remove('is-hidden');
                lastY = y;
            } else if (Math.abs(dy) > 6) {
                nav.classList.toggle('is-hidden', dy > 0 && !navMenuOpen());
                lastY = y;
            }
        }

        function schedule() {
            if (queued) return;
            queued = true;
            requestAnimationFrame(update);
        }

        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule, { passive: true });
        update();

        if (toTop) {
            toTop.addEventListener('click', function () {
                window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
            });
        }
    }

    /* -- 2. Cursor spotlight on cards ------------------------------------------ */
    // .spotlight cards draw a soft radial light at --mx/--my (see motion.css).
    function initSpotlight() {
        if (!finePointer || reduceMotion) return;
        forEach(document.querySelectorAll('.spotlight'), function (card) {
            var frame = 0;
            var x = 0;
            var y = 0;
            card.addEventListener('pointermove', function (event) {
                var rect = card.getBoundingClientRect();
                x = event.clientX - rect.left;
                y = event.clientY - rect.top;
                if (frame) return;
                frame = requestAnimationFrame(function () {
                    frame = 0;
                    card.style.setProperty('--mx', x + 'px');
                    card.style.setProperty('--my', y + 'px');
                });
            });
        });
    }

    /* -- 3. Pointer tilt on images ------------------------------------------------ */
    // The part of a .tilt surface under the cursor lifts toward the viewer and a
    // glare follows the pointer; on leave the CSS transition eases it back flat.
    function initTilt() {
        if (!finePointer || reduceMotion) return;
        var MAX_DEG = 7;
        forEach(document.querySelectorAll('.tilt'), function (surface) {
            var target = surface.querySelector('.tilt-target');
            if (!target) return;
            var frame = 0;
            var nx = 0.5;
            var ny = 0.5;

            function apply() {
                frame = 0;
                target.style.setProperty('--rx', ((ny - 0.5) * 2 * MAX_DEG).toFixed(2) + 'deg');
                target.style.setProperty('--ry', ((0.5 - nx) * 2 * MAX_DEG).toFixed(2) + 'deg');
                target.style.setProperty('--gx', (nx * 100).toFixed(1) + '%');
                target.style.setProperty('--gy', (ny * 100).toFixed(1) + '%');
            }

            surface.addEventListener('pointerenter', function () {
                surface.classList.add('is-tilting');
            });
            surface.addEventListener('pointermove', function (event) {
                var rect = surface.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
                ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
                if (!frame) frame = requestAnimationFrame(apply);
            });
            surface.addEventListener('pointerleave', function () {
                if (frame) cancelAnimationFrame(frame);
                frame = 0;
                surface.classList.remove('is-tilting');
                target.style.setProperty('--rx', '0deg');
                target.style.setProperty('--ry', '0deg');
            });
        });
    }

    initScrollUI();
    initSpotlight();
    initTilt();
})();

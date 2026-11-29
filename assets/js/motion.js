/**
 * Motion layer: per-letter name entrance, scroll reveal, in-view triggers and
 * the visitor count-up.
 *
 * Plain JS with no jQuery, loaded before the CDN scripts so content is revealed
 * without waiting on them. Honors prefers-reduced-motion, and never leaves
 * content hidden: no JS means nothing is hidden in the first place, and a
 * load-time sweep reveals anything the observer missed.
 */
(function () {
    'use strict';

    // Cancel the head fallback that would otherwise force everything visible.
    clearTimeout(window.__motionFallback);

    var reduceMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasIO = 'IntersectionObserver' in window;
    var forEach = function (list, fn) { Array.prototype.forEach.call(list, fn); };

    /* -- 1. Name: split into letters for a staggered entrance --------------- */
    // Words stay unbreakable (.split-word) so the name still wraps between
    // words, not mid-word. The heading keeps its full text as its aria-label.
    function splitLetters(heading) {
        var target = heading.querySelector('[data-split]');
        var text = target && target.textContent.replace(/\s+/g, ' ').trim();
        if (!text) return;
        heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
        target.textContent = '';
        var index = 0;
        text.split(' ').forEach(function (word, w) {
            if (w > 0) target.appendChild(document.createTextNode(' '));
            var wordEl = document.createElement('span');
            wordEl.className = 'split-word';
            wordEl.setAttribute('aria-hidden', 'true');
            Array.from(word).forEach(function (ch) {
                var charEl = document.createElement('span');
                charEl.className = 'split-char';
                charEl.style.setProperty('--i', index++);
                charEl.textContent = ch;
                wordEl.appendChild(charEl);
            });
            target.appendChild(wordEl);
        });
    }

    if (!reduceMotion) forEach(document.querySelectorAll('.profile-name'), splitLetters);

    /* -- 2. Scroll reveal ----------------------------------------------------- */
    // [data-reveal-children] marks every child for reveal; [data-reveal-delay]
    // (on the element or on that parent) offsets when its entrance starts.
    forEach(document.querySelectorAll('[data-reveal-children]'), function (parent) {
        forEach(parent.children, function (child) { child.setAttribute('data-reveal', ''); });
    });

    var targets = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

    function baseDelay(el) {
        var own = el.getAttribute('data-reveal-delay');
        if (own !== null) return parseInt(own, 10) || 0;
        var parent = el.parentElement;
        if (parent && parent.hasAttribute('data-reveal-children')) {
            return parseInt(parent.getAttribute('data-reveal-delay'), 10) || 0;
        }
        return 0;
    }

    // Once its entrance is over, hand the element back to its own styles so
    // later hover transitions are not slowed by the reveal transition/delay.
    function settle(el) {
        el.removeAttribute('data-reveal');
        el.classList.remove('is-visible');
        el.style.removeProperty('--reveal-delay');
    }

    function reveal(el, delay) {
        if (!el.hasAttribute('data-reveal') || el.classList.contains('is-visible')) return;
        el.style.setProperty('--reveal-delay', delay + 'ms');
        el.classList.add('is-visible');
        setTimeout(function () { settle(el); }, delay + 1000);
    }

    function byDocumentOrder(a, b) {
        return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    }

    if (reduceMotion || !hasIO) {
        targets.forEach(settle);
    } else {
        var revealObserver = new IntersectionObserver(function (entries) {
            // Elements that arrive together cascade in document order; a lone
            // element arriving on scroll shows up straight away.
            var arrived = entries
                .filter(function (entry) { return entry.isIntersecting; })
                .map(function (entry) { return entry.target; })
                .sort(byDocumentOrder);
            arrived.forEach(function (el, k) {
                revealObserver.unobserve(el);
                reveal(el, baseDelay(el) + Math.min(k, 6) * 80);
            });
        }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });

        targets.forEach(function (el) { revealObserver.observe(el); });

        // Safety net: anything already in or above the viewport after load gets
        // revealed even if an observer callback was missed.
        window.addEventListener('load', function () {
            setTimeout(function () {
                var vh = window.innerHeight || document.documentElement.clientHeight;
                targets.forEach(function (el) {
                    if (el.hasAttribute('data-reveal') && el.getBoundingClientRect().top < vh) {
                        revealObserver.unobserve(el);
                        reveal(el, 0);
                    }
                });
            }, 300);
        });
    }

    /* -- 3. In-view triggers: [data-inview] gains .in-view once seen ---------- */
    // Drives one-shot effects keyed off .in-view (divider draw, keyword marker).
    // Each bio keyword is watched on its own: on phones they sit below the fold.
    forEach(document.querySelectorAll('.text-profile-bio strong'), function (el, i) {
        el.setAttribute('data-inview', '');
        el.style.setProperty('--hl-delay', (300 + i * 200) + 'ms');
    });

    var inviewEls = document.querySelectorAll('[data-inview]');
    if (reduceMotion || !hasIO) {
        forEach(inviewEls, function (el) { el.classList.add('in-view'); });
    } else {
        var inviewObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('in-view');
                inviewObserver.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -10% 0px', threshold: 0.2 });
        forEach(inviewEls, function (el) { inviewObserver.observe(el); });
    }

    /* -- 4. Visitor count-up ---------------------------------------------------- */
    // Vercount fills the counter asynchronously. Once a number has arrived and
    // the footer is on screen, roll up to it and finish on Vercount's own text.
    var counter = document.getElementById('vercount_value_site_pv');
    if (counter && !reduceMotion && hasIO && 'MutationObserver' in window) {
        var finalText = null;
        var lastWritten = null;
        var seen = false;
        var started = false;

        var parseCount = function (text) { return parseInt(String(text).replace(/[^\d]/g, ''), 10) || 0; };

        var write = function (text) {
            lastWritten = text;
            counter.textContent = text;
        };

        var run = function () {
            if (started || !seen || !finalText || !parseCount(finalText)) return;
            started = true;
            var startTime = performance.now();
            var duration = 1400;
            var step = function (now) {
                var t = Math.min(1, (now - startTime) / duration);
                var eased = 1 - Math.pow(1 - t, 3);
                write(t < 1 ? String(Math.round(parseCount(finalText) * eased)) : finalText);
                if (t < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        };

        // Our own writes are ignored; any other change is a (new) value from Vercount.
        new MutationObserver(function () {
            var text = counter.textContent;
            if (text === lastWritten) return;
            if (parseCount(text)) finalText = text;
            run();
        }).observe(counter, { childList: true, characterData: true, subtree: true });

        if (parseCount(counter.textContent)) finalText = counter.textContent;

        var counterObserver = new IntersectionObserver(function (entries) {
            if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
            counterObserver.disconnect();
            seen = true;
            run();
        });
        counterObserver.observe(counter);
    }
})();

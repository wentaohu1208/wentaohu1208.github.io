/**
 * Day / night theme toggle.
 *
 * The theme lives on <html data-theme>, which the inline script in the page
 * head sets before first paint (saved choice, else the system setting). This
 * file wires the navbar button, remembers an explicit choice, keeps following
 * the system setting until then, and animates the switch: the new theme grows
 * as a circle from the button where View Transitions exist; elsewhere, and
 * under prefers-reduced-motion, it switches instantly.
 */
(function () {
    'use strict';

    var root = document.documentElement;
    var STORAGE_KEY = 'theme';
    var META_COLOR = { light: '#f8f9fa', dark: '#0f1216' };
    var button = document.getElementById('theme-toggle');
    var media = function (query) { return window.matchMedia ? window.matchMedia(query) : null; };
    var systemDark = media('(prefers-color-scheme: dark)');
    var reducedMotion = media('(prefers-reduced-motion: reduce)');

    function current() {
        return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function savedChoice() {
        try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
    }

    function saveChoice(theme) {
        // Private browsing can refuse storage; the switch still applies to this page.
        try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) { /* not persisted */ }
    }

    function apply(theme) {
        root.setAttribute('data-theme', theme);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', META_COLOR[theme]);
        if (!button) return;
        var label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
        button.setAttribute('aria-label', label);
        button.setAttribute('title', label);
    }

    // Id of the reveal now playing (0 when idle). A second click would skip it
    // mid-way and jump, so clicks wait until it ends; each reveal only unlocks
    // itself, and its timeout guarantees the button never stays locked.
    var animating = 0;
    var reveals = 0;

    function switchTo(theme, x, y) {
        if (!document.startViewTransition || (reducedMotion && reducedMotion.matches)) {
            apply(theme);
            return;
        }
        var id = ++reveals;
        var unlock = function () { if (animating === id) animating = 0; };
        animating = id;
        setTimeout(unlock, 1500);
        // Radius that reaches the farthest viewport corner from the button.
        var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        var transition = document.startViewTransition(function () { apply(theme); });
        transition.finished.then(unlock, unlock);
        transition.ready.then(function () {
            root.animate(
                { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
                { duration: 650, easing: 'cubic-bezier(.2, .7, .2, 1)', pseudoElement: '::view-transition-new(root)' }
            );
        }).catch(function () { /* transition skipped: the theme is applied anyway */ });
    }

    // Sync the button label and browser chrome colour with the head script's choice.
    apply(current());

    if (button) {
        button.addEventListener('click', function () {
            if (animating) return;
            var next = current() === 'dark' ? 'light' : 'dark';
            var rect = button.getBoundingClientRect();
            saveChoice(next);
            switchTo(next, rect.left + rect.width / 2, rect.top + rect.height / 2);
        });
    }

    // Until the visitor picks a theme, follow the system setting as it changes.
    if (systemDark) {
        var onSystemChange = function (event) {
            if (!savedChoice()) apply(event.matches ? 'dark' : 'light');
        };
        if (systemDark.addEventListener) systemDark.addEventListener('change', onSystemChange);
        else if (systemDark.addListener) systemDark.addListener(onSystemChange);
    }
})();

/**
 * Long author lists on phones: keep the first few authors, every bolded author
 * (the site owner) and the last author visible, and fold the rest behind a
 * "+N authors" toggle. The folding itself is scoped to narrow screens in
 * responsive.css, so the desktop list renders exactly as before.
 */
(function () {
    'use strict';

    var MIN_AUTHORS = 12;   // shorter lists are left alone
    var LEADING = 3;        // authors always shown at the start

    function collapse(list, index) {
        var authors = list.querySelectorAll('.pub-author');
        var count = authors.length;
        if (count < MIN_AUTHORS) return;

        var keep = Array.prototype.map.call(authors, function (author, i) {
            return i < LEADING || i === count - 1 || !!author.querySelector('strong');
        });

        var folded = 0;
        Array.prototype.forEach.call(authors, function (author, i) {
            if (keep[i]) return;
            author.classList.add('pub-author--extra');
            folded++;
            // One ellipsis marks the start of each folded run.
            if (i > 0 && keep[i - 1]) {
                var gap = document.createElement('span');
                gap.className = 'pub-author-gap';
                gap.setAttribute('aria-hidden', 'true');
                gap.textContent = '…, ';
                list.insertBefore(gap, author);
            }
        });
        if (!folded) return;

        if (!list.id) list.id = 'pub-authors-' + index;
        var label = '+' + folded + ' authors';
        var toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'pub-authors-toggle';
        toggle.setAttribute('aria-controls', list.id);
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = label;
        toggle.addEventListener('click', function () {
            var expanded = list.classList.toggle('is-expanded');
            toggle.setAttribute('aria-expanded', String(expanded));
            toggle.textContent = expanded ? 'show less' : label;
        });

        var last = authors[count - 1];
        last.parentNode.insertBefore(toggle, last.nextSibling);
        list.classList.add('is-collapsible');
    }

    Array.prototype.forEach.call(document.querySelectorAll('.pub-authors'), collapse);
})();

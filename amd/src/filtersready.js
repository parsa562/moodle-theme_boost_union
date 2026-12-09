// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

/**
 * Filter cards (core datafilter: question bank, participants and other lists): Moodle builds the
 * conditions in several steps after the page has loaded (one empty row, then none, then the real
 * ones, then their chosen values), so the card changed and the list under it jumped for 3
 * seconds. The theme keeps the rows hidden (a loading sign in their place) until Moodle's scripts
 * on the page have finished and the card has stopped changing, then marks the card ready and the
 * rows fade in, all of them together (the stylesheet shows them after 10 seconds anyway).
 *
 * The card's height then is kept in this browser: the next time, the template
 * salek_filter_space gives the card that height from the page's first drawing, so the list under
 * it starts where it ends. Until then (a first visit, a card that came later) the card keeps the
 * height it had at first, and moves to its own in one quick move once ready.
 *
 * Cards that come later (the quiz's "Add from the question bank" dialogue) are watched as they
 * come: they waited for the stylesheet's own time before (6 seconds then).
 *
 * @module     theme_boost_union/filtersready
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define([], function() {
    "use strict";

    // (The card has stopped changing when nothing in it changed for this long.)
    const QUIET = 250;
    const LIMIT = 6000;
    const CARD = '.filter-group[data-filterverb]';

    /**
     * Show the card's rows and keep its height for the next time.
     *
     * @param {HTMLElement} card
     */
    const ready = function(card) {
        // The loading layer fades out from where it is: not at all if it has gone already (after
        // the stylesheet's 10 seconds; salek-filters-out would flash it in full first otherwise).
        const layer = window.getComputedStyle(card, '::before');
        card.style.setProperty('--salek-filters-layer',
            layer.visibility === 'hidden' || layer.content === 'none' ? '0' : layer.opacity);
        const from = card.getBoundingClientRect().height;
        card.style.height = '';
        card.classList.remove('salek-filters-reserved');
        card.classList.add('salek-filters-ready');
        const to = card.getBoundingClientRect().height;
        // From the height it kept to its own in one quick move, as its rows fade in (a first
        // visit, or the rows changed since), its buttons at its foot meanwhile.
        if (from > 0 && Math.abs(to - from) >= 1 && card.animate &&
                !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            card.classList.add('salek-filters-reserved');
            const move = card.animate([{height: from + 'px'}, {height: to + 'px'}], {duration: 200, easing: 'ease-out'});
            move.onfinish = move.oncancel = function() {
                card.classList.remove('salek-filters-reserved');
            };
        }
        // (Counted as the template counts them: the content's cards.)
        const index = Array.from(document.querySelectorAll('#region-main ' + CARD)).indexOf(card);
        if (index < 0) {
            return;
        }
        try {
            window.localStorage.setItem('salek-filter-height:' + location.pathname + ':' + index,
                String(Math.round(to)));
        } catch (e) {
            // (No storage: the card only starts without its height the next time.)
        }
    };

    /**
     * Mark a card ready once Moodle's pending scripts are done and it has stopped changing.
     *
     * @param {HTMLElement} card
     */
    const watch = function(card) {
        if (card.salekFiltersWatched || card.classList.contains('salek-filters-ready')) {
            return;
        }
        card.salekFiltersWatched = true;
        // A card that came later (or not held by the template): the height it came with, the same,
        // until it is ready.
        const height = Math.round(card.getBoundingClientRect().height);
        if (!card.classList.contains('salek-filters-reserved') && height > 0) {
            card.style.height = height + 'px';
            card.classList.add('salek-filters-reserved');
        }
        const started = Date.now();
        let changed = Date.now();
        const observer = new MutationObserver(function() {
            changed = Date.now();
        });
        observer.observe(card, {childList: true, subtree: true, attributes: true, characterData: true});
        const check = function() {
            const pending = window.M && window.M.util && window.M.util.pending_js ? window.M.util.pending_js.length : 0;
            const late = Date.now() - started > LIMIT;
            if ((pending === 0 && Date.now() - changed >= QUIET) || late) {
                observer.disconnect();
                ready(card);
                return;
            }
            setTimeout(check, 50);
        };
        check();
    };

    /**
     * Watch the cards among elements added to the page.
     *
     * @param {MutationRecord[]} records
     */
    const added = function(records) {
        records.forEach(function(record) {
            record.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) {
                    return;
                }
                if (node.matches(CARD)) {
                    watch(node);
                } else if (node.getElementsByClassName('filter-group').length) {
                    node.querySelectorAll(CARD).forEach(watch);
                }
            });
        });
    };

    return {
        /**
         * Mark the filter cards of the page ready once Moodle's pending scripts are done and the
         * cards have stopped changing; the same for cards added later.
         */
        init: function() {
            document.querySelectorAll(CARD).forEach(watch);
            new MutationObserver(added).observe(document.body, {childList: true, subtree: true});
        }
    };
});

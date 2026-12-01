// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

/**
 * Phones, every page: the breadcrumb on one line, no name cut short, swiped sideways when it is
 * longer than the line (the stylesheet, _page-header.scss). Here: it is shown from its end, the
 * current page, and the sides with more get the classes for their fade (salek-crumbs-start,
 * salek-crumbs-end). On a wider screen it wraps as before: nothing to swipe, no class.
 *
 * @module     theme_boost_union/breadcrumbswipe
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define([], function() {
    "use strict";

    /**
     * The fades: where there is more to see.
     *
     * @param {HTMLElement} list
     */
    const mark = function(list) {
        const more = list.scrollWidth - list.clientWidth;
        // (From the start: 0 there in both directions, negative towards the end in RTL.)
        const done = Math.abs(list.scrollLeft);
        list.classList.toggle('salek-crumbs-start', more > 1 && done > 1);
        list.classList.toggle('salek-crumbs-end', more > 1 && done < more - 1);
    };

    /**
     * Show the end, the current page.
     *
     * @param {HTMLElement} list
     */
    const toEnd = function(list) {
        // (The theme's structure classes first: they change sizes.)
        if (window.salekStructureCheck) {
            window.salekStructureCheck();
        }
        if (list.scrollWidth > list.clientWidth) {
            const rtl = getComputedStyle(list).direction === 'rtl';
            list.scrollLeft = (rtl ? -1 : 1) * list.scrollWidth; // (Kept within the end.)
        }
        mark(list);
    };

    return {
        /**
         * Set up the page's breadcrumb.
         */
        init: function() {
            const list = document.querySelector('#page-header .breadcrumb');
            if (!list || !list.children.length) {
                return;
            }
            toEnd(list);
            list.addEventListener('scroll', function() {
                mark(list);
            }, {passive: true});
            let touched = false;
            list.addEventListener('pointerdown', function() {
                touched = true;
            }, {passive: true, once: true});

            // Again when the line's width changes (the phone turned) and when the site's fonts
            // have loaded (other widths of the names; not once a person has swiped it).
            let width = list.clientWidth;
            new ResizeObserver(function() {
                if (list.clientWidth !== width) {
                    width = list.clientWidth;
                    toEnd(list);
                }
            }).observe(list);
            if (document.fonts) {
                document.fonts.ready.then(function() {
                    if (touched) {
                        mark(list);
                    } else {
                        toEnd(list);
                    }
                    return null;
                }).catch(function() {
                    // (Shown already.)
                });
            }
        }
    };
});

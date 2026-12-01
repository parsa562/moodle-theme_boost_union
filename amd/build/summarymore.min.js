// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

/**
 * My courses, summary view: a long course summary shows its first lines (the stylesheet cuts it),
 * with "Show more" under it to open the rest in place and "Show less" to close it again. The
 * button is shown only for a summary longer than those lines, measured again when the list's
 * width changes (template block_myoverview/view-summary, rendered again for each filter or page).
 *
 * @module     theme_boost_union/summarymore
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define([], function() {
    "use strict";

    /**
     * Show the button of each summary that is longer than its cut, the fade only while it is cut.
     *
     * @param {HTMLElement} list
     */
    const measure = function(list) {
        // (The theme's structure classes first: they change sizes.)
        if (window.salekStructureCheck) {
            window.salekStructureCheck();
        }
        // (All measured first, then all changed: one layout for the list, not one per course. The
        // cut's height is the stylesheet's, whatever the classes set here.)
        const found = [];
        list.querySelectorAll('.salek-summary-toggle').forEach(function(button) {
            const text = document.getElementById(button.getAttribute('aria-controls'));
            if (!text) {
                return;
            }
            const open = button.getAttribute('aria-expanded') === 'true';
            found.push({button: button, text: text, open: open,
                long: open || text.scrollHeight > text.clientHeight + 1});
        });
        found.forEach(function(item) {
            item.button.hidden = !item.long;
            item.text.classList.toggle('salek-summary-cut', item.long && !item.open);
        });
    };

    return {
        /**
         * Set up the summaries of one rendered list.
         *
         * @param {String} uniqid The list's id (data-salek-summaries in the template).
         */
        init: function(uniqid) {
            const list = document.querySelector('[data-salek-summaries="' + CSS.escape(uniqid) + '"]');
            if (!list) {
                return;
            }

            list.addEventListener('click', function(e) {
                const button = e.target.closest('.salek-summary-toggle');
                const text = button && document.getElementById(button.getAttribute('aria-controls'));
                if (!text) {
                    return;
                }
                const open = button.getAttribute('aria-expanded') !== 'true';
                button.setAttribute('aria-expanded', open ? 'true' : 'false');
                text.classList.toggle('salek-summary-open', open);
                text.classList.toggle('salek-summary-cut', !open);
            });

            measure(list);

            // Again when the lines change: another width, the site's fonts loaded.
            let width = list.clientWidth;
            new ResizeObserver(function() {
                if (list.clientWidth !== width) {
                    width = list.clientWidth;
                    measure(list);
                }
            }).observe(list);
            if (document.fonts) {
                document.fonts.ready.then(function() {
                    measure(list);
                    return null;
                }).catch(function() {
                    // (Measured already.)
                });
            }
        }
    };
});

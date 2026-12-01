// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

/**
 * Question bank: while Moodle loads the questions again (a sort, another page, the filters), the
 * page stays as it was, the list faded under Moodle's loading icon.
 *
 * Moodle empties the questions' container for that time, and the theme's top card (title,
 * category, main buttons) is in it: the card fell to its tab button, the filters card moved up
 * over it, the list was gone and the page jumped up to a short one. The parts are put back,
 * inert, until Moodle replaces the container with the new one.
 *
 * @module     theme_boost_union/questionbankreload
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define([], function() {
    "use strict";

    /**
     * Keep a container's parts when Moodle empties it to load the questions.
     *
     * @param {HTMLElement} container The questions' container (#questionscontainer).
     */
    const watch = function(container) {
        let parts = [];
        const remember = function() {
            parts = Array.prototype.filter.call(container.children, (child) => !child.classList.contains('loading-icon'));
        };
        remember();

        const observer = new MutationObserver(function() {
            if (!container.isConnected) {
                observer.disconnect();
                return;
            }
            if (container.classList.contains('salek-qb-loading')) {
                return;
            }
            if (parts.length && parts.every((part) => part.parentElement !== container)) {
                // Emptied: the parts back, before Moodle's loading icon.
                container.classList.add('salek-qb-loading');
                parts.forEach((part) => {
                    part.inert = true;
                });
                container.prepend(...parts);
            } else {
                remember();
            }
        });
        observer.observe(container, {childList: true});
    };

    return {
        /**
         * Watch the question bank's questions.
         */
        init: function() {
            const container = document.getElementById('questionscontainer');
            if (!container || !container.parentElement) {
                return;
            }
            watch(container);

            // Moodle puts a new container in place of the old one once the questions are loaded.
            new MutationObserver(function(records) {
                records.forEach((record) => record.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE && node.id === 'questionscontainer') {
                        watch(node);
                    }
                }));
            }).observe(container.parentElement, {childList: true});
        }
    };
});

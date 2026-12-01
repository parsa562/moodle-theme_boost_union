// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

/**
 * Question preview: "Expand all" and "Collapse all" open and close all four boxes under the
 * question, as they stand under that link in the theme's design. Moodle's link belongs to the
 * options form and only opens its two boxes ("Preview options", "Display options"); "Comments"
 * and "Technical information" are parts of their own. Their own toggles are clicked, so they
 * behave as when a person opens them (the comments are loaded, the technical information's state
 * is kept).
 *
 * @module     theme_boost_union/previewexpandall
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define([], function() {
    "use strict";

    /**
     * Open or close the boxes outside the form.
     *
     * @param {Boolean} open
     */
    const sync = function(open) {
        // Comments (a Bootstrap collapse).
        const comments = document.querySelector('#region-main a[aria-controls="commentcollapse"]');
        if (comments && (comments.getAttribute('aria-expanded') === 'true') !== open) {
            comments.click();
        }

        // Technical information (Moodle's collapsible region: .collapsed while closed).
        const techinfo = document.getElementById('techinfo');
        const caption = techinfo && techinfo.querySelector('#techinfo_caption > a');
        if (caption && techinfo.classList.contains('collapsed') === open) {
            caption.click();
        }
    };

    return {
        /**
         * Follow the clicks on the form's "Expand all" / "Collapse all".
         */
        init: function() {
            document.addEventListener('click', function(e) {
                const link = e.target.closest('#region-main .collapsible-actions .collapseexpand');
                if (!link) {
                    return;
                }
                // (Read before Moodle turns it: "Expand all" is shown while it is collapsed.)
                const open = link.classList.contains('collapsed');
                setTimeout(function() {
                    sync(open);
                }, 0);
            }, true);
        }
    };
});

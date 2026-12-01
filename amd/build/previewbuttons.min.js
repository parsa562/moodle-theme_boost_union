// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

/**
 * Question preview: the buttons stay as they are while the page sends an answer. The theme hides
 * the buttons that can't be used now (disabled="disabled" as the page comes); Moodle disables all
 * of them while it sends, against a second click (core_question/question_engine), which emptied
 * the line until the next page came. Those hidden are marked hidden first, so they stay hidden
 * and the others stay, dimmed.
 *
 * @module     theme_boost_union/previewbuttons
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define([], function() {
    "use strict";

    return {
        /**
         * Follow the sending of the preview's form.
         */
        init: function() {
            document.addEventListener('submit', function(e) {
                const controls = e.target.querySelector && e.target.querySelector('#previewcontrols');
                if (!controls) {
                    return;
                }
                controls.querySelectorAll(':scope > input[type="submit"]:disabled').forEach(function(button) {
                    button.hidden = true;
                });
            }, true);
        }
    };
});

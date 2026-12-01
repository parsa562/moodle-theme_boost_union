// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

/**
 * Dropdown menus: the bars fixed at the window's bottom (the phone's bottom menu, Moodle's bar with
 * "Show 10" and the like) are not room for a menu. Bootstrap's menus only kept inside the window:
 * a menu opening near its bottom went under those bars (a course's menu on My courses, "More"
 * among the tabs). Bootstrap's placement (Popper) now keeps clear of them, and opens such a menu
 * upwards when there is more room above.
 *
 * @module     theme_boost_union/dropdownroom
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define(['theme_boost/bootstrap/dropdown'], function(Dropdown) {
    "use strict";

    const BARS = '.boost-union-bottom-menu, #sticky-footer.stickyfooter';

    /**
     * How much of the window's bottom the fixed bars cover now.
     *
     * @return {Number} px
     */
    const coveredBottom = function() {
        const rects = Array.prototype.filter.call(document.querySelectorAll(BARS), function(bar) {
            const style = getComputedStyle(bar);
            return style.position === 'fixed' && style.display !== 'none' && style.visibility !== 'hidden';
        }).map((bar) => bar.getBoundingClientRect()).filter((rect) => rect.height > 0);

        // From the window's bottom up: a bar at the bottom, a bar standing on it (Moodle's bar on
        // the phone's menu). A bar moved out of the window (Moodle hides its bar while scrolling
        // down on phones) covers nothing.
        rects.sort((a, b) => b.bottom - a.bottom);
        let top = window.innerHeight;
        rects.forEach(function(rect) {
            if (rect.bottom >= top - 1 && rect.top < top) {
                top = rect.top;
            }
        });
        return Math.max(0, Math.round(window.innerHeight - top));
    };

    return {
        /**
         * Keep the dropdown menus clear of the bars at the window's bottom.
         */
        init: function() {
            const Bootstrap = Dropdown && (Dropdown.default || Dropdown);
            const proto = Bootstrap && Bootstrap.prototype;
            if (!proto || typeof proto._getPopperConfig !== 'function' || proto._salekRoom) {
                return;
            }
            proto._salekRoom = true;

            // Bootstrap's final placement settings of a menu (after its own and the menu's settings,
            // as Moodle's action menus give theirs): the covered bottom added.
            const original = proto._getPopperConfig;
            proto._getPopperConfig = function() {
                const config = original.apply(this, arguments);
                const bottom = coveredBottom();
                if (!bottom || !config) {
                    return config;
                }
                const padding = {top: 0, right: 0, bottom: bottom, left: 0};
                const modifiers = (config.modifiers || []).map(function(modifier) {
                    if (modifier.name === 'preventOverflow') {
                        return Object.assign({}, modifier, {options: Object.assign({}, modifier.options, {padding: padding})});
                    }
                    return modifier;
                });
                modifiers.push({name: 'flip', options: {padding: padding}});
                return Object.assign({}, config, {modifiers: modifiers});
            };
        }
    };
});

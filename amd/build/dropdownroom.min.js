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
 * upwards when there is more room above. A menu stays where it opened while the page scrolls.
 *
 * Popovers (the "?" help texts): Moodle opens them beside the icon, at its end. On phones there is
 * no room there: the text went past the screen's side (cut off in Persian, the page made wider in
 * English). Where there is no room beside the icon, it opens below it (above, if there is more
 * room there), inside the screen. Only measured when a popover opens.
 *
 * @module     theme_boost_union/dropdownroom
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define(['theme_boost/bootstrap/dropdown', 'theme_boost/bootstrap/popover'], function(Dropdown, Popover) {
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

    /**
     * Popovers: below their icon where there is no room beside it.
     */
    const popoverRoom = function() {
        const Bootstrap = Popover && (Popover.default || Popover);
        const proto = Bootstrap && Bootstrap.prototype;
        if (!proto || typeof proto._getPopperConfig !== 'function' || Object.prototype.hasOwnProperty.call(proto, '_salekRoom')) {
            return;
        }
        proto._salekRoom = true;

        const original = proto._getPopperConfig;
        proto._getPopperConfig = function(attachment) {
            const config = original.apply(this, arguments);
            const side = config && config.placement;
            if (side !== 'right' && side !== 'left' && side !== 'end' && side !== 'start') {
                return config;
            }
            // The room beside the icon, on the side it opens (start/end turned by the reading
            // direction), against the popover's width (8px clear of the screen's edge).
            const rtl = document.documentElement.dir === 'rtl';
            const right = side === 'right' || (side === 'end' && !rtl) || (side === 'start' && rtl);
            const icon = this._element.getBoundingClientRect();
            const room = right ? document.documentElement.clientWidth - icon.right : icon.left;
            const width = this.tip ? this.tip.offsetWidth : 300;
            if (room >= width + 16) {
                return config;
            }
            const modifiers = (config.modifiers || []).map(function(modifier) {
                if (modifier.name === 'flip') {
                    return Object.assign({}, modifier, {options: Object.assign({}, modifier.options, {fallbackPlacements: ['top']})});
                }
                if (modifier.name === 'preventOverflow') {
                    return Object.assign({}, modifier, {options: Object.assign({}, modifier.options, {padding: 8})});
                }
                return modifier;
            });
            return Object.assign({}, config, {placement: 'bottom', modifiers: modifiers});
        };
    };

    return {
        /**
         * Keep the dropdown menus clear of the bars at the window's bottom; popovers inside the
         * screen.
         */
        init: function() {
            popoverRoom();

            const Bootstrap = Dropdown && (Dropdown.default || Dropdown);
            const proto = Bootstrap && Bootstrap.prototype;
            if (!proto || typeof proto._getPopperConfig !== 'function' || proto._salekRoom) {
                return;
            }
            proto._salekRoom = true;

            // Bootstrap's final placement settings of a menu (after its own and the menu's settings,
            // as Moodle's action menus give theirs): the covered bottom added; 8px clear of the
            // screen's sides. A menu too wide for its place is moved in (as far as needed), not
            // turned to the button's other end: Popper turned it only once there was room below too,
            // so an open menu jumped sideways while the page scrolled ("More" on phones).
            const original = proto._getPopperConfig;
            proto._getPopperConfig = function() {
                const config = original.apply(this, arguments);
                if (!config) {
                    return config;
                }
                const bottom = coveredBottom();
                const padding = {top: 0, right: 8, bottom: bottom, left: 8};
                let found = false;
                const modifiers = (config.modifiers || []).map(function(modifier) {
                    if (modifier.name === 'preventOverflow') {
                        found = true;
                        return Object.assign({}, modifier, {options: Object.assign({}, modifier.options, {padding: padding})});
                    }
                    return modifier;
                });
                if (!found) {
                    modifiers.push({name: 'preventOverflow', options: {padding: padding}});
                }
                modifiers.push({name: 'flip', options: {padding: {top: 0, right: 0, bottom: bottom, left: 0}, flipVariations: false}});
                return Object.assign({}, config, {modifiers: modifiers});
            };
        }
    };
});

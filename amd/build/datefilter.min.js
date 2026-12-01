// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

/**
 * Date fields of the filters (the question bank's "Time modified"): the dropdowns of Moodle's
 * forms (day, month, year, hour, minute, as on the course settings' start date) instead of the
 * browser's own date field, whose calendar the page cannot style.
 *
 * The dropdowns use the user's calendar, the type chosen in Moodle's settings (salek_calendar.php
 * gives its months, years and the length of each month). Moodle's field stays in the page, hidden,
 * with the value Moodle reads (a Gregorian "YYYY-MM-DDTHH:MM"), which the dropdowns write. If the
 * calendar cannot be loaded, Moodle's field stays as it is.
 *
 * @module     theme_boost_union/datefilter
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define([], function() {
    "use strict";

    const DAY = 86400000;
    const VALUE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

    let calendar = null;

    /**
     * The start (a day number) and length of every month of the calendar.
     *
     * @param {Object} data From salek_calendar.php.
     * @return {Object}
     */
    const prepare = function(data) {
        let day = Date.UTC(data.first[0], data.first[1] - 1, data.first[2]) / DAY;
        const years = data.lengths.map(function(row) {
            const months = [];
            for (let i = 0; i < row.length; i += 2) {
                const length = parseInt(row.substr(i, 2), 10);
                months.push({start: day, length: length});
                day += length;
            }
            return months;
        });
        return {data: data, years: years, first: years[0][0].start, last: day - 1};
    };

    /**
     * The user's calendar, loaded once per page.
     *
     * @return {Promise<Object>}
     */
    const load = function() {
        if (!calendar) {
            const url = M.cfg.wwwroot + '/theme/boost_union/salek_calendar.php?courseid=' + (M.cfg.courseId || '');
            calendar = fetch(url, {credentials: 'same-origin'})
                .then(function(response) {
                    return response.ok ? response.json() : Promise.reject(new Error(response.status));
                })
                .then(prepare);
            calendar.catch(function() {
                calendar = null;
            });
        }
        return calendar;
    };

    /**
     * A Gregorian value of Moodle's field as a date of the calendar.
     *
     * @param {Object} cal
     * @param {String} value "YYYY-MM-DDTHH:MM"
     * @return {Object} {year, month, day, hour, minute}
     */
    const toParts = function(cal, value) {
        let match = VALUE.exec(value || '');
        if (!match) {
            const now = new Date();
            match = [null, now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes()];
        }
        let day = Date.UTC(+match[1], match[2] - 1, +match[3]) / DAY;
        day = Math.min(Math.max(day, cal.first), cal.last);

        let low = 0;
        let high = cal.years.length - 1;
        while (low < high) {
            const middle = (low + high + 1) >> 1;
            if (cal.years[middle][0].start <= day) {
                low = middle;
            } else {
                high = middle - 1;
            }
        }
        const months = cal.years[low];
        let month = months.length - 1;
        while (months[month].start > day) {
            month--;
        }
        return {
            year: cal.data.minyear + low,
            month: month + 1,
            day: day - months[month].start + 1,
            hour: +match[4],
            minute: +match[5],
        };
    };

    /**
     * A date of the calendar as the Gregorian value of Moodle's field.
     *
     * @param {Object} cal
     * @param {Object} parts {year, month, day, hour, minute}
     * @return {String} "YYYY-MM-DDTHH:MM"
     */
    const toValue = function(cal, parts) {
        const month = cal.years[parts.year - cal.data.minyear][parts.month - 1];
        const date = new Date((month.start + Math.min(parts.day, month.length) - 1) * DAY);
        const pad = function(number) {
            return String(number).padStart(2, '0');
        };
        return String(date.getUTCFullYear()).padStart(4, '0') + '-' + pad(date.getUTCMonth() + 1) + '-' +
            pad(date.getUTCDate()) + 'T' + pad(parts.hour) + ':' + pad(parts.minute);
    };

    /**
     * A Gregorian value of Moodle's field as text in the calendar ("29 Esfand 1404 14:30").
     *
     * @param {Object} cal
     * @param {String} value "YYYY-MM-DDTHH:MM"
     * @return {String}
     */
    const format = function(cal, value) {
        const parts = toParts(cal, value);
        const date = cal.data.order.map(function(key) {
            return key === 'month' ? cal.data.months[parts.month - 1] : parts[key];
        });
        return date.join(' ') + ' ' + String(parts.hour).padStart(2, '0') + ':' + String(parts.minute).padStart(2, '0');
    };

    /**
     * Fill a dropdown with options.
     *
     * @param {HTMLSelectElement} select
     * @param {Array} options [value, text] pairs.
     * @param {Number} selected
     */
    const fill = function(select, options, selected) {
        select.replaceChildren.apply(select, options.map(function(option) {
            const element = new Option(option[1], option[0]);
            element.selected = option[0] === selected;
            return element;
        }));
    };

    /**
     * Numbers from first to last as options ("00" for the time).
     *
     * @param {Number} first
     * @param {Number} last
     * @param {Boolean} padded
     * @return {Array}
     */
    const range = function(first, last, padded) {
        const options = [];
        for (let i = first; i <= last; i++) {
            options.push([i, padded ? String(i).padStart(2, '0') : String(i)]);
        }
        return options;
    };

    /**
     * Put the dropdowns in place of one of Moodle's date fields.
     *
     * @param {Object} cal
     * @param {HTMLInputElement} input
     * @param {HTMLElement} root The condition's fields.
     */
    const build = function(cal, input, root) {
        const data = cal.data;
        const parts = toParts(cal, input.value);
        const label = document.querySelector('label[for="' + CSS.escape(input.id) + '"]');

        const fieldset = document.createElement('fieldset');
        fieldset.className = 'salek-datetime m-0 p-0 border-0';
        const legend = document.createElement('legend');
        legend.className = 'visually-hidden';
        legend.textContent = label ? label.textContent.trim() : (input.dataset.fieldTitle || '');
        const row = document.createElement('div');
        row.className = 'fdate_time_selector d-flex flex-wrap align-items-center row-gap-2 column-gap-3';
        fieldset.append(legend, row);

        // The order of the calendar's forms (day, month, year), then the time. Each dropdown with
        // its name beside it ("Day", "Hour"…), as the panel's "Match" beside its dropdown.
        const selects = {};
        data.order.concat(['hour', 'minute']).forEach(function(key) {
            const part = document.createElement('div');
            part.className = 'hstack gap-2';
            const name = document.createElement('label');
            name.className = 'my-0';
            name.htmlFor = input.id + '-' + key;
            name.textContent = data.labels[key];
            const select = document.createElement('select');
            select.className = 'form-select';
            select.id = input.id + '-' + key;
            select.dataset.salekPart = key;
            selects[key] = select;
            part.append(name, select);
            row.append(part);
        });

        const days = function() {
            return cal.years[parts.year - data.minyear][parts.month - 1].length;
        };
        fill(selects.year, range(data.minyear, data.minyear + cal.years.length - 1), parts.year);
        fill(selects.month, data.months.map(function(name, i) {
            return [i + 1, name];
        }), parts.month);
        fill(selects.day, range(1, days()), parts.day);
        fill(selects.hour, range(0, 23, true), parts.hour);
        fill(selects.minute, range(0, 59, true), parts.minute);

        row.addEventListener('change', function(e) {
            const key = e.target.dataset.salekPart;
            if (!key) {
                return;
            }
            parts[key] = parseInt(e.target.value, 10);
            if (key === 'year' || key === 'month') {
                // Only the days of the chosen month (Esfand has 29 or 30, February 28 or 29).
                parts.day = Math.min(parts.day, days());
                fill(selects.day, range(1, days()), parts.day);
            }
            root.querySelectorAll('select[data-salek-part]').forEach(function(select) {
                select.setCustomValidity('');
            });
            input.value = toValue(cal, parts);
            input.dispatchEvent(new Event('change', {bubbles: true}));
        });

        // Moodle reports a wrong range ("after" not before "before") on its own field, which is
        // hidden now: show the message on the dropdowns, with its dates in the user's calendar.
        input.addEventListener('invalid', function(e) {
            e.preventDefault();
            const first = row.querySelector('select');
            first.setCustomValidity(input.validationMessage.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/g, function(value) {
                return format(cal, value);
            }));
            first.reportValidity();
        });

        input.classList.add('d-none');
        input.after(fieldset);
    };

    return {
        /**
         * Use the dropdowns for the date fields of one filter condition.
         *
         * @param {String} uniqid The condition's id (data-salek-datetime in the template).
         */
        init: function(uniqid) {
            const root = document.querySelector('[data-salek-datetime="' + CSS.escape(uniqid) + '"]');
            if (!root) {
                return;
            }
            const inputs = Array.prototype.filter.call(root.querySelectorAll('input[type="datetime-local"]'), function(input) {
                return !input.dataset.salekDatetime;
            });
            if (!inputs.length) {
                return;
            }
            inputs.forEach(function(input) {
                input.dataset.salekDatetime = '1';
            });
            load().then(function(cal) {
                inputs.forEach(function(input) {
                    if (input.isConnected) {
                        build(cal, input, root);
                    }
                });
                return cal;
            }).catch(function() {
                // Moodle's own field stays.
            });
        }
    };
});

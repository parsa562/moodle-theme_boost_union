<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Salek: the calendar of the current user, for the date fields that Moodle draws in the page
 * (theme_boost_union/datefilter).
 *
 * The calendar is the one Moodle uses for this user on the page: a course's own calendar type,
 * otherwise the user's choice in their preferences, otherwise the site's. The page gets the names
 * of the months, the years and the length of every month, so that it can show the same
 * dropdowns as Moodle's forms and turn their date into a Gregorian one and back.
 *
 * @package    theme_boost_union
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

// Require config.
require(__DIR__ . '/../../config.php');

$courseid = optional_param('courseid', SITEID, PARAM_INT);

require_login(null, false);

// The course's own calendar type wins, as on the course's pages (\core_calendar\type_factory).
$type = null;
if ($courseid != SITEID) {
    $coursetype = $DB->get_field('course', 'calendartype', ['id' => $courseid]);
    if (!empty($coursetype)) {
        $type = $coursetype;
    }
}
$calendar = \core_calendar\type_factory::get_calendar_instance($type);

$minyear = $calendar->get_min_year();
$maxyear = $calendar->get_max_year();
$months = $calendar->get_months();

// The length of every month of every year, two digits each ("3131…"), from the first day of the
// first year on.
$lengths = [];
for ($year = $minyear; $year <= $maxyear; $year++) {
    $row = '';
    foreach (array_keys($months) as $month) {
        $row .= sprintf('%02d', $calendar->get_num_days_in_month($year, $month));
    }
    $lengths[] = $row;
}
$first = $calendar->convert_to_gregorian($minyear, array_key_first($months), 1);

$labels = [];
foreach (['day', 'month', 'year', 'hour', 'minute'] as $key) {
    $labels[$key] = get_string($key, 'form');
}

header('Content-Type: application/json; charset=utf-8');
echo json_encode([
    'order' => array_keys($calendar->get_date_order($minyear, $maxyear)),
    'months' => array_values($months),
    'minyear' => $minyear,
    'first' => [$first['year'], $first['month'], $first['day']],
    'lengths' => $lengths,
    'labels' => $labels,
], JSON_UNESCAPED_UNICODE);

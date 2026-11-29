# Salek theme: speed rules for the CSS

The Salek part of this theme (`scss/salek/*.scss`, `templates/salek_*.mustache`) was made fast in
November 2026. Chrome's `:has()` had made big pages several seconds slower: the question bank,
a course's permissions and course editing. Keep it fast. These rules apply to every change, even
a one-line fix.

## Rules

1. **No outer `:has()`.** Never style something inside or after an element through a `:has()`
   on that element. Examples: `A:has(B) C`, `A:has(B) > C`, `A:has(B) + C`, or `&:has(B) { .c { … } }`
   in SCSS. Do this instead:
   - Add the condition to the `conditions` table in `templates/salek_structure.mustache`:
     `['<elements>', [[':has(<condition>)', '<name>']]]`. The script sets the class
     `salek-has-<name>` on the matching elements while the page loads, and again when Moodle
     inserts content.
   - In the SCSS, write `#{salek-has(<name>, ids, classes, types)}` in place of the `:has(…)`.
     For `:not(:has(…))`, write `salek-has-not(…)`. The numbers are the weight of the heaviest
     selector that was inside the `:has()`, so the rule keeps its specificity. The helpers are in
     `scss/salek/_mixins.scss`.
   - If the part changes in place after the page has loaded (opens and closes, an attribute
     changes), also add it to the `changing` list in the same template.
   - Better still, when possible, use a selector with no condition at all (the condition's element
     is a parent or a previous sibling of the styled one), or a class set by the theme's own
     templates or renderers.
2. **Inside `:has()`, write classes as classes.** Write `:has(.x)`, never `:has([class~="x"])`.
   An attribute selector on `class` inside `:has()` makes every class change on the page check all
   `:has()` rules again; it made course editing 2.5 s slower. For classes that Boost or Boost Union
   `@extend` (`.btn`, `.btn-secondary`), write `:not(:not(.btn))` inside `:has()`. The SCSS compiler
   does not copy selectors inside `:not()`.
3. **No new `:has()` on common elements without a class of their own.** This means `a`, `div`,
   `span`, `li`, `tr`, `td`, `th`, `label`, `select`, `input`, `p`, `table`, headings and `*`.
   The browser checks such a rule on every such element of a big page. Use a class instead
   (rule 1). A `:has()` on a rare element with its own class, such as `.foo:has(> .bar)`, is
   acceptable but should stay rare.
4. **Outside `:has()`, extended classes keep the attribute form.** In a compound selector with
   other parts, a class that Boost or Boost Union extends (`.btn`, `.mb-3`, `.d-flex`,
   `.container-fluid`…) is written `[class~="x"]`. This is existing practice: it stops the
   compiler from copying the rule. Never use this form inside `:has()` (rule 2).
5. **Scripts that measure the page while it loads call `window.salekStructureCheck()` first**, as
   `templates/salek_table_sizer.mustache` does. The structure classes change sizes.
6. **Structure stays structure.** A structural condition is replaced only by the same structure,
   never by a list of page types or addresses. Pages nobody has tested must keep working.

## Check

The checks run on the developer machine, outside this repository:

```
cd /home/parsa/Projects/salek-moodle-dev
./perf/guard.sh          # after a change to scss/salek or the structure check (about 1 minute, with the rebuild)
./perf/guard.sh speed    # after a group of changes: also the 3 heaviest pages against the baseline (about 5 minutes)
```

Every line must say PASS. A FAIL line names the selectors to fix. The details are in
`perf/README.md`, section "Guard". The baseline is the state of 29 November 2026. Raising it
(more allowed outer conditions, higher counts) needs a measurement showing that the new rule
costs nothing.

---
key: epic-v1-2-0
title: [EPIC] v1.2.0 measured wave: corpus-first admission
labels: epic, measured
milestone: v1.2.0
---

# v1.2.0 measured wave

## Context

The rules in this milestone cannot be admitted by argument. Their detected form is common in legitimate code:
`arr.reverse()`, `arr.slice()`, `el.append()`, `process.env` through `require`. Whether a hit is a defect depends on
the code around it, so the only honest admission criterion is a measurement on real code.

## Method, fixed before any measurement

- Corpus: three to five small OSS repositories cloned at a pinned commit, spread by stack, plus this package's own
  source once it exists.
- Per candidate: prototype the pattern as a `.grit` file in a scratch directory, run it over the corpus with
  `biome lint --reporter=json`, and record hits per file and hits per 1,000 lines.
- Classify ten hits by hand as true positive, false positive or debatable.
- Threshold: at most three hits per file and five per 1,000 lines, and a real share of at least 70 percent over every
  hit classified (all of them when fewer than ten, ten when there are ten or more). A candidate that fails stays in
  this pool; it does not become an issue.
- A candidate with zero hits is `unmeasured`, not excluded: the corpus did not exercise it, which says nothing about
  false positives. Only a larger corpus decides it, and its pattern and fixture proof stay valid meanwhile.
- Evidence for each admitted candidate: `plan/evidence/<slug>.md` with the corpus shas, the command, the raw counts
  and the classifications, plus `plan/evidence/summary.tsv` and `plan/evidence/corpus.md`.

The first round ran against express, chalk, p-limit and slugify pinned at HEAD: 69 linted files, 7,864 lines,
`@biomejs/biome` 2.6.10. The original wording of the third threshold demanded ten classified hits, which no candidate
reached, so it forced `exclude` on candidates whose every hit was real. The rule above replaces it, and
`plan/evidence/corpus.md` records the defect and the replacement rather than hiding it.

## Admitted children

- `preferNumberCoercion` (`prefer-number-coercion`): 8 hits over 69 files, 1.0173 per 1,000 lines, 7 of 8 classified
  hits real. Issue 28, severity `warn`.
- `noArrayReverse` (`no-array-reverse`): 2 hits, 0.2543 per 1,000 lines, 2 of 2 classified hits real. Issue 29,
  severity `warn`.

## Candidate pools

- unicorn array and collection: `prefer-array-flat`, `prefer-array-slice`, `no-array-splice`,
  `no-array-concat-in-loop`, `no-unnecessary-slice-end`, `prefer-array-from-async`, `prefer-array-from-range`,
  `prefer-string-repeat`. Six of these were measured at zero hits and are `unmeasured`, not excluded;
  `prefer-array-from-async` hit once and that hit was a false positive, so it stays `exclude` until a corpus shows
  otherwise.
- unicorn DOM: `prefer-dom-node-append`, `prefer-dom-node-remove`, `prefer-dom-node-replace-children`,
  `prefer-dom-node-html-methods`. `prefer-dom-node-text-content` is `native-other-name` and never enters.
  `prefer-dom-node-dataset` sits at `excluded` with a doubtful reason and needs a re-examination first.
- promises: the fourteen `promise/*` gaps left after `paramNames` ships in v1.0.0.
- heuristics, admitted on a measured acceptance rate above 80 percent: `prefer-ternary`, `prefer-early-return`,
  `prefer-switch`, `prefer-simple-condition-first`, `prefer-simplified-conditions`, `prefer-combined-guards`,
  `prefer-logical-operator-over-ternary`, `elseif-without-else`, `bool-param-default`, `consistent-optional-chaining`,
  `consistent-conditional-object-spread`.

## Done when

Every admitted child carries its `plan/evidence/<slug>.md`, is merged with test and docs, and v1.2.0 is published with
provenance. Two children are admitted today, 28 and 29; the rest of the pools stay unmeasured until a larger corpus
decides them. A child issue appears here only with that evidence attached, never as a placeholder. This epic carries no
pull request.

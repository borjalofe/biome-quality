# no-useless-increment: closed as not expressible

Issue: [#22](https://github.com/borjalofe/biome-quality/issues/22) (parity `sonarjs/no-useless-increment`, milestone
v1.1.0). Branch: `issue/22-no-useless-increment`. Outcome: no rule. The concept moves to the `not-expressible` verdict
under ADR 0003.

## Specs

- S1. In scope: an assignment whose right side is a postfix `++` or `--` on the same target as the left side. The
  issue's examples are `index = index++`, `cursor = cursor--` and `this.total = this.total++`.
- S2. Out of scope: a standalone `index++;`, differing targets `index = other++;`, `index += 1`, `index = index + 1`
  and the prefix form `count = ++count`.
- S3. Span: the whole assignment expression; inside a `for` header the diagnostic lands on the header line.
- S4. Severity: `warn`, subject to the false-positive budget.
- S5. JavaScript only.
- S6. Evidence: `evidence/no-useless-increment/probe.md` with the shape probe and the corpus census.

## Tasks

- T1 fixtures byte-exact from the issue (positive 34 lines, negative 29 lines) - done, then reverted with the decision.
- T2 RED test with the four assertions from the issue - done and observed (`# tests 4 / # pass 0 / # fail 4`), then
  reverted.
- T3 shape probe against the pinned dialect - done, the shape is not expressible (S1 cannot be stated).
- T4 built-in coverage re-check on copies of the fixtures - done, Biome 2.6.10 reports nothing.
- T5 evidence, parity verdict, ADR, plan corrections - this commit.

## Log

- L1. User request: "mergeada, continúa" (the previous branch was merged; continue with the next issue of the wave).
- L2. The probe found that Biome 2.6.10's GritQL cannot compare two subtrees: no backreferences, no capturing groups,
  assignment snippets with a metavariable target match nothing, and the postfix update node is unreachable.
- L3. Corpus census over the twenty clones (1,992 files, 419,815 lines): zero same-target occurrences, eighteen
  differing-target statements, all deliberate. A text-only approximation would report eighteen false positives and no
  true positive.
- L4. The user chose to close #22 as not expressible, with the evidence, and continue with the next issue.
- L5. Deviation from the issue: no rule file, manifest entry, docs page, README rule row, fixture or test is added. The
  issue body keeps the specification; the closing comment carries the probe.

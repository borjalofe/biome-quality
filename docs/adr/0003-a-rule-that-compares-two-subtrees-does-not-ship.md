# ADR 0003: A rule that must compare two subtrees does not ship

Status: accepted
Date: 2026-12-12

## Context

`plan/parity-table.tsv` admits a concept as `gap` when "a syntax-only GritQL pattern can express it". That test was
applied to the concept's shape, not to the pattern language's primitives, and the two are not the same thing.

Issue #22 (`noUselessIncrement`, parity `sonarjs/no-useless-increment`) is the first case where they diverge. The
defect is `index = index++`: the assignment stores the value the postfix expression returned before the update, so the
target never moves. Deciding it needs both sides of the assignment to be the same expression, and in Biome 2.6.10's
GritQL there is no way to state that:

- an assignment snippet whose target is a metavariable compiles to a pattern that matches nothing, and one that spells
  the target out matches but says nothing about the other side;
- `` `$t++` `` loads and matches nothing, so the postfix operand is unreachable;
- the `js_*` node names for assignment, postfix and update expressions fail the plugin load, and the unprefixed ones
  match nothing, so neither the target field nor the operand is reachable either;
- the remaining anchor, a full-match regex over the statement text, cannot repeat a capture: the engine is the Rust
  `regex` crate and reports `backreferences are not supported`, while any capturing group is itself a plugin error
  (`regex pattern matched 1 variables, but expected 0`).

The repeated-metavariable unification that carries `$operand || $operand` in `noDuplicateLogicalOperands` (issue #15)
only works on node kinds this dialect exposes; assignment and postfix update are not among them.

The measurement is in [`evidence/no-useless-increment/probe.md`](../../evidence/no-useless-increment/probe.md), which
also records the corpus census: zero occurrences of the same-target shape in 1,992 files and 419,815 lines, and
eighteen differing-target statements, all deliberate, that any text-only approximation would report.

## Decision

A concept whose detection requires two syntactic positions to hold the same text is not admitted, however clean its
shape looks on paper:

- `plan/parity-table.tsv` gains the verdict `not-expressible` for it, with the probe that established the limit as
  evidence. It is not `out-of-reach` (which means the plugin does not receive the information the rule needs) and it is
  not `excluded` (a policy call); the rule is decidable from the file, the language cannot state the test.
- The entry leaves `plan/gap-inventory.md` and `plan/gap-inventory.tsv`, so it is not picked again as a candidate for a
  later release.
- The issue closes without a rule file, manifest entry, docs page, README row, fixture or test. The issue body keeps
  the original specification; the comment on it carries the probe and the deviation.
- The screening happens before an issue exists: the next planning pass probes the pattern shape against the pinned
  dialect, not only the concept against the parity table.

## Consequences

- v1.1.0 ships fourteen rules instead of fifteen. The other `gap` verdicts are not re-probed now; each rule issue
  already runs the equivalent check as its first work unit and closes the same way when the shape turns out to be
  inexpressible.
- Equality between two positions is a recurring need (`no-useless-increment`, `no-self-compare`,
  `no-duplicate-condition`, `use-isnan` style rules). This verdict is the screening rule for all of them until Biome's
  dialect grows subtree comparison or regex backreferences.
- A text-only approximation is the tempting workaround here and it is refused on measurement, not on taste: the census
  gives it eighteen false positives and no true positive, which is the same budget that demoted two earlier rules to
  `info`.
- The dialect limits now recorded (no backreferences, no capturing groups, inert assignment and postfix snippets, no
  `js_*` assignment nodes) are cheaper to state once than to rediscover per issue.

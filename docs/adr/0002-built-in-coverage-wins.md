# ADR 0002: A built-in rule that reports the same spans disqualifies a parity rule

Status: accepted
Date: 2026-12-11

## Context

The backlog was selected from `plan/parity-table.tsv`, where a `gap` verdict means "syntax-only expressible and not
covered by a Biome lint rule or assist action". Those verdicts were produced by concept search against the description
of 723 Biome rules, which is a match on intent, not on behaviour.

Issue #9 (`noExportsAssign`, parity `n/no-exports-assign`) is the first case where that search was wrong. Its first
work unit re-checked the pinned inventory with `biome lint --profile-rules`, as every rule issue requires, and found
that Biome 2.6.10 already ships `lint/suspicious/noGlobalAssign`, enabled by the default preset:

- it reports the three spans the issue lists, on the same lines;
- it also reports every compound form the issue puts in scope (`+=`, `-=`, `*=`, `||=`, `&&=`, `??=`), plus the plain
  rebind;
- it stays silent on a `module.exports` member write, which the issue also requires;
- it resolves scope, so a local parameter named `exports` is not reported, which the planned name-based GritQL pattern
  cannot do: it matched that file twice.

A GritQL rule for the same concept would add a diagnostic next to an existing `error` for every consumer who keeps the
default preset, and would add false positives those consumers do not have today. Its only unique configuration is
`preset: none`, where the built-in is switched off.

## Decision

A rule is dropped from the backlog when a built-in rule of the pinned Biome reports the same spans:

- The check is the one every rule issue already runs: `biome lint --profile-rules` over the issue's own positive
  fixture with the default preset, before the rule file exists.
- If a built-in reports one or more of the specified spans, those spans leave `## Scope`; if none remain, the rule does
  not ship, the issue closes with the measurement, and no rule file, manifest entry, docs page or README row is added.
- The measurement is committed as evidence under `evidence/<slug>/`, the `plan/parity-table.tsv` verdict changes from
  `gap` to `covered` with the covering rule named, and the entry leaves `plan/gap-inventory.md`.
- The issue comment carries the raw diagnostics and the deviation; the issue body keeps the original specification, so
  the trace shows what was promised next to what was measured.

Redundancy is judged on behaviour, not on category: `noGlobalAssign` is a generic "do not assign to a global" rule and
the backlog entry is a CommonJS-surface rule, but they report the same statements at the same positions, and the generic
one scopes correctly.

## Consequences

- v1.0.0 ships eleven rules instead of twelve. The remaining `gap` verdicts are not re-measured now; each later rule
  issue repeats this check as its first work unit and closes the same way if a built-in covers it.
- A rule that duplicates a built-in is treated as a defect, not as a smaller feature: two diagnostics for one mistake
  train consumers to ignore both.
- The parity table is a map of intent. Its `covered` and `gap` verdicts are hypotheses until the profile run over a
  positive fixture confirms them, and `plan/02-scope.md` records the correction where the rule list lives.

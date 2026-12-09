# Manifest digest record

## Current digest, milestones bound

```
20e917873e3c9d65579771d19c41e1f1ffdb6fac77be07f5a845f895b3018779
```

Confirmed twice: `python3 plan/build-manifest.py` and the publisher's own
`publish_issues.py --print-digest` return the same value over `plan/manifest.json`.

Scope of the digest: `schema_version`, `repository` and the thirty-two `objects` entries, with the `approval`
block excluded. Any change to a body, a title, a label or a bound milestone changes it.

## State

- Repository `borjalofe/biome-quality`: public, empty (no commits, no default branch, no license file yet).
- Milestones created and bound in `plan/milestones.json`: `1` = v1.0.0, `2` = v1.1.0, `3` = v1.2.0.
- Thirty-two objects: thirteen in v1.0.0 (epic plus twelve rules), sixteen in v1.1.0 (epic plus fifteen rules),
  three in v1.2.0 (epic plus the two rules that passed the corpus measurement).
- Object order, which fixes issue numbering on publication. Each milestone contributes its epic first, then its
  own rules:
  1. epic-v1-0-0
  2. to 13: the twelve v1.0.0 rules, `no-equals-in-for-termination` to `param-names`
  14. epic-v1-1-0
  15. to 29: the fifteen v1.1.0 rules, `no-duplicate-logical-operands` to `require-child-process-timeout`
  30. epic-v1-2-0
  31. prefer-number-coercion
  32. no-array-reverse
- Structural validation: the publisher accepts `schema_version`, `repository` and all thirty-two objects and stops at
  its approval gate (exit 3), which is the expected state without an approval block.

## Superseded

- `bbc20cde76540d42d988b333b0420fb64b66744d6f67f658d7c6c1c724cefe4b`: draft digest, every milestone `null`.
- `bcdfe99394755e419e53b5d352d922586c2fde23f330b8fe5b41460ad9d93716`: before the v1.1.0 DOM candidate correction.
- `a019b67563dfa5be9bf5d08fdaca25db844741270353d48658f0d1dc65717229`: before the fifteen Band A issues existed.
- `c6a43787253919551f266dd0d42b29aca295965a3911916f36a0dd6340c296f0`: before the measured-phase children.
- `59b03225a9b9a1f1ea8df0d06e365968388f4ff0c64247ac44c2f3cec5c2a649`: before the v1.2.0 epic recorded its two
  admitted children.

None of the five may be approved.

## Publication

Requires an approval block in `plan/manifest.json`:

```json
{"decision": "approved", "repository": "borjalofe/biome-quality", "draft_digest": "20e917873e3c9d65579771d19c41e1f1ffdb6fac77be07f5a845f895b3018779"}
```

then

```
python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest plan/manifest.json --receipts plan/receipts.json
```

Exit 0 means every object is confirmed on the host. Exit 6 means a partial run: receipts are preserved and
`--reconcile` re-checks the host before any retry. Exit 4 would mean the host repository is not ready, which is the
expected outcome while the repository has no default branch.

## Published

Approved by the human and published with `--manifest plan/manifest.json --receipts plan/receipts.json`:
exit 0, 32 of 32 objects `created`, verified against the host afterwards (32 issues, milestones 13 / 16 / 3).

Host numbering equal to the object order above: epics at 1, 14 and 30; rules at 2 to 13, 15 to 29, 31 and 32.

`plan/receipts.json` is authoritative from here on. The approved drafts under `plan/issues/` keep the
`TBD at publication` placeholder on purpose: they are the artifact the digest covers, and rewriting them would
describe a manifest that was never approved. The deferred number fields were completed in the published bodies
instead, where `Closes #<n>`, `issue/<n>-<slug>` and the trace JSON now carry each issue's integer.

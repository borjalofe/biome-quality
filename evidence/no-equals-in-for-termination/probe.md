# Probe: noEqualsInForTermination

Recorded on 2026-12-09 from the repository root at commit `7538f1a` (rule) on top of `e014016` (scaffold),
branch `issue/2-no-equals-in-for-termination`. Every block below is pasted from a command run in this
repository at that state; the exit code follows each block. Node is v22.23.2, npm 10.9.8, Biome 2.6.10
(`npx biome --version` prints `Version: 2.6.10`).

The RED section was re-run for this record: `rules/no-equals-in-for-termination.grit` was moved out of the
worktree, the focused test was run against the absent rule, and the file was moved back. Its sha256 after the
restore matches the value before the move:
`d24ef39576437ae7edcfb4f86d95deb536fc7ed8a9b87dd7489d577f88b56572`.

## Configuration in use

`biome-manifest.json`, the public rule keys:

```json
{
  "version": 1,
  "plugins": {
    "rules": [
      {
        "noEqualsInForTermination": "./rules/no-equals-in-for-termination.grit"
      }
    ]
  }
}
```

Root `biome.json`, which enables the rule by package name (and is also the config the `biome lint` commands
below resolve):

```json
{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
  "plugins": ["biome-quality/noEqualsInForTermination"],
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "linter": {
    "enabled": true
  }
}
```

`test/fixtures/no-equals-in-for-termination/biome.json`, the fixture-local config:

```json
{
	"$schema": "../../../node_modules/@biomejs/biome/configuration_schema.json",
	"root": false,
	"plugins": ["biome-quality/noEqualsInForTermination"],
	"linter": {
		"rules": {
			"preset": "none"
		}
	}
}
```

## 1. RED: the rule file is absent

```sh
mv rules/no-equals-in-for-termination.grit /tmp/rule.grit.away
node --test test/rules/no-equals-in-for-termination.test.js
```

```console
TAP version 13
# Subtest: the positive fixture reports exactly 5 diagnostics
not ok 1 - the positive fixture reports exactly 5 diagnostics
  ---
  duration_ms: 83.18529
  type: 'test'
  location: '/home/borjalofe/Pro/mygit/biome-quality/test/rules/no-equals-in-for-termination.test.js:9:1'
  failureType: 'testCodeFailure'
  error: |-
    expected 5 diagnostics, got 0:
    []
    
    0 !== 5
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 5
  actual: 0
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/borjalofe/Pro/mygit/biome-quality/test/rules/no-equals-in-for-termination.test.js:12:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: the 5 diagnostics land on lines 4, 13, 22, 31 and 40
not ok 2 - the 5 diagnostics land on lines 4, 13, 22, 31 and 40
  ---
  duration_ms: 77.370374
  type: 'test'
  location: '/home/borjalofe/Pro/mygit/biome-quality/test/rules/no-equals-in-for-termination.test.js:22:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + []
    - [
    -   4,
    -   13,
    -   22,
    -   31,
    -   40
    - ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 4
    1: 13
    2: 22
    3: 31
    4: 40
  actual:
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/borjalofe/Pro/mygit/biome-quality/test/rules/no-equals-in-for-termination.test.js:25:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: the negative fixture reports 0 diagnostics
not ok 3 - the negative fixture reports 0 diagnostics
  ---
  duration_ms: 72.98747
  type: 'test'
  location: '/home/borjalofe/Pro/mygit/biome-quality/test/rules/no-equals-in-for-termination.test.js:28:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly equal:
    
    1 !== 0
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 0
  actual: 1
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/borjalofe/Pro/mygit/biome-quality/test/rules/no-equals-in-for-termination.test.js:36:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: every reported diagnostic carries severity warn
not ok 4 - every reported diagnostic carries severity warn
  ---
  duration_ms: 71.269088
  type: 'test'
  location: '/home/borjalofe/Pro/mygit/biome-quality/test/rules/no-equals-in-for-termination.test.js:39:1'
  failureType: 'testCodeFailure'
  error: 'the positive fixture must report diagnostics to assert on'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: true
  actual: false
  operator: '=='
  stack: |-
    TestContext.<anonymous> (file:///home/borjalofe/Pro/mygit/biome-quality/test/rules/no-equals-in-for-termination.test.js:42:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..4
# tests 4
# suites 0
# pass 0
# fail 4
# cancelled 0
# skipped 0
# todo 0
# duration_ms 417.770356
```

Exit code: 1. All four tests fail because `biome-manifest.json` still names
`rules/no-equals-in-for-termination.grit`, which was moved aside for this run: the plugin does not load, so the
positive fixture reports `[]` and the negative run exits 1.

## 2. GREEN: the focused rule test

```sh
node --test test/rules/no-equals-in-for-termination.test.js
```

```console
TAP version 13
# Subtest: the positive fixture reports exactly 5 diagnostics
ok 1 - the positive fixture reports exactly 5 diagnostics
  ---
  duration_ms: 86.097702
  type: 'test'
  ...
# Subtest: the 5 diagnostics land on lines 4, 13, 22, 31 and 40
ok 2 - the 5 diagnostics land on lines 4, 13, 22, 31 and 40
  ---
  duration_ms: 82.665366
  type: 'test'
  ...
# Subtest: the negative fixture reports 0 diagnostics
ok 3 - the negative fixture reports 0 diagnostics
  ---
  duration_ms: 82.126476
  type: 'test'
  ...
# Subtest: every reported diagnostic carries severity warn
ok 4 - every reported diagnostic carries severity warn
  ---
  duration_ms: 95.039845
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 456.139544
```

Exit code: 0.

## 3. The full suite

```sh
npm test
```

```console

> biome-quality@0.1.0 test
> node --test 'test/**/*.test.js'

TAP version 13
# unknown format "uint8" ignored in schema at path "\#/properties/version"
# unknown format "uint8" ignored in schema at path "\#/properties/version"
# Subtest: biome-manifest.json validates against Biome's manifest schema
ok 1 - biome-manifest.json validates against Biome's manifest schema
  ---
  duration_ms: 83.543538
  type: 'test'
  ...
# Subtest: every manifest entry names an existing rule file and documentation page
ok 2 - every manifest entry names an existing rule file and documentation page
  ---
  duration_ms: 0.564409
  type: 'test'
  ...
# Subtest: the positive fixture reports exactly 5 diagnostics
ok 3 - the positive fixture reports exactly 5 diagnostics
  ---
  duration_ms: 95.264521
  type: 'test'
  ...
# Subtest: the 5 diagnostics land on lines 4, 13, 22, 31 and 40
ok 4 - the 5 diagnostics land on lines 4, 13, 22, 31 and 40
  ---
  duration_ms: 92.593716
  type: 'test'
  ...
# Subtest: the negative fixture reports 0 diagnostics
ok 5 - the negative fixture reports 0 diagnostics
  ---
  duration_ms: 82.267803
  type: 'test'
  ...
# Subtest: every reported diagnostic carries severity warn
ok 6 - every reported diagnostic carries severity warn
  ---
  duration_ms: 86.00678
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 460.248751
```

Exit code: 0.

## 4. The plugin resolves by package name

```sh
npx biome inspect plugins
```

```console
configuration ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  i The configuration enables 1 plugin rule.
  
  biome-quality
  
  - noEqualsInForTermination (listed directly)
  
```

Exit code: 0. One plugin rule, `noEqualsInForTermination (listed directly)`.

## 5. Positive fixture, plain lint

```sh
npx biome lint test/fixtures/no-equals-in-for-termination/positive.js
```

```console
test/fixtures/no-equals-in-for-termination/positive.js:4:23 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
    2 │ export function collectEven(limit) {
    3 │   const seen = [];
  > 4 │   for (let index = 0; index != limit; index += 2) {
      │                       ^^^^^^^^^^^^^^
    5 │     seen.push(index);
    6 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:13:28 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
    11 │ export function countdown(start) {
    12 │   const steps = [];
  > 13 │   for (let cursor = start; cursor !== 0; cursor -= 3) {
       │                            ^^^^^^^^^^^^
    14 │     steps.push(cursor);
    15 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:22:22 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! Equality in a `for` termination condition is false on entry unless the counter starts at the bound, so the body can be skipped silently.
  
    20 │ export function neverRuns() {
    21 │   const out = [];
  > 22 │   for (let slot = 0; slot == 10; slot++) {
       │                      ^^^^^^^^^^
    23 │     out.push(slot);
    24 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:31:26 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! Equality in a `for` termination condition is false on entry unless the counter starts at the bound, so the body can be skipped silently.
  
    29 │ export function strictCountdown(from, target) {
    30 │   const seen = [];
  > 31 │   for (let value = from; value === target; value -= 2) {
       │                          ^^^^^^^^^^^^^^^^
    32 │     seen.push(value);
    33 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:40:25 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
    38 │ export class Queue {
    39 │   drain() {
  > 40 │     for (let index = 0; index != this.size; index += 2) {
       │                         ^^^^^^^^^^^^^^^^^^
    41 │       this.pop();
    42 │     }
  

Checked 1 file in 9ms. No fixes applied.
Found 5 warnings.
```

Exit code: 0. Five warnings on lines 4, 13, 22, 31 and 40; every one carries the `plugin` category.

## 6. Positive fixture, warnings as errors

```sh
npx biome lint --error-on-warnings test/fixtures/no-equals-in-for-termination/positive.js
```

```console
test/fixtures/no-equals-in-for-termination/positive.js:4:23 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
    2 │ export function collectEven(limit) {
    3 │   const seen = [];
  > 4 │   for (let index = 0; index != limit; index += 2) {
      │                       ^^^^^^^^^^^^^^
    5 │     seen.push(index);
    6 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:13:28 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
    11 │ export function countdown(start) {
    12 │   const steps = [];
  > 13 │   for (let cursor = start; cursor !== 0; cursor -= 3) {
       │                            ^^^^^^^^^^^^
    14 │     steps.push(cursor);
    15 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:22:22 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! Equality in a `for` termination condition is false on entry unless the counter starts at the bound, so the body can be skipped silently.
  
    20 │ export function neverRuns() {
    21 │   const out = [];
  > 22 │   for (let slot = 0; slot == 10; slot++) {
       │                      ^^^^^^^^^^
    23 │     out.push(slot);
    24 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:31:26 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! Equality in a `for` termination condition is false on entry unless the counter starts at the bound, so the body can be skipped silently.
  
    29 │ export function strictCountdown(from, target) {
    30 │   const seen = [];
  > 31 │   for (let value = from; value === target; value -= 2) {
       │                          ^^^^^^^^^^^^^^^^
    32 │     seen.push(value);
    33 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:40:25 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
    38 │ export class Queue {
    39 │   drain() {
  > 40 │     for (let index = 0; index != this.size; index += 2) {
       │                         ^^^^^^^^^^^^^^^^^^
    41 │       this.pop();
    42 │     }
  

Checked 1 file in 10ms. No fixes applied.
Found 5 warnings.
lint ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  × Some warnings were emitted while running checks.
  
```

Exit code: 1. The same five diagnostics; the last block is the `Some warnings were emitted` failure.

## 7. Negative fixture, warnings as errors

```sh
npx biome lint --error-on-warnings test/fixtures/no-equals-in-for-termination/negative.js
```

```console
Checked 1 file in 8ms. No fixes applied.
```

Exit code: 0. No diagnostic on any of the five exempt shapes.

## 8. Only the plugin reports on the positive fixture

```sh
npx biome lint --profile-rules test/fixtures/no-equals-in-for-termination/positive.js
```

```console
test/fixtures/no-equals-in-for-termination/positive.js:4:23 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
    2 │ export function collectEven(limit) {
    3 │   const seen = [];
  > 4 │   for (let index = 0; index != limit; index += 2) {
      │                       ^^^^^^^^^^^^^^
    5 │     seen.push(index);
    6 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:13:28 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
    11 │ export function countdown(start) {
    12 │   const steps = [];
  > 13 │   for (let cursor = start; cursor !== 0; cursor -= 3) {
       │                            ^^^^^^^^^^^^
    14 │     steps.push(cursor);
    15 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:22:22 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! Equality in a `for` termination condition is false on entry unless the counter starts at the bound, so the body can be skipped silently.
  
    20 │ export function neverRuns() {
    21 │   const out = [];
  > 22 │   for (let slot = 0; slot == 10; slot++) {
       │                      ^^^^^^^^^^
    23 │     out.push(slot);
    24 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:31:26 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! Equality in a `for` termination condition is false on entry unless the counter starts at the bound, so the body can be skipped silently.
  
    29 │ export function strictCountdown(from, target) {
    30 │   const seen = [];
  > 31 │   for (let value = from; value === target; value -= 2) {
       │                          ^^^^^^^^^^^^^^^^
    32 │     seen.push(value);
    33 │   }
  

test/fixtures/no-equals-in-for-termination/positive.js:40:25 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
    38 │ export class Queue {
    39 │   drain() {
  > 40 │     for (let index = 0; index != this.size; index += 2) {
       │                         ^^^^^^^^^^^^^^^^^^
    41 │       this.pop();
    42 │     }
  

Checked 1 file in 10ms. No fixes applied.
Found 5 warnings.
Rule execution time (does not include any preprocessing)
  total       avg         min         max         count rule      
     2.470ms     2.470ms     2.470ms     2.470ms      1  plugin/biome-quality/noEqualsInForTermination
    28.263µs    28.263µs    28.263µs    28.263µs      1  correctness/noDuplicatePrivateClassMembers
     2.598µs    78.000ns    50.000ns   902.000ns     33  correctness/noTypeOnlyImportAttributes
```

Exit code: 0. The timing table names the plugin rule and two built-in rules that also ran:
`plugin/biome-quality/noEqualsInForTermination` (count 1), `correctness/noDuplicatePrivateClassMembers`
(count 1) and `correctness/noTypeOnlyImportAttributes` (count 33). Only the plugin entry corresponds to the
five diagnostics printed above, and each of them is labelled `plugin`, so no built-in rule reports line 4.

The same command with the JSON reporter attributes every diagnostic to the plugin category:

```sh
npx biome lint --reporter=json test/fixtures/no-equals-in-for-termination/positive.js
```

| Line | Category | Severity as printed |
| --- | --- | --- |
| 4 | `plugin` | warning |
| 13 | `plugin` | warning |
| 22 | `plugin` | warning |
| 31 | `plugin` | warning |
| 40 | `plugin` | warning |

Exit code: 0. `warnings: 5`, `errors: 0`, `infos: 0`; the `warning` spelling is the Rust enum serialised by
the reporter, the configured severity is `warn`.

## What did not reproduce

Nothing. All eight sections above ran and produced the exit codes shown (nine commands: section 8 runs the
profile and the JSON reporter). The only caveat is the RED section: it reproduces work unit 1's state by
moving the rule file aside, because at HEAD the file exists, and the sha256 above proves the restore.

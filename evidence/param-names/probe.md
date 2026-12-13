# Probe: `new Promise` executor parameter names in the Biome 2.6.10 GritQL dialect

Every shape below was run against scratch files with the plugin loaded through a `root: true` config and
`"linter": {"rules": {"preset": "none"}}`, so the only diagnostics were the probe rule's own. The scratch file that
each variant ran on is named in the table; `p1.js` is the positive fixture plus one conventional pair, `p2.js` holds a
single parameter, a function reference and named executors, `p3.ts`/`p5.ts`/`p6.ts` hold TypeScript forms, `p4.js` and
`p7.js` hold the out-of-scope arities.

## What has to be measured

The rule needs three things at once, and the dialect does not hand them over together:

1. the executor node, anchored on `new Promise(...)`;
2. the two parameter names, to decide whether the pair is `resolve`/`reject`;
3. the parameter list as the reported span, because the message names the names and the underline has to cover them.

## Executor binding

| Shape | Files | Hits | What it binds |
| --- | --- | --- | --- |
| `` `new Promise($executor)` `` | p1, p2, p4 | 13 | arrows, `function` expressions, named function expressions and a bare identifier (`new Promise(executor)`) |
| `` `new Promise($executor)` `` | p5.ts | 0 | nothing on `new Promise<void>(...)`: a type argument breaks this shape |
| `` `new Promise<$t>($executor)` `` | p8.ts | 2 | the same calls with a type argument, span over the arrow |
| `` `new Promise<$t, $executor>` `` | p8.ts | 0 | not a valid shape |
| `` `new Promise($args)` `` with `$args <: r"[\s\S]+"` | p8.ts | 0 | a regex constraint on an arrow argument does not match |

So the call anchor needs two spellings: with and without a type argument.

## Parameter list and parameter names

| Shape | Files | Hits | Span / notes |
| --- | --- | --- | --- |
| `` `($params) => $body` `` | p1, p2, p4 | 9 | span is the name list without its parentheses, `ok, fail`, `resolve`, `resolve, reject, extra`, `...args`, `{ ok, fail }`, `resolve, reject`: binds any arity, so arity is not implied |
| `` `($a, $b) => $body` `` | p1, p2, p4 | 5 | binds the two parameters as their own nodes (`ok`, `fail`), and matches nothing for three parameters, rest or destructured |
| `` `function ($params) { $body }` `` | p1 | 1 | the anonymous function expression only |
| `` `function $name($params) { $body }` `` | p1, p2 | 3 | anonymous and named function expressions; `$name` binds empty on the anonymous one |
| `` `($params): $ret => $body` `` | p5.ts | 1 | the TypeScript arrow with a return annotation, which the plain arrow shape does not match |
| `` `($a, $b) => $body` `` on p5.ts | p5.ts | 2 | plain and typed parameters; a typed parameter node reads `ok: (v: number) => void`, annotation included |
| `$params <: `($a, $b)`` | p5.ts | 0 | the parameter list node does not match a snippet pattern |
| `` `$a <: within `($params) => $anybody` `` | p1, p4, p5 | 7 | the parameter list comes back from the enclosing arrow, with the span over the parentheses and the exactly-two arity of `$a, $b` still enforced |
| `` `$a <: within `function $name2($params) { $body2 }` `` | p1, p2 | 3 | the same for the `function` branch |

The `within` rebinding is what makes the rule possible: individual parameters decide the names, and the enclosing
pattern hands back the list to span. Without it the choice is either a span over the first parameter only or a text
regex that has to count commas inside TypeScript annotations.

## The name decision

| Shape | Files | Hits | Notes |
| --- | --- | --- | --- |
| `$a <: r"^resolve$"`, `$b <: r"^reject$"` | p1, p2, p4, p5 | 2 | the conventional pairs only, so the rule reports the negation |
| `not and { ... }` | p1, p2, p4, p5 | 5 | identical to the `or` form below |
| `or { not $a <: r"^resolve$", not $b <: r"^reject$" }` | p1, p2, p4, p5 | 5 | the correct pair stays silent, and so does the annotated correct pair |
| `not $a <: or { r"^resolve$", r"^resolve\s*:[\s\S]*$" }` | p1, p2, p4, p5, p6, p7 | 7 | the same seven hits as the plain form; an annotated `(resolve: T, reject: U)` stays silent, an annotated `(ok: T, fail: U)` reports |
| `r"^resolve\s*\??\s*:[\s\S]*$"` | p1, p4 | load error | a `\??` inside the constraint fails the plugin load with exit 1 and two `error` diagnostics at line 0 |

Text regexes over the parameter list were measured too and are unusable: `r"^\(\s*[A-Za-z_$][\w$]*\s*,\s*[A-Za-z_$][\w$]*\s*\)$"`
reports 0 hits on the same files where `($params)` reports 9, so a full-match regex does not see the list text the way
the snippet node does.

## The shapes that must stay silent

| Case | File | Reported |
| --- | --- | --- |
| `new Promise((resolve) => resolve(1))` | p2.js | no |
| `new Promise(executor)` | p2.js | no |
| `new Promise(function executor(resolve, reject) { ... })` | p2.js | no |
| `new Promise((resolve, reject) => ...)` | p1.js | no |
| `new Promise((resolve: (v: void) => void, reject: (r?: unknown) => void) => ...)` | p6.ts | no |
| `new Promise(( resolve , reject ) => ...)` | p7.js | no |
| multi-line parameter list | p7.js | no |
| `new Promise((resolve, reject,) => ...)` | p7.js | no |
| `new Promise<void>((resolve, reject) => ...)` | p8.ts | no |
| `new Promise((resolve, reject, extra) => ...)` | p4.js | no (three parameters, out of scope) |
| `new Promise((...args) => ...)` | p4.js | no (rest, out of scope) |
| `new Promise(({ ok, fail }) => ...)` | p4.js | no (destructured, out of scope) |

## The shapes that must report

| Case | File | Span |
| --- | --- | --- |
| `new Promise((ok, fail) => ...)` | p1.js:2 | `ok, fail` |
| `new Promise(function (res, rej) { ... })` | p1.js:6 | `res, rej` |
| `new Promise((reject, resolve) => ...)` | p1.js:10 | `reject, resolve` |
| `new Promise(function executor(ok, fail) { ... })` | p2.js:7 | `ok, fail` |
| `new Promise((onDone, onFail) => ...)` | p4.js:14 | `onDone, onFail` |
| `new Promise((ok, fail) => ok(1))` | p9.js:1 | `ok, fail` |
| `new Promise(async (ok, fail) => ...)` | p9.js:3 | `ok, fail` |
| `new Promise((ok, fail): void => ...)` | p5.ts:13 | `ok, fail` |
| `new Promise((ok: (v: number) => void, fail: (r?: unknown) => void) => ...)` | p5.ts:7 | the whole typed list |
| `new Promise((resolveLater, rejectNow) => ...)` | p7.js:13 | `resolveLater, rejectNow` |

## Where the span lands

The parameter list node starts after the opening parenthesis and ends before the closing one, so the underline covers
the names and the comma between them and not the parentheses: `ok, fail` spans columns 28 to 36 on
`const first = new Promise((ok, fail) => {`, whose `(` sits at column 27. No shape in this dialect widens it to include
the parentheses, and the rule ships with the narrower span; the issue's "span is the executor parameter list" holds for
the names the message talks about.

## Loaded shape

Two call anchors, each with the same three-branch `or`: plain arrow, return-annotated arrow, `function` expression.
Each branch uses the `within` rebinding for the span and the `or` of two `not` name constraints for the decision. That
is `rules/param-names.grit`; the shipped rule was written after this matrix and its GREEN run is the confirmation.

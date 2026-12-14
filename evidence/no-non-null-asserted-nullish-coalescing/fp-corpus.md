# noNonNullAssertedNullishCoalescing: false-positive corpus

Issue #28, epic v1.1.0 T26. Budget declared before implementation in `plan/02-scope.md`: above 3 hits per file or above
5 hits per 1,000 lines the rule is excluded or kept at `info`; it never ships at `warn`.

## Corpus

| Part | Repositories | Files | Lines | Hits | Worst file | Per 1,000 lines |
| --- | --- | --- | --- | --- | --- | --- |
| Base corpus, the five pins in `evidence/corpus.md` | 5 | 127 | 37,513 | 0 | 0 | 0.000 |
| Supplement: TypeScript repositories from a quoted-phrase search | 10 | 24,533 | 4,830,257 | 16 | 4 | 0.003 |
| This package's own source | 1 | 84 | 2,799 | 5 | 5 | 1.787 |
| Total | 16 | 24,744 | 4,870,569 | 21 | 5 | 0.004 |

The base corpus was measured at its recorded pins, in `/tmp/b12/fp/corpus`, which still holds the five trees from
`evidence/corpus.md`; `git rev-parse HEAD` in each returns the pinned sha
(`ofetch d61b2fc`, `http-server af0ac3e`, `DOMPurify 64db587`, `supertest aff97e7`, `debug 6b2c5fb`). Per repository:

| Repository | Files | Lines | Hits | Worst file | Per 1,000 lines |
| --- | --- | --- | --- | --- | --- |
| `unjs/ofetch` | 19 | 1,461 | 0 | 0 | 0.000 |
| `http-party/http-server` | 52 | 3,937 | 0 | 0 | 0.000 |
| `cure53/DOMPurify` | 38 | 26,471 | 0 | 0 | 0.000 |
| `forwardemail/supertest` | 11 | 4,570 | 0 | 0 | 0.000 |
| `debug-js/debug` | 7 | 1,074 | 0 | 0 | 0.000 |

The five declared repositories yield nothing, including the mandatory TypeScript ESM slot: `ofetch` writes compact
TypeScript and uses no non-null assertions at all. Since a measurement of zero hits cannot test a budget, a supplement
was added with the same quoted-phrase method issue #26 used.

## Supplement

`gh search code '"! ??" language:TypeScript' --limit 60` returns files that contain the literal sequence, which a token
search does not: the token search returns millions of rows and is not evidence of frequency. Ten repositories from that
list were cloned at depth 1 under `/tmp/b28/fp/supp`, headers recorded here so the numbers stay attributable.

| Repository | Pinned commit | Files | Lines | Hits | Worst file | Per 1,000 lines |
| --- | --- | --- | --- | --- | --- | --- |
| `theatre-js/theatre` | `6ea82b938ea49609489f6377ded693ccc6ee8f5b` | 732 | 74,961 | 2 | 2 | 0.027 |
| `carbon-design-system/carbon-components-angular` | `5b93f0866e0372bf99a143a6a4385f54ead7a4d7` | 605 | 63,853 | 5 | 4 | 0.078 |
| `rvion/CushyStudio` | `2b9a1a4d00982bdd96e7b3a87d937b2f67ea8d67` | 1,356 | 141,617 | 2 | 1 | 0.014 |
| `liketrek/TREK` | `b97d3b49042e5c031209817565166ecee6ff2e6d` | 12,646 | 2,482,189 | 1 | 1 | 0.000 |
| `meltylabs/melty` | `3b7046ff22539168ae480918445ad704bdd4d5c4` | 5,165 | 1,489,739 | 0 | 0 | 0.000 |
| `NaturalNode/natural` | `e5bb63d6af741209e71691ae8702e91664d61c29` | 293 | 32,703 | 0 | 0 | 0.000 |
| `ONEARMY/community-platform` | `3066a38279abd62623bb8636a365b5eefdadc2df` | 1,230 | 109,520 | 0 | 0 | 0.000 |
| `xiangechen/chili3d` | `a7a176bab5706cb2376635ba7c070e37efbbd69e` | 1,407 | 352,780 | 1 | 1 | 0.003 |
| `AI-Creators-Society/prompt_loader` | `b680f880e16b7d0e435f7935bd413bc6f6b9136e` | 53 | 4,965 | 2 | 1 | 0.403 |
| `hyoo-ru/mam_mol` | `4aaa210a1e5ed8c8d1838cd5c76d5880967032bf` | 1,046 | 77,930 | 3 | 1 | 0.038 |

Parse diagnostics, so they are not mistaken for hits: `TREK` 3,142 and `melty` 9,619. Those two repositories contribute
3,971,928 of the 4,830,257 supplement lines with most of their files unparseable, so their line counts inflate the
denominator and their zero and one hits are not evidence; excluding them the supplement is 860,329 lines and 16 hits,
0.019 per 1,000. Lint diagnostics unrelated to this rule: `theatre` 1, `TREK` 4, `melty` 9,
`community-platform` 40 unused suppressions, `chili3d` 53. Base corpus parse diagnostics: `supertest` 5,
`http-server` 1.

## This package's own source

84 files, 2,799 lines, 5 hits, all five in `test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts`, which is
the rule's own positive fixture and exists to be reported. Outside that fixture the package has no TypeScript source and
zero hits. Counting the fixture would put 5 hits in one file and trip the per-file ceiling on a file the rule is
supposed to report, so the numbers above keep it in the raw total and the per-file column, and the decision below uses
the corpus without it.

## Sixteen classified hits

| # | Location | Line | Class | Why |
| --- | --- | --- | --- | --- |
| 1 | `theatre-js/theatre` `packages/studio/src/PaneManager.ts:28` | `val(this._studio.atomP.historic.panelInstanceDesceriptors)! ??` | true positive | a reactive atom read, asserted non-null and then given a fallback on the same line |
| 2 | `theatre-js/theatre` `packages/studio/src/PaneManager.ts:82` | `val(this._studio.atomP.historic.panelInstanceDesceriptors)! ?? emptyObject` | true positive | the second site in the same file, the same contradiction |
| 3 | `carbon-design-system/carbon-components-angular` `src/dialog/dialog.component.ts:61` | `protected animationFrameService = inject(AnimationFrameService, { optional: true })! ?? null;` | true positive | `inject` with `optional: true` is declared to return null; the `!` says it does not, and `?? null` says it does |
| 4 | `carbon-design-system/carbon-components-angular` `src/modal/alert-modal.component.ts:99` | `type = inject<any>("type" as any, { optional: true })! ?? "default";` | true positive | the same shape; the fallback is the one that runs when the token is missing |
| 5 | `carbon-design-system/carbon-components-angular` `src/modal/alert-modal.component.ts:104` | `hasScrollingContent = inject<boolean>("hasScrollingContent" as any, { optional: true })! ?? null;` | true positive | second site in this file |
| 6 | `carbon-design-system/carbon-components-angular` `src/modal/alert-modal.component.ts:105` | `buttons = inject<any>("buttons" as any, { optional: true })! ?? [];` | true positive | third site in this file |
| 7 | `carbon-design-system/carbon-components-angular` `src/modal/alert-modal.component.ts:107` | `showCloseButton = inject<any>("showCloseButton" as any, { optional: true })! ?? true;` | true positive | fourth site in this file, and the fourth hit that takes the file past the per-file ceiling |
| 8 | `rvion/CushyStudio` `src/comfyui/livegraph/ComfyNode.ts:150` | `graph.schema.nodesByNameInComfy[jsonExt.class_type]! ??` | true positive | an index read asserted non-null, then defaulted |
| 9 | `rvion/CushyStudio` `src/csuite/utils/_FIX_INDENTATION.ts:8` | `const indent = (lines[0]! ?? '').match(/^\s*/)![0].length` | true positive | the assertion and the empty-string fallback, in a file whose name says the function is itself a workaround |
| 10 | `liketrek/TREK` `shared/src/roadtrip/dayWindow.spec.ts:54` | `(a, b) => leg(minutes[stops.indexOf(a)]! ?? 60, a, b),` | true positive | a spec file, which set B keeps in the measurement on purpose |
| 11 | `xiangechen/chili3d` `packages/ui/src/ribbon/commandContext.ts:684` | `document.modelManager.materials.find((x) => x.id === noType[g.name])! ??` | true positive | a `find` result asserted present and defaulted in the same expression |
| 12 | `AI-Creators-Society/prompt_loader` `npm/src/webui.ts:47` | `model: configs.get("Model")! ?? "Unknown",` | true positive | a map read with an explicit fallback; the package ships the same file twice |
| 13 | `AI-Creators-Society/prompt_loader` `webui.ts:47` | `model: configs.get("Model")! ?? "Unknown",` | true positive | the duplicate copy of #12, counted separately because it is a separate file |
| 14 | `hyoo-ru/mam_mol` `wire/method/method.ts:16` | `const orig = descr?.value! ?? (host as any)[ field ]` | true positive | an optional chain asserted non-null and then defaulted: the `!` denies the very case the chain creates |
| 15 | `hyoo-ru/mam_mol` `wire/plex/plex.ts:11` | `const orig = descr?.value! ?? (host as any)[ field ]` | true positive | the same generated pattern in a sibling file |
| 16 | `hyoo-ru/mam_mol` `wire/solo/solo.ts:11` | `const orig = descr?.value! ?? (host as any)[ field ]` | true positive | the same generated pattern, third copy |

Counts: 16 true positives, 0 false positives. Two of the classes the issue named for the budget did not appear: no
leftover assertion after a narrowed signature, and no boundary guard over parsed untrusted input. No generated or
transpiled file carried a hit. Hit #14 sits next to the optional-chain family the parity row calls the closest id, but
the reported contradiction is the assertion against the `??`, not the chain, so it stays a hit.

## Decision

The per-file ceiling of 3 hits is exceeded: `carbon-design-system/carbon-components-angular`
`src/modal/alert-modal.component.ts` carries 4, and the package's own positive fixture carries 5. The rate ceiling is not
approached, 0.004 hits per 1,000 lines over the whole corpus and 0.019 with the two parse-heavy repositories excluded.
The hits are real, so the issue's S7 path applies as written: the rule ships at `info`, not at `warn`.

`info` never changes an exit code, with or without `--error-on-warnings`, so the rule reports without gating a build.
The rule file, the test, the rule page, the README row and `probe.md` were changed to `info` in the commit that records
this decision, and the fixture gate still covers the rule because it stages every rule with `severity = "info"`
promoted to `warn` and checks the positive fixture for exit 1 there: 44 files checked, 0 failures.

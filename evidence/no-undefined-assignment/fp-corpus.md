# False positives: `noUndefinedAssignment`

The rule `rules/no-undefined-assignment.grit` reports 60 hits over 1,573 counted files and 276,045 counted lines. 56 of the 60 are false positives: 55 are the deliberate reset the rule accepts by construction, and 1 is a report whose span covers no statement. Both hit budgets hold on the declared corpus. The per-file budget breaks in the supplementary tier, at 7 hits in one file.

This document measures the rule after one fix the corpus produced. Three comparison tails (`const x = a !== undefined;`) were hits in the first pass; they are gone from the numbers below and the fix is recorded under "What this corpus changed".

- Rule: `rules/no-undefined-assignment.grit`
- Config: `/tmp/fpundefined.2Gn0OJ/cfg/biome.json`
- Invocation: `node /home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome lint --reporter=json --config-path=/tmp/fpundefined.2Gn0OJ/cfg/biome.json .`
- Biome version: 2.6.10
- Driver: `/tmp/fpundefined.2Gn0OJ/measure.py`, aggregation `/tmp/fpundefined.2Gn0OJ/summarize.py`, raw records `/tmp/fpundefined.2Gn0OJ/rows.json`

The config is the only Biome config in play. It sets `root: true`, loads the rule by absolute path, and turns every non-plugin rule off, so a diagnostic with `category: "plugin"` is a hit and nothing else is:

```json
{
  "root": true,
  "plugins": ["/home/borjalofe/Pro/mygit/biome-quality/rules/no-undefined-assignment.grit"],
  "linter": { "rules": { "preset": "none" } }
}
```

## Method

Each repository was cloned into `/tmp/fpundefined.2Gn0OJ/corpus/<name>` and linted from its own root with the invocation above. Counted files carry the extensions `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts`, `.tsx` and sit outside `node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`, `vendor` and `out`. Lines are `bytes.splitlines()` per file, so a trailing newline does not add an empty line to the denominator. Hits per 1,000 lines divide the hit count by the counted lines of the same scope. Snippets in the classified table are the text of the span the diagnostic reports.

Parse errors, file-size warnings and `fs/dereferencedSymlink` diagnostics were recorded separately and are not hits.

## Declared corpus: five pinned repositories

| Repository | Tag | Commit | Files | Lines | Hits | Hits/1k lines | Max hits in one file |
| --- | --- | --- | --- | --- | --- | --- | --- |
| unjs/ofetch | v1.5.1 | `d61b2fcf` | 19 | 1,461 | 0 | 0.00 | 0 |
| http-party/http-server | v14.1.1 | `af0ac3e4` | 52 | 3,937 | 0 | 0.00 | 0 |
| cure53/DOMPurify | 3.5.1 | `64db5871` | 38 | 26,471 | 1 | 0.04 | 1 |
| ladjs/supertest | v7.3.2 | `aff97e7c` | 11 | 4,570 | 1 | 0.22 | 1 |
| expressjs/express | 4.21.2 | `1faf2289` | 152 | 23,474 | 2 | 0.09 | 1 |
| **Total** | | | **272** | **59,913** | **4** | **0.07** | **1** |

All five cloned at the pinned tag with `--depth 1`. Four hits across three files and two repositories. Every one is the accepted shape: a binding reset to `undefined` inside a state machine or a cache, so that a later guard in the same function reads absence. The largest file holds 1 hit, against a budget of 3, and the density is 0.07 hits per 1,000 lines, against a budget of 5. Both thresholds hold.

The non-plugin diagnostics on this tier are unrelated to the rule: 1 parse error on http-server, 2 `fs/io` errors on http-server, 5 parse errors on supertest, 10 parse errors on express. They do not hide hits, because a parse error in Biome is recoverable and the file is still linted.

## Supplementary tier: six repositories that carry the form

The declared tier yields 4 hits, not the 10 needed for hand classification, so a supplementary tier was selected with `gh search code` for the literal form: `gh search code '"= undefined;" language:javascript`, `'"= undefined;" language:typescript` and `'"const" "= undefined;" language:typescript`. The query with a `path:*.js` qualifier returned nothing; the unqualified queries did. Each repository was cloned at its default branch, because these are search hits without a declared tag.

| Repository | Branch | Commit | Files | Lines | Hits | Hits/1k lines | Max hits in one file |
| --- | --- | --- | --- | --- | --- | --- | --- |
| protocolbuffers/protobuf-javascript | main | `eb59fef7` | 147 | 53,530 | 3 | 0.06 | 2 |
| cyph/cyph | master | `289a95b1` | 852 | 114,702 | 26 | 0.23 | 3 |
| oeuillot/upnpserver | master | `8bf3cc5e` | 93 | 17,569 | 23 | 1.31 | 7 |
| dsherret/code-block-writer | main | `96de1832` | 6 | 2,764 | 0 | 0.00 | 0 |
| denodrivers/postgres | main | `dd7df18f` | 35 | 11,569 | 0 | 0.00 | 0 |
| whyboris/Video-Hub-App | main | `0340da63` | 126 | 14,729 | 1 | 0.07 | 1 |
| **Total** | | | **1,259** | **214,863** | **53** | **0.25** | **7** |

The density threshold holds at 0.25 hits per 1,000 lines. The per-file threshold does not: upnpserver's `lib/repositories/virtual.js` holds 7 hits, 4 in the switch of `newFolder` and 3 in the switch of `newVirtualContainer`. Two repositories return 0 hits on the same literal that got them selected, because the form there is a property, private-field or class-field assignment (`obj.x = undefined`, `this.#pid = undefined`, `private x: T | undefined = undefined`), or a comparison, which the rule never reports: its pattern anchors the identifier at the start of the statement, so a member assignment is out of reach.

Coverage caveats on this tier, stated rather than dropped:

- cyph reports 182 parse errors, 34 of them in counted files (30 `.ts`, 4 `.js`). Those files were still linted and still produced plugin hits, on a partially parsed tree, so a hit inside them is real but a miss inside them is not proof of absence.
- cyph's `websign/lib/supersphincs.js` is 1.0 MiB and exceeds Biome's default `files.maxSize`, so the rule did not read that file while it counts in the cyph denominator.
- cyph has 6 dangling symlinks under `shared/unused/js/native/`, so the walker skipped paths that do not resolve.
- one further cyph hit sits in `cyph.com/src/index.html:25`, outside the counted extensions, so it is not part of the 26.
- upnpserver holds 23 of the 53 hits and the highest density on this tier, 1.31 per 1,000 lines.

## This package's own `rules/` and `test/`

| Scope | Commit | Files | Lines | Hits | Hits/1k lines | Max hits in one file |
| --- | --- | --- | --- | --- | --- | --- |
| `rules/`, `test/` | `883f96a` | 42 | 1,269 | 3 | 2.36 | 3 |

All three hits sit in `test/fixtures/no-undefined-assignment/positive.js`, the fixture built to be reported. The file holds 3 hits, exactly the per-file budget, and the density is 2.36 against a budget of 5. Both thresholds hold, with no headroom on the per-file one.

## Every hit, classified

A hit is a **false positive** when reporting it pushes an author to change code that is correct as written: either the removal changes behaviour, or the reported span is not an assignment to `undefined` at all. It is a **true positive** when the statement is redundant and the rule's own remedy (drop it, or hold the value the binding is meant for) applies with no behaviour change. Anything I could not settle by reading the surrounding function would be **debatable**; the 60 hits below did not leave one.

| Repository | Location | Snippet | Classification | Reason |
| --- | --- | --- | --- | --- |
| DOMPurify | `src/purify.ts:993` | `trustedTypesPolicy = undefined;` | false positive | Drops a previously supplied policy after `destroy()`; keeping the old policy would leak the hook into the next instance. |
| supertest | `lib/test.js:93` | `state = undefined;` | false positive | Clears the per-server state after `serverStates.delete(server)`; a later `if (state && state.closing)` must not see it. |
| express | `lib/middleware/query.js:31` | `opts = undefined;` | false positive | The function-argument overload; the later `if (opts !== undefined && opts.allowPrototypes === undefined)` must skip the merged options. |
| express | `lib/response.js:194` | `encoding = undefined;` | false positive | `chunk` is now a Buffer, so the later `etagFn(chunk, encoding)` must not receive the caller's encoding. |
| protobuf-javascript | `binary/utf8.js:303` | `fatalDecoderInstance = undefined;` | false positive | Cache reset in the catch path; the next `getFatalDecoderInstance()` rebuilds the singleton instead of reusing a broken decoder. |
| protobuf-javascript | `message.js:1645` | `val1 = undefined;` | false positive | The value moved into `extension1`, so the clear makes the later `Message.compareFields(val1, val2)` compare against absence instead of the extension object. |
| protobuf-javascript | `message.js:1652` | `val2 = undefined;` | false positive | Same move-and-clear for `extension2`, on the same `compareFields` call. |
| cyph | `commands/addinvitecode.js:80` | `reservedUsername = undefined;` | false positive | Clears a stale reservation so the later `reservedUsername ? {reservedUsername} : {}` builds the default entry. |
| cyph | `commands/changeinvitecode.js:81` | `v = undefined;` | false positive | Validation reset; the next statement is `if (v === undefined)` and reports the missing argument. |
| cyph | `firebase/functions/js/update-published-email.js:22` | `signature = undefined;` | false positive | Non-string argument normalised to absence so the later `if (!email \|\| !signature)` rejects it. |
| cyph | `shared/js/cyph.app/components/ephemeral-chat-root/ephemeral-chat-root.component.ts:246` | `beforeUnloadMessage = undefined;` | false positive | Suppresses the browser unload prompt once the session aborts; the sibling handlers set it again on the next session. |
| cyph | `shared/js/cyph/components/account-chat/account-chat.component.ts:295` | `messageBottomOffsetData = undefined;` | false positive | Else branch of the offset comparison; the later `if (!messageBottomOffsetData)` at line 627 depends on the clear. |
| cyph | `shared/js/cyph/components/account-chat/account-chat.component.ts:454` | `beforeUnloadMessage = undefined;` | false positive | Teardown callback for a burner session, so the warning does not survive the session end. |
| cyph | `shared/js/cyph/components/account-contacts-search/account-contacts-search.component.ts:185` | `externalUser = undefined;` | false positive | Reset before the search runs; the later `externalUser === undefined ?` at line 216 picks the fallback branch. |
| cyph | `shared/js/cyph/services/account-files.service.ts:2534` | `cyphertext = undefined;` | false positive | The notification payload carries `cyphertext` unless the file type disables the attachment, so the clear keeps the ciphertext out of the message. |
| cyph | `shared/js/cyph/services/account-posts.service.ts:131` | `username = undefined;` | false positive | Missing username normalised to absence for `!username ? '' : ...` in the same function. |
| cyph | `shared/js/cyph/services/account-posts.service.ts:730` | `username = undefined;` | false positive | Same normalisation before the `getUserPostDataFull(username)` call. |
| cyph | `shared/js/cyph/services/account-posts.service.ts:1127` | `username = undefined;` | false positive | Same normalisation before the post lookup. |
| cyph | `shared/js/cyph/services/account.service.ts:449` | `spinner = undefined;` | false positive | Cleared after the spinner is created; the later `spinner?.next(true)` relies on the optional call. |
| cyph | `shared/js/cyph/services/account.service.ts:1028` | `header = undefined;` | false positive | The later `header: isMobile ? header \|\| '' : header` hands the header to the route unchanged for desktop, so the redundant object header is cleared first. |
| cyph | `shared/js/cyph/services/crypto/account-auth.service.ts:583` | `dismissToast = undefined;` | true positive | The write is inside `if (dismissToast)`, after the only use, and nothing reads the binding again, so the statement is dead. |
| cyph | `shared/js/cyph/services/crypto/account-database.service.ts:1495` | `updateKeyringsHandler = undefined;` | false positive | The key pair is regenerated here, so the stored handler is dropped to skip a redundant notification; the later `updateKeyringsHandler?.(...)` at line 1514 must be a no-op. |
| cyph | `shared/js/cyph/services/crypto/pgp.service.ts:589` | `publicKey = undefined;` | false positive | Absence recorded for the later `if (publicKey)` branch that reports the missing key. |
| cyph | `shared/js/cyph/services/firebase-database.service.ts:1321` | `oldMessagingToken = undefined;` | false positive | Cleared so the later delete-token branch does not repeat for the same token. |
| cyph | `shared/js/cyph/services/firebase-database.service.ts:1738` | `lastValue = undefined;` | false positive | Catch path of a value listener; the next callback compares against `lastValue` with `ArrayBuffer.isView`, which must be false. |
| cyph | `shared/js/cyph/services/firebase-database.service.ts:2070` | `keys = undefined;` | false positive | Reset before the array comparison, so the later `if (keys && compareArrays(keys, newKeys))` skips the first delivery. |
| cyph | `shared/js/cyph/services/split-testing.service.ts:21` | `values = undefined;` | false positive | Numeric width branch; once `index = random(values)` has run, the clear stops the number from reaching the `else if (values.length < 1)` check and the later `flatMap`. |
| cyph | `shared/js/cyph/thread.ts:119` | `threadSetupVars = undefined;` | false positive | The setup vars are dropped after their seed is zeroed, and the copy on `self` is cleared on the next line. |
| cyph | `shared/js/cyph/util/request.ts:68` | `data = undefined;` | false positive | GET payload moved into the URL, then cleared so the `else if (typeof data === 'object')` branch does not serialize it again. |
| cyph | `shared/js/cyph/util/save-file.ts:26` | `beforeUnloadMessage = undefined;` | false positive | The previous value is saved in `oldBeforeUnloadMessage` and restored in the `finally`, so the clear is a scoped override. |
| cyph | `shared/js/environments/index.ts:19` | `customBuildBase64 = undefined;` | false positive | The build payload is removed from module state in `finally` after decoding, which is the point of the statement. |
| cyph | `shared/unused/js/native/app.module.ngfactory.ts:4` | `const AppModuleNgFactory: any = undefined;` | false positive | Placeholder export for the AOT import; a `const` cannot drop its initializer, so the rule's remedy cannot be applied. |
| cyph | `websign/lib/brotli.js:1` | `}return m}}();bro` | false positive | The rule did match a statement, but the reported columns land on unrelated bytes of this 150 KB single line, so the diagnostic cannot be acted on. The cause is the reporter, not the pattern: on a line holding multi-byte characters before the match, the columns are computed without counting them (reproduced in three lines, see "What this corpus changed"). |
| upnpserver | `lib/contentDirectoryService.js:1003` | `options = undefined;` | false positive | Two-argument overload of `browseNode`; the following `options = options \|\| {}` must not wrap the callback. |
| upnpserver | `lib/contentDirectoryService.js:1036` | `name = undefined;` | false positive | Commented intent: "no need to have a name if the referenced has the same"; `Node.createRef` receives absence on purpose. |
| upnpserver | `lib/contentProviders/contentProvider.js:110` | `encoding=undefined;` | false positive | Two-argument overload of `readContent`; the later `if (encoding)` must return the raw buffer. |
| upnpserver | `lib/contentProviders/contentProvider.js:153` | `encoding=undefined;` | false positive | Three-argument overload of `writeContent`; `stream.end(content, encoding, ...)` must receive absence. |
| upnpserver | `lib/node.js:711` | `options = undefined;` | false positive | One-argument overload of `browseChildren`; the cleared slot is forwarded to `browseNode` and `listChildren`. |
| upnpserver | `lib/node.js:730` | `options = undefined;` | false positive | One-argument overload of `listChildren`; the later `options && options.resolveLinks` must be false. |
| upnpserver | `lib/repositories/path.js:198` | `upnpClass = undefined;` | false positive | Case 3 of the argument switch moves the callback out of `upnpClass`; the later `if (upnpClass)` must not call it as a class. |
| upnpserver | `lib/repositories/path.js:202` | `stats = undefined;` | false positive | Case 4 moves the callback out of `stats`; `var name=stats && stats.name` must not read a function. |
| upnpserver | `lib/repositories/path.js:206` | `attributes = undefined;` | false positive | Case 5 moves the callback out of `attributes`; `attributes = attributes \|\| {}` must not merge the function. |
| upnpserver | `lib/repositories/path.js:210` | `before = undefined;` | false positive | Case 6 keeps the `before` slot empty so it does not collide with `callback`. |
| upnpserver | `lib/repositories/repository.js:141` | `upnpClass = undefined;` | false positive | Case 3 of `newVirtualContainer`; the later `upnpClass = upnpClass \|\| UpnpContainer.UPNP_CLASS` must not see the callback. |
| upnpserver | `lib/repositories/repository.js:145` | `attributes = undefined;` | false positive | Case 4 of the same switch; `attributes = attributes \|\| {}` must not merge the callback. |
| upnpserver | `lib/repositories/repository.js:149` | `before = undefined;` | false positive | Case 5 of the same switch; `before` is forwarded to `newNode` as its own argument. |
| upnpserver | `lib/repositories/repository.js:192` | `name = undefined;` | false positive | Case 3 of `newNodeRef`; the cleared slot is forwarded to `this.service.newNodeRef` on the next lines. |
| upnpserver | `lib/repositories/repository.js:196` | `initCallback = undefined;` | false positive | Case 4 of the same switch; the slot is forwarded, so it must be empty. |
| upnpserver | `lib/repositories/repository.js:200` | `before = undefined;` | false positive | Case 5 of the same switch; the slot is forwarded, so it must be empty. |
| upnpserver | `lib/repositories/virtual.js:45` | `upnpClass = undefined;` | false positive | Case 3 of `newFolder`; the following `super.newFolder(...)` call forwards the cleared slot. |
| upnpserver | `lib/repositories/virtual.js:49` | `stats = undefined;` | false positive | Case 4 of the same switch; the forwarded `stats` must be empty. |
| upnpserver | `lib/repositories/virtual.js:53` | `attributes = undefined;` | false positive | Case 5 of the same switch; the forwarded `attributes` must be empty. |
| upnpserver | `lib/repositories/virtual.js:57` | `before = undefined;` | false positive | Case 6 of the same switch; the forwarded `before` must be empty. |
| upnpserver | `lib/repositories/virtual.js:73` | `upnpClass = undefined;` | false positive | Case 3 of `newVirtualContainer`; the following `super.newVirtualContainer(...)` call forwards the cleared slot. |
| upnpserver | `lib/repositories/virtual.js:77` | `attributes = undefined;` | false positive | Case 4 of the same switch; the forwarded `attributes` must be empty. |
| upnpserver | `lib/repositories/virtual.js:81` | `before = undefined;` | false positive | Case 5 of the same switch; the forwarded `before` must be empty. |
| video-hub-app | `main.ts:290` | `userWantedToOpen = undefined;` | false positive | One-shot override consumed into `pathToVhaFile`; without the clear, the next explicit open would be replaced by the stale path. |
| this package | `test/fixtures/no-undefined-assignment/positive.js:6` | `cache = undefined;` | true positive | Positive fixture, statement exists to be reported. |
| this package | `test/fixtures/no-undefined-assignment/positive.js:9` | `const a = 1, b = undefined;` | true positive | Positive fixture for the const-declarator shape. |
| this package | `test/fixtures/no-undefined-assignment/positive.js:11` | `flag \|\|= undefined;` | true positive | Positive fixture for the logical-assignment shape: the header gives `\|\|=`, `&&=` and `??=` their own alternative because none of them is `=`. |

Tally over the 60 hits:

- false positive: 56
- true positive: 4
- debatable: 0

The false positives split into two kinds. 55 are the deliberate reset the rule accepts by construction: a binding cleared so a later line in the same function reads absence as a signal. 1 is the minified bundle whose reported span covers no statement; the pattern inside it is right and the columns are wrong, which is outside the rule's reach.

## What this corpus changed

The first pass, over the same 11 repositories and this package, produced 63 hits. Three of them were the tail of a comparison in a `const` initialiser:

| Location | Reported text |
| --- | --- |
| cyph `firebase/functions/js/email-marketing.js:18` | `const emailMarketingEnabled = crisp !== undefined;` |
| cyph `shared/js/cyph/services/chat.service.ts:1042` | `const localStorageSuccess = message.value !== undefined;` |
| cyph `shared/js/cyph/services/crypto/pgp.service.ts:423` | `const detached = signature !== undefined;` |

The `const` branch of the rule was greedy: `^\s*const[^\n]*=\s*undefined\s*;$` let `[^\n]*` eat `const emailMarketingEnabled = crisp !==`, so the `=` of `!==` satisfied the assignment. Every `const x = a !== undefined;` and `const x = a === undefined;` was reported.

The branch now requires an identifier character immediately before the `=`, with the lazy wildcard stepping back to it: `^\s*const[^\n]*?[A-Za-z0-9_$)\]\"']\s*=\s*undefined\s*;$`. Under the old pattern, `test/fixtures/no-undefined-assignment/negative.js` reports two diagnostics; under the new one it reports none, and `positive.js` still reports its three. Two rows pin the fix in the negative fixture (`const enabled = state !== undefined;` and `const absent = state === undefined;`) and the existing assertion of zero diagnostics for that file covers them.

No other shape changed: the reassignment and logical-assignment branches are anchored on an identifier at the start of the statement and cannot reach a comparison operator.

## Verdict on the thresholds

- Declared corpus: 4 hits in 272 files and 59,913 lines, largest file 1 hit, 0.07 hits per 1,000 lines. At most 3 hits per file holds. At most 5 hits per 1,000 lines holds.
- Supplementary tier: 53 hits in 1,259 files and 214,863 lines, largest file 7 hits, 0.25 hits per 1,000 lines. At most 3 hits per file does not hold. At most 5 hits per 1,000 lines holds.
- This package's `rules/` and `test/`: 3 hits in 42 files and 1,269 lines, largest file 3 hits, 2.36 hits per 1,000 lines. At most 3 hits per file holds exactly. At most 5 hits per 1,000 lines holds.

On a pinned OSS corpus picked without looking at hit counts, the rule stays far inside both budgets, and it earns its noise: every declared hit is a deliberate reset of a binding to `undefined` in a state machine or a cache, the class the rule accepts. The supplementary tier, selected precisely because it carries the form, is where the rule loses: 0.25 hits per 1,000 lines is still inside the density budget, but one repository reaches 7 hits in a single file, all of it the same accepted shape repeated through an argument-shifting switch.

The number that should decide the rule's fate is not the density. It is 56 false positives out of 60 hits. A rule that fires 56 times on code that is correct as written, at `info` severity with no autofix, asks an author 56 times to consider deleting a line that something else depends on. That is why the severity is `info` and why the rule accepts the deliberate-reset class instead of trying to guess intent.

The corpus found one defect the tests had not: the comparison tail, now fixed and pinned. One unactionable report remains in the corpus, and it belongs to the reporter rather than the rule: on a line with multi-byte characters before the match, Biome's columns for a plugin diagnostic do not account for the extra bytes. The smallest reproduction is one line of 29 bytes holding two U+2192 characters inside a string literal before the statement, written here with the character spelled out because this repository keeps its files ASCII:

```
var s = "<U+2192><U+2192>";x = undefined;
```

`x` starts at byte 16 of the line, so the statement is at columns 16-30. Biome reports columns 12-26, a shift of 4, which is exactly the number of extra bytes the two characters carry over two characters. The same statement on its own line, or preceded by ASCII, reports correctly. The plugin columns are counted in characters while the reported columns are read as bytes, and a rule cannot correct the columns it is handed, so this is recorded as a limitation of the channel.

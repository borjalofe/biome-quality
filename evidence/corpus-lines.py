#!/usr/bin/env python3
"""Count JavaScript/TypeScript lines in the false-positive corpus for issue #2.

Usage:

    python3 evidence/corpus-lines.py <repo-dir> [<repo-dir> ...]

Every directory must be a git clone; the file list comes from `git ls-files`, so untracked output,
`node_modules` and build artifacts that are not committed never enter the count.

Two sets are printed, because the budget in issue #2 needs one denominator and the stricter one is worth
recording next to it:

- set B, the measured set: tracked `.js .mjs .cjs .jsx .ts .tsx .mts .cts` files, minus generated output and
  vendored third-party copies (`node_modules dist build out coverage .cache vendor third_party demos/lib`,
  and file names containing `.min.`, `.bundle.` or `.generated.`).
- set A, source only: set B minus test paths (`test tests __tests__ spec fixtures __fixtures__` directories,
  `test.*`/`tests.*` names, and names containing `.test.`, `-test.`, `.spec.`, `-spec.`, `.test-d.`).

Test files stay inside set B on purpose: they are real code a consumer would lint, and a larger set is the
stricter side for a hits-per-line budget. Set A is the smaller denominator and is reported next to it.

Lines are counted with `bytes.splitlines()`, which is what `wc -l` counts.
"""

import json
import pathlib
import subprocess
import sys

KEEP = (".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts")
GENERATED_DIRS = {"node_modules", "dist", "build", "out", "coverage", ".cache", "vendor", "third_party"}
TEST_DIRS = {"test", "tests", "__tests__", "spec", "fixtures", "__fixtures__"}


def is_test(path):
    parts = path.split("/")
    name = parts[-1]
    if any(part in TEST_DIRS for part in parts[:-1]):
        return True
    if name.startswith(("test.", "tests.")):
        return True
    return any(marker in name for marker in (".test.", "-test.", ".spec.", "-spec.", ".test-d."))


def classify(path):
    parts = path.split("/")
    name = parts[-1]
    if any(part in GENERATED_DIRS for part in parts[:-1]) or path.startswith("demos/lib/"):
        return "generated"
    if any(marker in name for marker in (".min.", ".bundle.", ".generated.")):
        return "generated"
    return "test" if is_test(path) else "source"


def git(repo, *args):
    return subprocess.run(
        ["git", "-C", str(repo), *args], capture_output=True, text=True, check=True
    ).stdout


def measure(repo):
    files = git(repo, "ls-files").splitlines()
    js = [path for path in files if path.endswith(KEEP)]
    counted = [(path, classify(path)) for path in js]
    lines = lambda group: sum(  # noqa: E731 - a two-line helper keeps the row construction readable
        len((repo / path).read_bytes().splitlines()) for path, kind in counted if kind == group
    )
    count = lambda group: sum(1 for _, kind in counted if kind == group)  # noqa: E731
    package_json = repo / "package.json"
    package = json.loads(package_json.read_text()) if package_json.exists() else {}
    return {
        "name": package.get("name", repo.name),
        "version": package.get("version", "n/a"),
        "license": package.get("license", "n/a"),
        "sha": git(repo, "rev-parse", "HEAD").strip(),
        "tracked": len(files),
        "js": len(js),
        "set_b_files": count("source") + count("test"),
        "set_b_lines": lines("source") + lines("test"),
        "set_a_files": count("source"),
        "set_a_lines": lines("source"),
        "test_files": count("test"),
        "test_lines": lines("test"),
        "dropped_files": count("generated"),
    }


def main(argv):
    repos = [pathlib.Path(arg) for arg in argv[1:]]
    if not repos:
        print("usage: python3 evidence/corpus-lines.py <repo-dir> [<repo-dir> ...]", file=sys.stderr)
        return 2
    rows = [measure(repo) for repo in repos]
    print(
        "| Repository | Package version | Tracked files | Set B files | Set B lines | Set A files | Set A lines "
        "| Test lines | Dropped files |"
    )
    print("| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    for row in rows:
        print(
            f"| `{row['name']}` | `{row['version']}` | {row['tracked']} | {row['set_b_files']} | "
            f"{row['set_b_lines']:,} | {row['set_a_files']} | {row['set_a_lines']:,} | "
            f"{row['test_lines']:,} | {row['dropped_files']} |"
        )
    print(
        f"| **total** | | {sum(r['tracked'] for r in rows)} | {sum(r['set_b_files'] for r in rows)} | "
        f"**{sum(r['set_b_lines'] for r in rows):,}** | {sum(r['set_a_files'] for r in rows)} | "
        f"**{sum(r['set_a_lines'] for r in rows):,}** | {sum(r['test_lines'] for r in rows):,} | "
        f"{sum(r['dropped_files'] for r in rows)} |"
    )
    print()
    for row in rows:
        print(f"- `{row['name']}` pinned at `{row['sha']}`, license {row['license']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

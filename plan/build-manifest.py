#!/usr/bin/env python3
"""Build the publication manifest from plan/issues/*.md and print its digest.

Order is deterministic and defines issue numbering: each milestone contributes its epic
first and then its own rule issues by NN prefix, so v1.0.0, v1.1.0 and v1.2.0 stay
contiguous.

Milestone integers are read from plan/milestones.json when it exists, a mapping of
milestone name to the GitHub milestone number created on the host. Without that file
every object is written with milestone null, which the publisher accepts, so the
digest obtained before milestone creation is not the one to approve.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

PLAN = Path(__file__).resolve().parent
ISSUES = PLAN / "issues"
OUT = PLAN / "manifest.json"


def parse(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        raise SystemExit(f"{path.name}: missing frontmatter")
    _, meta, body = text.split("---\n", 2)
    fields: dict[str, str] = {}
    for line in meta.splitlines():
        if not line.strip():
            continue
        name, _, value = line.partition(":")
        fields[name.strip()] = value.strip()
    for required in ("key", "title", "milestone"):
        if not fields.get(required):
            raise SystemExit(f"{path.name}: missing {required} in frontmatter")
    return {
        "key": fields["key"],
        "title": fields["title"],
        "milestone_name": fields["milestone"],
        "labels": [x.strip() for x in fields.get("labels", "").split(",") if x.strip()],
        "body": body.lstrip("\n").rstrip() + "\n",
        "source": path.name,
    }


def order_key(item: dict) -> tuple:
    """Group by milestone: its epic first, then that milestone's rule issues by NN."""
    name = item["source"]
    epics = {"epic-v1.0.0.md": 0, "epic-v1.1.0.md": 1, "epic-v1.2.0.md": 2}
    if name in epics:
        return (epics[name], 0)
    if name[0].isdigit():
        number = int(name.split("-", 1)[0])
        group = 0 if number <= 12 else (1 if number <= 27 else 2)
        return (group, number)
    return (9, 0)


def main() -> int:
    files = sorted(p for p in ISSUES.glob("*.md"))
    items = [parse(p) for p in files]
    items.sort(key=order_key)

    mapping_path = PLAN / "milestones.json"
    numbers = json.loads(mapping_path.read_text(encoding="utf-8")) if mapping_path.exists() else {}

    objects = []
    for item in items:
        entry = {
            "key": item["key"],
            "title": item["title"],
            "body": item["body"],
            "labels": item["labels"],
            "milestone": numbers.get(item["milestone_name"]),
        }
        objects.append(entry)

    manifest = {
        "schema_version": 1,
        "repository": "borjalofe/biome-quality",
        "objects": objects,
    }
    OUT.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    sys.path.insert(0, str(Path.home() / ".agents/skills/plan-backlog/scripts"))
    from publish_issues import canonical_digest  # noqa: E402

    print(f"objects {len(objects)}")
    for index, item in enumerate(items, 1):
        bound = numbers.get(item["milestone_name"])
        print(f"{index:>2}. [{item['milestone_name']} -> {bound}] {item['key']}  ({item['source']})")
    missing = sorted({i["milestone_name"] for i in items} - set(numbers))
    if missing:
        print(f"unbound milestones: {', '.join(missing)}")
    print(f"digest {canonical_digest(manifest)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

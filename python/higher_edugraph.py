#!/usr/bin/env python3
"""
HigherEduGraph — Zero-dependency Python reader for v1.0.0 public releases.

Example:
    from python.higher_edugraph import HigherEduGraph

    g = HigherEduGraph.load("data/open/v1.0.0")
    print(g.summary())
    path = g.learning_path("view.computer-science.backpropagation")
    for step in path:
        print(step["discipline"], step["local_name_zh"])
"""

from __future__ import annotations

import collections
import json
import tarfile
import tempfile
from pathlib import Path
from typing import Any


class HigherEduGraph:
    def __init__(self, root: Path) -> None:
        self.root = Path(root)
        self.manifest: dict[str, Any] = json.loads((self.root / "manifest.json").read_text(encoding="utf-8"))
        self.disciplines: list[str] = list(self.manifest["disciplines"])
        self.textbooks: dict[str, dict[str, Any]] = {
            w["work_id"]: w
            for w in json.loads((self.root / "textbooks_registry.json").read_text(encoding="utf-8"))["works"]
        }
        self.alias_map: dict[str, str] = json.loads((self.root / "alias_map.json").read_text(encoding="utf-8")).get("legacy_to_canonical", {})

        self.views: dict[str, dict[str, Any]] = {}
        self.keypoints_by_view: dict[str, list[dict[str, Any]]] = collections.defaultdict(list)
        for d in self.disciplines:
            for ln in (self.root / "views" / f"{d}.jsonl").read_text(encoding="utf-8").splitlines():
                if ln.strip():
                    v = json.loads(ln)
                    self.views[v["view_id"]] = v
            for ln in (self.root / "keypoints" / f"{d}.jsonl").read_text(encoding="utf-8").splitlines():
                if ln.strip():
                    kp = json.loads(ln)
                    self.keypoints_by_view[kp["view_id"]].append(kp)

        self.edges: list[dict[str, Any]] = [
            json.loads(ln)
            for ln in (self.root / "prerequisites.jsonl").read_text(encoding="utf-8").splitlines()
            if ln.strip()
        ]
        self.prereqs_of: dict[str, list[dict[str, Any]]] = collections.defaultdict(list)
        self.succs_of: dict[str, list[dict[str, Any]]] = collections.defaultdict(list)
        for e in self.edges:
            self.prereqs_of[e["target_view"]].append(e)
            self.succs_of[e["source_view"]].append(e)

    @classmethod
    def load(cls, path_or_archive: str | Path) -> "HigherEduGraph":
        p = Path(path_or_archive)
        if p.is_file() and p.name.endswith(".tar.gz"):
            tmp = Path(tempfile.mkdtemp(prefix="higher_edugraph_"))
            with tarfile.open(p, "r:gz") as tf:
                try:
                    tf.extractall(tmp, filter="data")
                except TypeError:
                    tf.extractall(tmp)
            candidates = sorted(tmp.glob("v*"))
            if not candidates:
                raise FileNotFoundError(f"No v* release directory inside {p}")
            return cls(candidates[0])
        return cls(p)

    def resolve_view_id(self, view_id: str) -> str:
        return self.alias_map.get(view_id, view_id)

    def get_view(self, view_id: str) -> dict[str, Any] | None:
        return self.views.get(self.resolve_view_id(view_id))

    def get_keypoints(self, view_id: str) -> list[dict[str, Any]]:
        return list(self.keypoints_by_view.get(self.resolve_view_id(view_id), []))

    def search(self, query: str, discipline: str | None = None, tier: str | None = None, limit: int = 20) -> list[dict[str, Any]]:
        q = query.strip().lower()
        hits = []
        for v in self.views.values():
            if discipline and v["discipline"] != discipline:
                continue
            if tier and v["tier"] != tier:
                continue
            hay = " ".join([
                v["view_id"],
                v["local_name_zh"],
                v.get("local_name_en", ""),
                v["canonical_branch"],
                *v.get("merged_from_names_zh", []),
            ]).lower()
            if q in hay:
                score = 2 if (q == v["local_name_zh"].lower() or q == v.get("local_name_en", "").lower()) else 1
                hits.append((score, v))
        hits.sort(key=lambda x: (-x[0], x[1]["local_name_zh"]))
        return [v for _, v in hits[:limit]]

    def learning_path(self, target_view_id: str, known: set[str] | None = None) -> list[dict[str, Any]]:
        target = self.resolve_view_id(target_view_id)
        if target not in self.views:
            raise KeyError(f"Unknown view_id: {target_view_id}")
        known_ids = {self.resolve_view_id(k) for k in (known or set())}

        ancestors = {target}
        stack = [target]
        while stack:
            cur = stack.pop()
            for e in self.prereqs_of.get(cur, []):
                if e["strength"] == "hard" and e["source_view"] not in ancestors:
                    ancestors.add(e["source_view"])
                    stack.append(e["source_view"])

        satisfied = {k for k in known_ids if k in ancestors and k != target}
        kstack = list(satisfied)
        while kstack:
            cur = kstack.pop()
            for e in self.prereqs_of.get(cur, []):
                if e["strength"] == "hard" and e["source_view"] in ancestors and e["source_view"] not in satisfied:
                    satisfied.add(e["source_view"])
                    kstack.append(e["source_view"])

        active = [vid for vid in ancestors if vid == target or vid not in satisfied]
        active_set = set(active)
        indeg = {vid: 0 for vid in active}
        adj: dict[str, list[str]] = {vid: [] for vid in active}
        for vid in active:
            for e in self.prereqs_of.get(vid, []):
                if e["strength"] == "hard" and e["source_view"] in active_set:
                    adj[e["source_view"]].append(vid)
                    indeg[vid] += 1

        tier_rank = {"undergrad_intro": 0, "undergrad_core": 1, "grad_foundational": 2, "research_bridge": 3}
        ready = sorted([v for v, d in indeg.items() if d == 0], key=lambda v: (tier_rank.get(self.views[v]["tier"], 9), self.views[v]["local_name_zh"]))
        order = []
        while ready:
            cur = ready.pop(0)
            order.append(self.views[cur])
            for nxt in adj[cur]:
                indeg[nxt] -= 1
                if indeg[nxt] == 0:
                    ready.append(nxt)
                    ready.sort(key=lambda v: (tier_rank.get(self.views[v]["tier"], 9), self.views[v]["local_name_zh"]))
        return order

    def summary(self) -> dict[str, Any]:
        return dict(self.manifest["counts"])


if __name__ == "__main__":
    import sys
    root_arg = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "data/open/v1.0.0"
    g = HigherEduGraph.load(root_arg)
    print(json.dumps(g.summary(), ensure_ascii=False, indent=2))

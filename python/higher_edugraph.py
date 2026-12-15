#!/usr/bin/env python3
"""
HigherEduGraph — Zero-dependency Python reader for v1.0.0 public releases.

Compatible with Python 3.6+ (standard library only).

Example:
    from python.higher_edugraph import HigherEduGraph

    g = HigherEduGraph.load()
    print(g.summary())
    path = g.learning_path("view.mathematics.fourier-transform")
    for step in path:
        print(step["discipline"], step["local_name_zh"])
"""

import collections
import json
import tarfile
import tempfile
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Union


class HigherEduGraph:
    def __init__(self, root: Union[str, Path]) -> None:
        self.root = Path(root)
        self.manifest: Dict[str, Any] = json.loads((self.root / "manifest.json").read_text(encoding="utf-8"))
        self.disciplines: List[str] = list(self.manifest["disciplines"])
        self.textbooks: Dict[str, Dict[str, Any]] = {
            w["work_id"]: w
            for w in json.loads((self.root / "textbooks_registry.json").read_text(encoding="utf-8"))["works"]
        }
        self.alias_map: Dict[str, str] = json.loads((self.root / "alias_map.json").read_text(encoding="utf-8")).get("legacy_to_canonical", {})
        anc_file = self.root / "syllabus_anchors.json"
        self.syllabus_anchors: List[Dict[str, Any]] = json.loads(anc_file.read_text(encoding="utf-8")).get("anchors", []) if anc_file.exists() else []
        self.anchors_by_view: Dict[str, List[Dict[str, Any]]] = collections.defaultdict(list)
        for a in self.syllabus_anchors:
            self.anchors_by_view[a["view_id"]].append(a)
        align_file = self.root / "catalog_alignment.json"
        self.catalog_alignment: Optional[Dict[str, Any]] = json.loads(align_file.read_text(encoding="utf-8")) if align_file.exists() else None

        self.views: Dict[str, Dict[str, Any]] = {}
        self.keypoints_by_view: Dict[str, List[Dict[str, Any]]] = collections.defaultdict(list)
        for d in self.disciplines:
            for ln in (self.root / "views" / "{}.jsonl".format(d)).read_text(encoding="utf-8").splitlines():
                if ln.strip():
                    v = json.loads(ln)
                    self.views[v["view_id"]] = v
            for ln in (self.root / "keypoints" / "{}.jsonl".format(d)).read_text(encoding="utf-8").splitlines():
                if ln.strip():
                    kp = json.loads(ln)
                    self.keypoints_by_view[kp["view_id"]].append(kp)

        self.edges: List[Dict[str, Any]] = [
            json.loads(ln)
            for ln in (self.root / "prerequisites.jsonl").read_text(encoding="utf-8").splitlines()
            if ln.strip()
        ]
        self.prereqs_of: Dict[str, List[Dict[str, Any]]] = collections.defaultdict(list)
        self.succs_of: Dict[str, List[Dict[str, Any]]] = collections.defaultdict(list)
        for e in self.edges:
            self.prereqs_of[e["target_view"]].append(e)
            self.succs_of[e["source_view"]].append(e)

    @classmethod
    def load(cls, path_or_archive: Optional[Union[str, Path]] = None) -> "HigherEduGraph":
        if path_or_archive is None:
            p = Path(__file__).resolve().parent.parent / "data" / "open" / "v1.1.0"
        else:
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
                raise FileNotFoundError("No v* release directory inside {}".format(p))
            return cls(candidates[0])
        return cls(p)

    def resolve_view_id(self, view_id: str) -> str:
        return self.alias_map.get(view_id, view_id)

    def get_view(self, view_id: str) -> Optional[Dict[str, Any]]:
        return self.views.get(self.resolve_view_id(view_id))

    def get_keypoints(self, view_id: str) -> List[Dict[str, Any]]:
        return list(self.keypoints_by_view.get(self.resolve_view_id(view_id), []))

    def get_anchors(self, view_id: str) -> List[Dict[str, Any]]:
        return list(self.anchors_by_view.get(self.resolve_view_id(view_id), []))

    def search(
        self,
        query: str,
        discipline: Optional[str] = None,
        tier: Optional[str] = None,
        limit: int = 20,
    ) -> List[Dict[str, Any]]:
        q = query.strip().lower()
        hits = []
        for v in self.views.values():
            if discipline and v["discipline"] != discipline:
                continue
            if tier and v["tier"] != tier:
                continue
            hay = " ".join(
                [
                    v["view_id"],
                    v["local_name_zh"],
                    v.get("local_name_en", ""),
                    v["canonical_branch"],
                ]
                + list(v.get("merged_from_names_zh", []))
            ).lower()
            if q in hay:
                score = 2 if (q == v["local_name_zh"].lower() or q == v.get("local_name_en", "").lower()) else 1
                hits.append((score, v))
        hits.sort(key=lambda x: (-x[0], x[1]["local_name_zh"]))
        return [v for _, v in hits[:limit]]

    def learning_path(
        self,
        target_view_id: str,
        known: Optional[Iterable[str]] = None,
    ) -> List[Dict[str, Any]]:
        target = self.resolve_view_id(target_view_id)
        if target not in self.views:
            raise KeyError("Unknown view_id: {}".format(target_view_id))
        known_ids = {self.resolve_view_id(k) for k in (known or ())}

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
        adj: Dict[str, List[str]] = {vid: [] for vid in active}
        for vid in active:
            for e in self.prereqs_of.get(vid, []):
                if e["strength"] == "hard" and e["source_view"] in active_set:
                    adj[e["source_view"]].append(vid)
                    indeg[vid] += 1

        tier_rank = {"undergrad_intro": 0, "undergrad_core": 1, "grad_foundational": 2, "research_bridge": 3}
        ready = sorted(
            [v for v, d in indeg.items() if d == 0],
            key=lambda v: (tier_rank.get(self.views[v]["tier"], 9), self.views[v]["local_name_zh"]),
        )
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

    def summary(self) -> Dict[str, Any]:
        return dict(self.manifest["counts"])


if __name__ == "__main__":
    import sys

    root_arg = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    g = HigherEduGraph.load(root_arg)
    print(json.dumps(g.summary(), ensure_ascii=False, indent=2))

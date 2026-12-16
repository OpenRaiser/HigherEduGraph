#!/usr/bin/env python3
"""
Minimal stdlib-only Python example.
Run: python3 examples/query.py data/higher-edugraph-v1.2.0.tar.gz
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from python.higher_edugraph import HigherEduGraph

src = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "data/higher-edugraph-v1.2.0.tar.gz"
g = HigherEduGraph.load(src)
print("Summary:", g.summary())

hits = g.search("傅里叶变换", discipline="mathematics", limit=3)
vid = hits[0]["view_id"]
print(f"\nBoundary audit for {vid} ({hits[0]['local_name_zh']}):")
for kp in g.get_keypoints(vid)[:2]:
    print(" -", kp["title"])
    print("   Pitfall:", kp.get("pitfall", ""))
    print("   Counterexample:", kp.get("counterexample_or_nonexample", ""))

print(f"\nHard-DAG learning path to {vid}:")
for i, step in enumerate(g.learning_path(vid), 1):
    print(f"  {i}. [{step['discipline']}] {step['local_name_zh']} ({step['tier']})")

"""Index private Mixamo exports. Keep source directories out of the game tree."""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

private = Path(sys.argv[1])
queue = json.loads((private / "exports.json").read_text())
for folder in ("originals", "takes", "fitted"):
    (private / folder).mkdir(exist_ok=True, parents=True)
rows = []
for item in queue:
    arc = private / "originals" / item["archive"]
    if arc.resolve().parent != (private / "originals").resolve():
        raise ValueError("Invalid archive name")
    if hashlib.sha256(arc.read_bytes()).hexdigest() != item["sha256"]:
        raise ValueError("Archive digest mismatch for " + arc.name)
    z = zipfile.ZipFile(arc) if zipfile.is_zipfile(arc) else None
    if z and z.testzip() is not None:
        raise ValueError("Corrupt archive")
    names = [n for n in z.namelist() if n.lower().endswith(".fbx")] if z else [arc.name]
    if len(names) != item["expected"]:
        raise ValueError("Check member count for " + arc.name)
    for name in names:
        d = z.read(name) if z else arc.read_bytes()
        if not d.startswith(b"Kaydara FBX Binary"):
            raise ValueError("Expected binary FBX")
        sha = hashlib.sha256(d).hexdigest()
        key = arc.stem.replace("_corrected", "").replace("_Pack", "").replace("_", "-").lower()
        key += "/" + Path(name).stem.replace(" ", "-").lower()
        f = private / "takes" / (sha + ".fbx")
        if not f.exists():
            f.write_bytes(d)
        rows.append(dict(key=key, group=item["name"], filename=name, sha256=sha, bytes=len(d), fps=30))
    if z:
        z.close()
if len(set(row["key"] for row in rows)) != len(rows):
    raise ValueError("Duplicate source key")
(private / "sources.json").write_text(json.dumps(rows, indent=2))
print(len(rows), "takes", len(set(r["sha256"] for r in rows)), "private FBXs")

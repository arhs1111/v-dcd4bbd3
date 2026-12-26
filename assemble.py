import json
import pathlib
import sys

site = pathlib.Path(__file__).parent / "web"
build = sys.argv[1]
pieces = sorted(pathlib.Path(".").glob("p*.bin"))
assert pieces
folder = site / build
folder.mkdir()
count = 0
size = 0
chunk = 1048576
for number, path in enumerate(pieces):
    assert path.name == f"p{number:03}.bin"
    with path.open("rb") as source:
        while data := source.read(chunk + 28):
            assert len(data) > 28 and size == count * chunk
            (folder / f"{count}.bin").write_bytes(data)
            size += len(data) - 28
            count += 1
assert 0 < size <= 900*chunk
(site / "now.json").write_text(json.dumps({"id": build, "size": size, "chunk": chunk}))

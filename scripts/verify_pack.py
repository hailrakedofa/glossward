"""Independent standard-library readback for a built-in Glossward demo proof ZIP."""
import json
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED

root = Path(__file__).resolve().parents[1]
example = root / "examples"
paths = [Path(p) for p in sys.argv[1:]] or [example / "cirrus-proof.zip"]
for path in paths:
    with ZipFile(path) as pack:
        names = ["README.txt", "base.json", "locales/fr.json", "locales/es.json",
                 "locales/ja.json", "mapping.json", "review.json"]
        assert pack.namelist() == names
        assert pack.testzip() is None
        assert all(m.compress_type == ZIP_STORED and m.date_time[:3] == (1980, 1, 1)
                   for m in pack.infolist())
        for name in ("base", "fr", "es", "ja"):
            local = f"{name}.json"
            assert pack.read(local if name == "base" else f"locales/{local}") == (example / local).read_bytes()
        m = json.loads(pack.read("mapping.json"))
        assert m["defaultLocale"] == "en"
        assert m["mapping"] == [
            {"locale": tag, "localFile": f"locales/{tag}.json" if tag != "de" else None,
             "uriPreview": f"./folios/{tag}/cirrus-07.json"} for tag in ("fr", "es", "ja", "de")
        ]
        assert pack.read("review.json") == (example / "review.json").read_bytes()
        print(f"{path.name}: 7 expected members; all CRCs valid; 4 original files and review byte-identical; German not fabricated.")

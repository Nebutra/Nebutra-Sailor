# Copies officially-sourced IP art from the local research folder into public/ip/
# for LOCAL PROTOTYPE DEMOS ONLY. public/ip/ is gitignored and never shipped:
# production images come from user uploads (notice-and-takedown) or licensed partners.
# usage: uv run --with pillow python scripts/sync-local-ip.py [source_dir]
import json, os, sys
from pathlib import Path
from PIL import Image, ImageOps

src = Path(sys.argv[1] if len(sys.argv) > 1 else Path.home() / "workspace/work/nebutra-explore-product-2026/brand/ip-official")
root = Path(__file__).resolve().parent.parent
out = root / "public/ip"
(out / "works").mkdir(parents=True, exist_ok=True)
(out / "characters").mkdir(parents=True, exist_ok=True)
catalog = json.load(open(root / "src/data/catalog.json"))
index = {"works": {}, "characters": {}}

def save(im, dest, size):
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        # Fandom splash art ships with alpha; flatten onto white instead of exposing junk RGB.
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.getchannel("A"))
        im = bg
    im = im.convert("RGB")
    ImageOps.fit(im, size, Image.LANCZOS, centering=(0.5, 0.3)).save(dest, "WEBP", quality=82)

for f in sorted((src / "works").iterdir()):
    wid = f.stem
    save(Image.open(f), out / "works" / f"{wid}.webp", (600, 800))  # 3:4 cover
    index["works"][wid] = f"/ip/works/{wid}.webp"

by_name = {(c["work"], c["name"]): c["id"] for c in catalog["characters"]}
for f in sorted((src / "characters").iterdir()):
    work, name = f.stem.split("__", 1)
    name = name.replace("／", "/")  # filenames cannot hold "/"; catalog names can
    cid = by_name.get((work, name)) or next((c["id"] for c in catalog["characters"] if c["work"] == work and (name in c["name"] or name in c.get("aliases", []))), None)
    if not cid:
        print("no catalog match for", f.name)
        continue
    save(Image.open(f), out / "characters" / f"{cid}.webp", (600, 800))
    index["characters"][cid] = f"/ip/characters/{cid}.webp"

(out / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2))
print(len(index["works"]), "works,", len(index["characters"]), "characters →", out)

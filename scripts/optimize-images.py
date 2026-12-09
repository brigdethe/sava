"""Create responsive WebP derivatives without replacing image masters.

Run from any directory: python scripts/optimize-images.py
Requires the existing Pillow installation with WebP support. No runtime dependency.
"""
from concurrent.futures import ThreadPoolExecutor, as_completed
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
import json
import os

from PIL import Image, ImageChops, ImageDraw, ImageOps, ImageStat

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
OUTPUT = PUBLIC / "assets/optimized"
MASTERS = ROOT / "source-assets/image-originals"
MANIFEST = ROOT / "src/data/image-derivatives.json"
REPORT = ROOT / "tmp/image-compression-report.json"
EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
REMOTE = [
    "https://ik.imagekit.io/fqsfbn5ad/final/sava-pexels-20668096.webp",
    "https://ik.imagekit.io/fqsfbn5ad/final/sava-neutral-boutique-display.webp",
    "https://ik.imagekit.io/fqsfbn5ad/final/sava-mannequin-dress-display.webp?updatedAt=1796623609203",
    "https://ik.imagekit.io/fqsfbn5ad/final/useher",
    "https://ik.imagekit.io/fqsfbn5ad/final/christmas.webp",
    "https://ik.imagekit.io/fqsfbn5ad/final/sava-shopping-statue.webp",
]


def get_remote(url):
    name = Path(urlsplit(url).path).name
    path = MASTERS / name
    if not path.exists():
        request = Request(url, headers={"User-Agent": "Sava asset optimization"})
        with urlopen(request, timeout=30) as response:
            path.write_bytes(response.read())
    return url, path


def sources():
    files = set()
    for folder in [PUBLIC / "assets", PUBLIC / "assets/final"]:
        files.update(path for path in folder.glob("*") if path.suffix.lower() in EXTENSIONS)
    for folder in [PUBLIC / "assets/ecom", PUBLIC / "assets/campaigns/components"]:
        files.update(path for path in folder.rglob("*") if path.suffix.lower() in EXTENSIONS)
    return [("/" + path.relative_to(PUBLIC).as_posix(), path) for path in sorted(files)]


def photo_signature(path):
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert("RGBA")
        white = Image.new("RGBA", image.size, "white")
        white.alpha_composite(image)
        return white.convert("RGB").resize((100, 100), Image.Resampling.LANCZOS)


def equivalent_local(remote, local_sources):
    """The hero and story reuse these same photos from two hosts.

    Alias only matching photographs; preserve a separately updated image when
    its thumbnail differs. Size selection still uses the best master.
    """
    url, path = remote
    basename = Path(urlsplit(url).path).name
    candidates = [(key, value) for key, value in local_sources if value.name == basename]
    if basename == "useher":
        return None
    signature = photo_signature(path)
    for key, value in candidates:
        difference = ImageChops.difference(signature, photo_signature(value))
        if max(ImageStat.Stat(difference).rms) < 3:
            return key, value
    return None


def encode(item):
    url, source = item
    relative = source.relative_to(PUBLIC / "assets") if source.is_relative_to(PUBLIC / "assets") else Path("remote") / source.name
    out_folder = OUTPUT / relative.parent
    out_folder.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened)
        image = image.convert("RGBA" if "A" in image.getbands() or "transparency" in opened.info else "RGB")
        width, height = image.size
        # Large photographic backgrounds need room for a 2x laptop display;
        # clothing cutouts stay crisp while their smaller variants serve phones.
        scene = image.mode == "RGB" and width / height > 1.2
        maximum = 1920 if scene else 1600
        widths = sorted({min(width, value) for value in [480, 960, maximum]})
        variants = []
        before = source.stat().st_size
        quality = 86 if scene else 84
        for target_width in widths:
            target_height = max(1, round(height * target_width / width))
            stem = relative.stem + ("-png" if relative.as_posix() == "final/christmas.png" else "")
            target = out_folder / f"{stem}-{target_width}.webp"
            thumb = image if target_width == width else image.resize((target_width, target_height), Image.Resampling.LANCZOS)
            valid = False
            if target.exists() and target.stat().st_mtime >= source.stat().st_mtime:
                try:
                    with Image.open(target) as existing:
                        valid = existing.size == (target_width, target_height)
                        existing.load()
                except (OSError, ValueError):
                    valid = False
            if not valid:
                temporary = target.with_suffix(".tmp.webp")
                thumb.save(temporary, "WEBP", quality=quality, method=4, exact=True)
                temporary.replace(target)
            # Avoid needlessly re-encoding an already efficient native WebP.
            if source.suffix.lower() == ".webp" and target_width == width and target.stat().st_size >= before * .95 and url.startswith("/"):
                variants.append({"src": url, "width": width, "height": height, "bytes": before})
            else:
                variants.append({"src": "/" + target.relative_to(PUBLIC).as_posix(), "width": target_width, "height": target_height, "bytes": target.stat().st_size})
        default = next((variant for variant in variants if variant["width"] >= 960), variants[-1])
        return url, {"src": default["src"], "width": width, "height": height, "variants": variants,
                     "bytesBefore": before, "bytesAfter": default["bytes"], "sourceSha256": sha256(source.read_bytes()).hexdigest()}


def contact_sheet(manifest):
    """Original and default derivative side-by-side on light/dark backgrounds."""
    sample_urls = ["/assets/campaigns/components/cardigan.png", "/assets/campaigns/components/dress.png", "/assets/campaigns/components/shirt.png", REMOTE[0], REMOTE[3]]
    canvas = Image.new("RGB", (960, len(sample_urls) * 330), "white")
    draw = ImageDraw.Draw(canvas)
    source_map = dict(sources())
    source_map.update({url: MASTERS / Path(urlsplit(url).path).name for url in REMOTE})
    for row, url in enumerate(sample_urls):
        if url not in manifest:
            continue
        record = manifest[url]
        for column, path in enumerate([source_map[url], PUBLIC / record["src"].lstrip("/")]):
            background = "#f1efeb" if column == 0 else "#f1efeb"
            tile = Image.new("RGBA", (470, 300), background)
            with Image.open(path) as opened:
                sample = ImageOps.exif_transpose(opened).convert("RGBA")
                sample.thumbnail((460, 280), Image.Resampling.LANCZOS)
                tile.alpha_composite(sample, ((470 - sample.width) // 2, (300 - sample.height) // 2))
            canvas.paste(tile.convert("RGB"), (column * 480, row * 330 + 25))
            label = f"{'Original' if column == 0 else 'WebP 960'} | {Path(urlsplit(url).path).name}"
            draw.text((column * 480 + 8, row * 330 + 5), label, fill="black")
    canvas.save(ROOT / "tmp/image-compression-contact-sheet.jpg", quality=92)


def write_runtime_manifest(manifest):
    """Ship only fields used by responsive image selection, not build metadata."""
    runtime = {
        key: {
            "src": value["src"], "width": value["width"], "height": value["height"],
            "variants": [{"src": variant["src"], "width": variant["width"]}
                         for variant in value["variants"]],
        }
        for key, value in sorted(manifest.items())
    }
    temporary = MANIFEST.with_suffix(".tmp.json")
    temporary.write_text(json.dumps(runtime, separators=(",", ":")) + "\n", encoding="utf-8")
    temporary.replace(MANIFEST)


def main():
    MASTERS.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(exist_ok=True)
    local = sources()
    remote = list(ThreadPoolExecutor(max_workers=5).map(get_remote, REMOTE))
    aliases = {}
    work = dict(local)
    for item in remote:
        match = equivalent_local(item, local)
        if match:
            local_key, local_path = match
            with Image.open(item[1]) as a, Image.open(local_path) as b:
                remote_pixels, local_pixels = a.width * a.height, b.width * b.height
            # Prefer the higher resolution original. Both URLs share outputs.
            if remote_pixels > local_pixels:
                work[local_key] = item[1]
            aliases[item[0]] = local_key
        else:
            work[item[0]] = item[1]
    # Serve the measured landing resources first; native catalogue assets follow.
    initial = json.loads((ROOT / "tmp/landing-initial-transfer.json").read_text()) if (ROOT / "tmp/landing-initial-transfer.json").exists() else {}
    work = dict(sorted(work.items(), key=lambda item: (item[0] not in initial, "/campaigns/components/" not in item[0], item[0])))
    manifest = {}
    workers = min(6, max(2, (os.cpu_count() or 4) // 2))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(encode, item) for item in work.items()]
        for count, future in enumerate(as_completed(futures), 1):
            key, value = future.result()
            manifest[key] = value
            if count % 10 == 0:
                write_runtime_manifest(manifest)
            if count % 20 == 0:
                print(f"Compressed {count}/{len(futures)} masters", flush=True)
    for alias, key in aliases.items():
        manifest[alias] = dict(manifest[key], bytesBefore=(MASTERS / Path(urlsplit(alias).path).name).stat().st_size)
    write_runtime_manifest(manifest)
    report = {"masters": len(work), "urlEntries": len(manifest), "aliases": aliases,
              "beforeBytes": sum(value["bytesBefore"] for key, value in manifest.items() if key not in aliases),
              "defaultBytes": sum(value["bytesAfter"] for key, value in manifest.items() if key not in aliases),
              "generatedBytes": sum(path.stat().st_size for path in OUTPUT.rglob("*.webp")),
              "originalsPreserved": True, "format": "WebP", "quality": "84 cutouts / 86 landscape photographs", "variants": "480, 960, 1600 (1920 for landscape photographs), capped at source width"}
    REPORT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    contact_sheet(manifest)
    print(json.dumps(report), flush=True)


if __name__ == "__main__":
    main()

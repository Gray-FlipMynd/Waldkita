#!/usr/bin/env python3
"""Builds Matholia · Waldkita Fuchsbau PWA (dist-waldkita/) AND 100% offline single-file Waldkita_Fuchsbau.html."""
import base64
import json
import subprocess
import sys
import zipfile
from pathlib import Path

APP_ROOT = Path(__file__).resolve().parent.parent.parent
WK_DIR = APP_ROOT / "waldkita"
DIST_DIR = APP_ROOT / "dist-waldkita"


def main() -> None:
    # 1. Strict TypeScript type-check + Vite PWA build
    subprocess.run(["npx", "tsc", "-p", str(WK_DIR / "tsconfig.json"), "--noEmit"], cwd=str(APP_ROOT), check=True)
    subprocess.run(["npx", "vite", "build", "--config", str(WK_DIR / "vite.config.ts")], cwd=str(APP_ROOT), check=True)

    # 2. Build 100% file://-safe IIFE bundle + inline CSS + 4 WebP sheets into a single offline HTML file!
    css_files = list((DIST_DIR / "assets").glob("*.css"))
    if not css_files:
        raise RuntimeError("Vite build did not produce CSS bundle in dist-waldkita/assets")
    css_text = css_files[0].read_text(encoding="utf-8")

    iife_out = DIST_DIR / "_standalone.iife.js"
    subprocess.run(
        [
            "npx", "esbuild", str(WK_DIR / "src" / "main.ts"),
            "--bundle", "--minify", "--format=iife", "--target=es2020",
            f"--outfile={iife_out}",
            "--loader:.css=empty",
        ],
        cwd=str(APP_ROOT),
        check=True,
    )
    js_text = iife_out.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    iife_out.unlink(missing_ok=True)

    assets = {}
    for key, fname in [
        ("world", "world_map.webp"),
        ("actors", "actors.webp"),
        ("props", "props.webp"),
        ("kids", "kids.webp"),
        ("ch02_props", "ch02_props.webp"),
        ("ch03_props", "ch03_props.webp"),
        ("ch04_props", "ch04_props.webp"),
        ("ch05_props", "ch05_props.webp"),
        ("ch06_props", "ch06_props.webp"),
        ("fest_page1", "fest_page1.webp"),
        ("fest_page2", "fest_page2.webp"),
        ("fest_page3", "fest_page3.webp"),
    ]:
        p = DIST_DIR / "assets" / fname
        b64 = base64.b64encode(p.read_bytes()).decode("ascii")
        assets[key] = f"data:image/webp;base64,{b64}"

    index_raw = (WK_DIR / "index.html").read_text(encoding="utf-8")
    body_start = index_raw.index("<body>")
    body_html = index_raw[body_start:].replace('<script type="module" src="/src/main.ts"></script>', "").replace("</html>", "").replace("</body>", "")

    single_html = f"""<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#3f6b4e">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='30' fill='%233f6f4f'/%3E%3Ctext x='32' y='44' font-size='34' text-anchor='middle'%3E%F0%9F%A6%8A%3C/text%3E%3C/svg%3E">
  <title>Matholia · Waldkita Fuchsbau v1.6</title>
  <style>{css_text}</style>
</head>
{body_html}
  <script>window.__WALDKITA_ASSETS__ = {json.dumps(assets, separators=(",", ":"))};</script>
  <script>{js_text}</script>
</body>
</html>
"""

    out_html = Path(sys.argv[1]) if len(sys.argv) > 1 else APP_ROOT / "Waldkita_Fuchsbau.html"
    out_html.write_text(single_html, encoding="utf-8")
    print(f"✅ Wrote offline single-file HTML: {out_html} ({out_html.stat().st_size:,} bytes)")

    # 3. Also package PWA Webpaket ZIP if 2nd arg supplied
    if len(sys.argv) > 2:
        out_zip = Path(sys.argv[2])
        with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for p in sorted(DIST_DIR.rglob("*")):
                if p.is_file():
                    zf.write(p, p.relative_to(DIST_DIR).as_posix())
        print(f"✅ Wrote PWA ZIP: {out_zip} ({out_zip.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()

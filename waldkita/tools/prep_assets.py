#!/usr/bin/env python3
"""Prepare crisp RGBA WebP assets for Matholia Waldkita Fuchsbau + debug coordinate grid."""
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ART = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/89d3e821-7bbe-4860-b138-2eb9daaa7852")
OUT = Path("/home/antigravity/mathepfad-app/waldkita/public/assets")
OUT.mkdir(parents=True, exist_ok=True)


def remove_white_bg_flood(im: Image.Image, thresh: int = 236, feather_low: int = 205) -> Image.Image:
    """Flood-fill outer near-white pixels from image borders and softly anti-alias edges,
    keeping interior whites (eyes, fox tail, gingham cloth, cream pitcher) 100% opaque."""
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()

    visited = bytearray(w * h)
    bg_mask = bytearray(w * h)
    q = deque()

    def is_bg_seed(r: int, g: int, b: int) -> bool:
        return r >= thresh and g >= thresh and b >= thresh and (max(r, g, b) - min(r, g, b)) <= 22

    # Seed all 4 borders
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_bg_seed(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            r, g, b, _ = px[x, y]
            if is_bg_seed(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))

    # Also seed interior gaps between grid items (center lines) if pure white
    for x in (w // 4, w // 2, (3 * w) // 4):
        for y in range(0, h, 8):
            r, g, b, _ = px[x, y]
            if is_bg_seed(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))
    for y in (h // 4, h // 2, (3 * h) // 4):
        for x in range(0, w, 8):
            r, g, b, _ = px[x, y]
            if is_bg_seed(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))

    # Flood fill connected near-white background
    while q:
        x, y = q.popleft()
        bg_mask[y * w + x] = 1
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not visited[nidx]:
                    r, g, b, _ = px[nx, ny]
                    if r >= feather_low and g >= feather_low and b >= feather_low and (max(r, g, b) - min(r, g, b)) <= 26:
                        visited[nidx] = 1
                        q.append((nx, ny))

    # Apply transparency + 2-pixel soft edge de-fringing
    for y in range(h):
        row = y * w
        for x in range(w):
            if bg_mask[row + x]:
                px[x, y] = (0, 0, 0, 0)
            else:
                # Check if adjacent to background for anti-aliased de-fringe
                adj = False
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and bg_mask[ny * w + nx]:
                        adj = True
                        break
                if adj:
                    r, g, b, a = px[x, y]
                    lum = (r + g + b) // 3
                    if lum > 185 and (max(r, g, b) - min(r, g, b)) < 28:
                        new_a = max(0, min(255, int((235 - lum) * 4.8)))
                        # Slightly warm-darken fringe so no white halo appears on green grass
                        px[x, y] = (int(r * 0.72), int(g * 0.68), int(b * 0.62), new_a)
    return im


def print_grid_bboxes(im: Image.Image, name: str, cols: int, rows: int) -> None:
    w, h = im.size
    cw, ch = w // cols, h // rows
    print(f"=== {name} ({w}x{h}, {cols}x{rows}) ===")
    for r in range(rows):
        for c in range(cols):
            crop = im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
            bb = crop.getbbox()
            if bb:
                print(f"  cell[{r},{c}]: local={bb} global=({c*cw+bb[0]}, {r*ch+bb[1]}, {bb[2]-bb[0]}, {bb[3]-bb[1]})")


def main() -> None:
    # 1. Master World Map (1600x900 crisp WebP)
    world_src = Image.open(ART / "waldkita_world_map_1797247939621.jpg").convert("RGB")
    world = world_src.resize((1600, 900), Image.Resampling.LANCZOS)
    world.save(OUT / "world_map.webp", "WEBP", quality=90, method=6)
    print(f"Saved world_map.webp: {(OUT / 'world_map.webp').stat().st_size:,} bytes")

    # Save 100px labeled debug grid for exact landmark measurement
    dbg = world.copy()
    dr = ImageDraw.Draw(dbg)
    for x in range(0, 1600, 100):
        dr.line([(x, 0), (x, 900)], fill=(255, 40, 40), width=1)
        dr.rectangle([(x + 2, 2), (x + 36, 16)], fill=(0, 0, 0))
        dr.text((x + 4, 3), str(x), fill=(255, 255, 100))
    for y in range(0, 900, 100):
        dr.line([(0, y), (1600, y)], fill=(255, 40, 40), width=1)
        dr.rectangle([(2, y + 2), (34, y + 16)], fill=(0, 0, 0))
        dr.text((4, y + 3), str(y), fill=(255, 255, 100))
    # Finer 50px dashed lines
    for x in range(50, 1600, 100):
        dr.line([(x, 0), (x, 900)], fill=(255, 180, 180), width=1)
    for y in range(50, 900, 100):
        dr.line([(0, y), (1600, y)], fill=(255, 180, 180), width=1)
    dbg_path = ART / "scratch" / "world_grid_debug.jpg"
    dbg_path.parent.mkdir(parents=True, exist_ok=True)
    dbg.save(dbg_path, "JPEG", quality=85)
    print(f"Saved debug grid: {dbg_path}")

    # 2. Characters & Fox Sheet (1024x1024 RGBA WebP)
    actors_src = Image.open(ART / "waldkita_characters_sheet_1797247945368.jpg").resize((1024, 1024), Image.Resampling.LANCZOS)
    actors = remove_white_bg_flood(actors_src, thresh=234, feather_low=205)
    actors.save(OUT / "actors.webp", "WEBP", quality=92, method=6)
    print(f"Saved actors.webp: {(OUT / 'actors.webp').stat().st_size:,} bytes")
    print_grid_bboxes(actors, "actors", 4, 4)

    # 3. Props Sheet (1024x1024 RGBA WebP)
    props_src = Image.open(ART / "waldkita_props_sheet_1797247944411.jpg").resize((1024, 1024), Image.Resampling.LANCZOS)
    props = remove_white_bg_flood(props_src, thresh=234, feather_low=208)
    props.save(OUT / "props.webp", "WEBP", quality=92, method=6)
    print(f"Saved props.webp: {(OUT / 'props.webp').stat().st_size:,} bytes")
    # Print row-based bounding boxes for props (Row 1: 0..380 2 cols; Row 2: 380..725 2 cols; Row 3: 725..1024 4 cols)
    print("=== props custom regions ===")
    regions = [
        ("table_empty", (0, 0, 512, 385)),
        ("table_set", (512, 0, 1024, 385)),
        ("awning", (0, 380, 512, 745)),
        ("cake_board", (512, 380, 1024, 745)),
        ("backpack", (0, 740, 256, 1024)),
        ("pitcher", (256, 740, 512, 1024)),
        ("basket", (512, 740, 768, 1024)),
        ("campfire", (768, 740, 1024, 1024)),
    ]
    for label, (x0, y0, x1, y1) in regions:
        bb = props.crop((x0, y0, x1, y1)).getbbox()
        if bb:
            print(f"  {label}: ({x0+bb[0]}, {y0+bb[1]}, {bb[2]-bb[0]}, {bb[3]-bb[1]})")

    # 4. Extra Picnic Kids + Bunting Sheet (768x768 RGBA WebP)
    kids_src = Image.open(ART / "waldkita_picnic_kids_1797248273845.jpg").resize((768, 768), Image.Resampling.LANCZOS)
    kids = remove_white_bg_flood(kids_src, thresh=234, feather_low=205)
    kids.save(OUT / "kids.webp", "WEBP", quality=92, method=6)
    print(f"Saved kids.webp: {(OUT / 'kids.webp').stat().st_size:,} bytes")
    print_grid_bboxes(kids, "kids", 2, 2)


if __name__ == "__main__":
    main()

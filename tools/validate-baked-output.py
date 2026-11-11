#!/usr/bin/env python3
"""Compare actual FXJ baked sequence/atlas ZIPs, including decoded RGBA pixels.

Usage: python3 tools/validate-baked-output.py sequence.zip atlas.zip
No installs, no modification of input files, and no reliance on GPU render output.
"""
import argparse
import json
import struct
import sys
import zlib
import xml.etree.ElementTree as ET
from zipfile import ZipFile

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def decode_png(data):
    if data[:8] != PNG_SIGNATURE:
        raise ValueError("Not a PNG")
    i, compressed, ihdr = 8, bytearray(), None
    while i < len(data):
        if i + 12 > len(data):
            raise ValueError("Truncated PNG chunk")
        size = struct.unpack(">I", data[i:i+4])[0]
        name = data[i+4:i+8]
        payload = data[i+8:i+8+size]
        if len(payload) != size:
            raise ValueError("Truncated PNG payload")
        i += size + 12
        if name == b"IHDR":
            ihdr = struct.unpack(">IIBBBBB", payload)
        elif name == b"IDAT":
            compressed.extend(payload)
        elif name == b"IEND":
            break
    if ihdr is None:
        raise ValueError("Missing PNG IHDR")
    w, h, depth, color, compression, filtering, interlace = ihdr
    if w < 1 or h < 1 or w > 2048 or h > 2048:
        raise ValueError("Unexpected image dimensions")
    if (depth, color, compression, filtering, interlace) != (8, 6, 0, 0, 0):
        raise ValueError("Expected non-interlaced RGBA8 PNG")
    stride = w * 4
    raw = zlib.decompress(compressed)
    if len(raw) != (stride + 1) * h:
        raise ValueError("PNG uncompressed data size mismatch")
    rows, previous, pos = [], bytearray(stride), 0
    for _ in range(h):
        kind = raw[pos]
        source = raw[pos+1:pos+1+stride]
        pos += stride + 1
        current = bytearray(stride)
        for x, value in enumerate(source):
            left = current[x-4] if x >= 4 else 0
            up = previous[x]
            up_left = previous[x-4] if x >= 4 else 0
            if kind == 0:
                predictor = 0
            elif kind == 1:
                predictor = left
            elif kind == 2:
                predictor = up
            elif kind == 3:
                predictor = (left + up) // 2
            elif kind == 4:
                point = left + up - up_left
                a, b, c = abs(point-left), abs(point-up), abs(point-up_left)
                predictor = left if a <= b and a <= c else up if b <= c else up_left
            else:
                raise ValueError("Unsupported PNG row filter: " + str(kind))
            current[x] = (value + predictor) & 0xff
        rows.append(current)
        previous = current
    return w, h, rows


def check_zip(archive):
    bad = archive.testzip()
    if bad:
        raise ValueError("ZIP CRC error: " + bad)
    manifest = json.loads(archive.read("manifest.json"))
    if manifest.get("schema") != "FXJ_VFX_BAKED" or manifest.get("version") != 1:
        raise ValueError("Unsupported FXJ baked manifest")
    if not manifest.get("transparent") or manifest.get("seamless") is not False:
        raise ValueError("Expected honest transparent, non-seamless baseline")
    return manifest


def compare(sequence_path, atlas_path):
    with ZipFile(sequence_path) as seq, ZipFile(atlas_path) as atlas:
        src = check_zip(seq)
        packed = check_zip(atlas)
        if (src.get("output"), packed.get("output")) != ("sequence", "atlas"):
            raise ValueError("Pass a sequence ZIP followed by an atlas ZIP")
        for key in ("mode", "fps", "duration", "frameCount", "stage", "scale"):
            if src.get(key) != packed.get(key):
                raise ValueError("Mismatched export metadata: " + key)
        if set(src["layers"]) != set(packed["layers"]):
            raise ValueError("Layer sets differ")
        total, differences, visible, transparent, frames = 0, 0, 0, 0, 0
        for layer in sorted(src["layers"]):
            src_layer = src["layers"][layer]
            packed_layer = packed["layers"][layer]
            for key in ("crop", "anchor"):
                if src_layer[key] != packed_layer[key]:
                    raise ValueError(layer + " " + key + " differs")
            src_frames, atl_frames = src_layer["frames"], packed_layer["frames"]
            if len(src_frames) != len(atl_frames) or len(src_frames) != src["frameCount"]:
                raise ValueError(layer + " frame count mismatch")
            pages = {}
            for page_index, page in enumerate(packed_layer["atlases"]):
                ET.fromstring(atlas.read(page["plist"]))
                w, h, rows = decode_png(atlas.read(page["image"]))
                if (w, h) != (page["width"], page["height"]):
                    raise ValueError("Atlas dimensions mismatch")
                pages[page_index] = (w, h, rows)
            if not pages:
                raise ValueError("Missing atlas pages")
            for index, (file_frame, atlas_frame) in enumerate(zip(src_frames, atl_frames)):
                if file_frame["time"] != atlas_frame["time"] or file_frame["name"] != atlas_frame["name"]:
                    raise ValueError(layer + " timestamp/frame name mismatch " + str(index))
                w, h, rows = decode_png(seq.read(file_frame["file"]))
                page_index = atlas_frame["atlasPage"]
                if page_index not in pages:
                    raise ValueError("Atlas page missing")
                aw, ah, atlas_rows = pages[page_index]
                rect = atlas_frame["rect"]
                x, y = rect["x"], rect["y"]
                if w != rect["w"] or h != rect["h"] or x < 0 or y < 0 or x+w > aw or y+h > ah:
                    raise ValueError("Invalid atlas frame rect")
                for yy in range(h):
                    a = rows[yy]
                    b = atlas_rows[y+yy][x*4:(x+w)*4]
                    differences += sum(a[pos:pos+4] != b[pos:pos+4] for pos in range(0, len(a), 4))
                    visible += sum(a[pos+3] > 0 for pos in range(0, len(a), 4))
                    transparent += sum(a[pos+3] == 0 for pos in range(0, len(a), 4))
                total += w*h
                frames += 1
        return {
            "schema": "FXJ_BAKE_RGBA_PARITY_V1",
            "layers": len(src["layers"]),
            "frames": frames,
            "pixelsCompared": total,
            "differentPixels": differences,
            "visiblePixels": visible,
            "transparentPixels": transparent,
            "allPixelsEqual": differences == 0,
            "sourceSeamless": False,
            "limitation": "Structural/pixel parity for these two outputs only; not WebGL2 quality, Cocos runtime, or seamless-loop acceptance",
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sequence_zip")
    parser.add_argument("atlas_zip")
    args = parser.parse_args()
    try:
        report = compare(args.sequence_zip, args.atlas_zip)
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 0 if report["allPixelsEqual"] else 2
    except (ValueError, KeyError, OSError, zlib.error, ET.ParseError) as error:
        print("FAIL: " + str(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Package the original DOS shareware and convert its status-bar face to PNG."""

import argparse
import hashlib
import io
from pathlib import Path
import struct
import zipfile
import zlib


SOURCE_SHA256 = "cacf0142b31ca1af00796b4a0339e07992ac5f21bc3f81e7532fe1b5e1b486e6"
DOSBOX_CONF = """[cpu]
cycles=fixed 20000

[sblaster]
sbtype=sb16
sbbase=220
irq=7
dma=1
oplmode=opl3

[autoexec]
mount c .
c:
DOOM.EXE
exit
"""

DEFAULT_CFG = """mouse_sensitivity 5
sfx_volume 8
music_volume 8
show_messages 1
key_right 77
key_left 75
key_up 72
key_down 80
key_strafeleft 51
key_straferight 52
key_fire 29
key_use 57
key_strafe 56
key_speed 54
use_mouse 1
mouseb_fire 0
mouseb_strafe 1
mouseb_forward 2
use_joystick 0
joyb_fire 0
joyb_strafe 1
joyb_use 3
joyb_speed 2
screenblocks 9
detaillevel 0
snd_channels 8
snd_musicdevice 2
snd_sfxdevice 3
snd_sbport 544
snd_sbirq 7
snd_sbdma 1
snd_mport 816
usegamma 0
"""


def wad_lumps(wad: bytes) -> dict[bytes, bytes]:
    signature, count, directory = struct.unpack_from("<4sII", wad)
    if signature != b"IWAD":
        raise ValueError("DOOM1.WAD is missing its IWAD header.")

    lumps = {}
    for index in range(count):
        offset, size, name = struct.unpack_from("<II8s", wad, directory + index * 16)
        name = name.rstrip(b"\0")
        if name in (b"PLAYPAL", b"STFST00"):
            lumps[name] = wad[offset : offset + size]
    return lumps


def png_chunk(kind: bytes, data: bytes) -> bytes:
    return (
        struct.pack(">I", len(data))
        + kind
        + data
        + struct.pack(">I", zlib.crc32(kind + data))
    )


def face_png(wad: bytes) -> bytes:
    lumps = wad_lumps(wad)
    palette = lumps[b"PLAYPAL"][: 256 * 3]
    patch = lumps[b"STFST00"]
    width, height = struct.unpack_from("<HH", patch)
    # One filter byte per scanline, followed by transparent RGBA pixels.
    stride = 1 + width * 4
    pixels = bytearray(stride * height)
    for column, offset in enumerate(struct.unpack_from(f"<{width}I", patch, 8)):
        # A patch column stores one or more vertical runs of opaque palette indices.
        while patch[offset] != 255:
            top, length = patch[offset : offset + 2]
            offset += 3
            for row, color in enumerate(patch[offset : offset + length], start=top):
                position = row * stride + 1 + column * 4
                pixels[position : position + 4] = palette[color * 3 : color * 3 + 3] + b"\xff"
            offset += length + 1

    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + b"".join(
        [
            png_chunk(b"IHDR", header),
            png_chunk(b"IDAT", zlib.compress(pixels, level=9)),
            png_chunk(b"IEND", b""),
        ]
    )


def write_zip_file(
    archive: zipfile.ZipFile,
    name: str,
    contents: bytes,
    timestamp: tuple[int, int, int, int, int, int] = (1980, 1, 1, 0, 0, 0),
) -> None:
    entry = zipfile.ZipInfo(name, timestamp)
    entry.create_system = 0
    entry.external_attr = 0x20
    archive.writestr(entry, contents, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="Original DOOM v1.9 doom19s.zip")
    args = parser.parse_args()
    source = args.archive.read_bytes()
    if hashlib.sha256(source).hexdigest() != SOURCE_SHA256:
        parser.error("The input does not match the original doom19s.zip used by this site.")

    with zipfile.ZipFile(io.BytesIO(source)) as outer:
        payload = outer.read("DOOMS_19.1") + outer.read("DOOMS_19.2")
        distribution_notice = outer.read("DOOMS_19.DAT")

    destination = Path(__file__).resolve().parents[1] / "public" / "doom"
    destination.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(payload)) as original:
        icon = face_png(original.read("DOOM1.WAD"))
        with zipfile.ZipFile(destination / "doom.jsdos", "w") as archive:
            for entry in original.infolist():
                write_zip_file(archive, entry.filename, original.read(entry), entry.date_time)
            write_zip_file(archive, "DOOMS_19.DAT", distribution_notice)
            write_zip_file(archive, "DEFAULT.CFG", DEFAULT_CFG.replace("\n", "\r\n").encode("ascii"))
            write_zip_file(archive, ".jsdos/dosbox.conf", DOSBOX_CONF.encode("ascii"))
    (destination / "face.png").write_bytes(icon)


if __name__ == "__main__":
    main()

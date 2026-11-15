"""
Generator model 3D (.glb) low-poly untuk produk demo meinhaus.

- Ukuran dalam METER, persis = dimensi standar produk (supabase/seed.sql) → AR skala 1:1.
- Sumbu glTF: X = lebar, Y = tinggi (atas), Z = kedalaman (depan = +Z). Alas model di Y = 0.
- Material netral kayu terang; viewer.html bisa mengganti warnanya sesuai material pilihan.

Jalankan:  python tools/models/generate_glb.py
Hasil:     tools/models/out/<product_id>/model.glb
Hanya butuh numpy.
"""
from __future__ import annotations

import json
import struct
from pathlib import Path

import numpy as np

OUT = Path(__file__).parent / "out"

WOOD = (0.45, 0.25, 0.11, 1.0)     # kayu oak, nilai LINEAR (≈ sRGB #B4895D)
DARK = (0.05, 0.035, 0.025, 1.0)   # gagang / aksen, LINEAR (≈ sRGB #3E342C)


class Model:
    def __init__(self) -> None:
        self.boxes: dict[str, list[tuple[float, ...]]] = {"wood": [], "dark": []}

    def box(self, x0, y0, z0, x1, y1, z1, mat="wood"):
        """Kotak dari sudut (x0,y0,z0) ke (x1,y1,z1), dalam meter."""
        self.boxes[mat].append((min(x0, x1), min(y0, y1), min(z0, z1), max(x0, x1), max(y0, y1), max(z0, z1)))

    def centered(self, cx, y0, cz, sx, sy, sz, mat="wood"):
        self.box(cx - sx / 2, y0, cz - sz / 2, cx + sx / 2, y0 + sy, cz + sz / 2, mat)


def box_geometry(b):
    x0, y0, z0, x1, y1, z1 = b
    faces = [  # (normal, 4 sudut berlawanan jarum jam dilihat dari luar)
        ((1, 0, 0), [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)]),
        ((-1, 0, 0), [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)]),
        ((0, 1, 0), [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)]),
        ((0, -1, 0), [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]),
        ((0, 0, 1), [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]),
        ((0, 0, -1), [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)]),
    ]
    pos, nor, idx = [], [], []
    for n, quad in faces:
        base = len(pos)
        pos += quad
        nor += [n] * 4
        idx += [base, base + 1, base + 2, base, base + 2, base + 3]
    return pos, nor, idx


def write_glb(model: Model, path: Path, name: str):
    buffer = bytearray()
    buffer_views, accessors, primitives, materials = [], [], [], []

    def add_view(data: bytes, target: int):
        while len(buffer) % 4:
            buffer.append(0)
        buffer_views.append({"buffer": 0, "byteOffset": len(buffer), "byteLength": len(data), "target": target})
        buffer.extend(data)
        return len(buffer_views) - 1

    for mat_name, color in (("wood", WOOD), ("dark", DARK)):
        boxes = model.boxes[mat_name]
        if not boxes:
            continue
        P, N, I = [], [], []
        for b in boxes:
            p, n, i = box_geometry(b)
            off = len(P)
            P += p
            N += n
            I += [k + off for k in i]
        pos = np.array(P, dtype=np.float32)
        nor = np.array(N, dtype=np.float32)
        ind = np.array(I, dtype=np.uint32)

        pv = add_view(pos.tobytes(), 34962)
        nv = add_view(nor.tobytes(), 34962)
        iv = add_view(ind.tobytes(), 34963)
        accessors += [
            {"bufferView": pv, "componentType": 5126, "count": len(pos), "type": "VEC3",
             "min": pos.min(axis=0).tolist(), "max": pos.max(axis=0).tolist()},
            {"bufferView": nv, "componentType": 5126, "count": len(nor), "type": "VEC3"},
            {"bufferView": iv, "componentType": 5125, "count": len(ind), "type": "SCALAR"},
        ]
        a = len(accessors) - 3
        materials.append({"name": mat_name, "pbrMetallicRoughness": {
            "baseColorFactor": list(color), "metallicFactor": 0.0, "roughnessFactor": 0.75 if mat_name == "wood" else 0.5}})
        primitives.append({"attributes": {"POSITION": a, "NORMAL": a + 1}, "indices": a + 2, "material": len(materials) - 1})

    while len(buffer) % 4:
        buffer.append(0)
    gltf = {
        "asset": {"version": "2.0", "generator": "meinhaus generate_glb.py"},
        "scene": 0, "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": name}],
        "meshes": [{"name": name, "primitives": primitives}],
        "materials": materials,
        "buffers": [{"byteLength": len(buffer)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    glb = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buffer))
    glb += struct.pack("<II", len(js), 0x4E4F534A) + js
    glb += struct.pack("<II", len(buffer), 0x004E4942) + bytes(buffer)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(glb)


# ---------------------------------------------------------------- bentuk furnitur
def legs(m: Model, w, d, h, t=0.04, inset=0.03):
    for sx in (-1, 1):
        for sz in (-1, 1):
            cx = sx * (w / 2 - inset - t / 2)
            cz = sz * (d / 2 - inset - t / 2)
            m.centered(cx, 0, cz, t, h, t)


def table(w, h, d, *, top=0.03, leg=0.045, drawer=False):
    m = Model()
    m.centered(0, h - top, 0, w, top, d)                     # daun meja
    legs(m, w, d, h - top, t=leg)
    apron = 0.07
    m.box(-w / 2 + 0.03, h - top - apron, d / 2 - 0.035, w / 2 - 0.03, h - top, d / 2 - 0.02)   # rangka depan
    m.box(-w / 2 + 0.03, h - top - apron, -d / 2 + 0.02, w / 2 - 0.03, h - top, -d / 2 + 0.035)
    if drawer:  # laci di sisi kanan
        dw = w * 0.35
        x1 = w / 2 - 0.08
        m.box(x1 - dw, h - top - 0.13, -d / 2 + 0.06, x1, h - top, d / 2 - 0.02)
        m.centered(x1 - dw / 2, h - top - 0.08, d / 2 - 0.01, 0.10, 0.015, 0.02, "dark")
    return m


def nightstand(w, h, d):
    m = Model()
    leg_h = 0.10
    legs(m, w, d, leg_h, t=0.035, inset=0.04)
    # gagang (1,6 cm) & muka laci (1,2 cm) tetap di dalam kedalaman d → ukuran total = d
    front = d / 2 - 0.016
    m.box(-w / 2, leg_h, -d / 2, w / 2, h, front - 0.012)     # badan
    body = h - leg_h
    gap = 0.006
    for i in range(2):                                        # 2 laci
        y0 = leg_h + gap + i * body / 2
        y1 = leg_h + (i + 1) * body / 2 - gap
        m.box(-w / 2 + 0.015, y0, front - 0.012, w / 2 - 0.015, y1, front)
        m.box(-0.04, (y0 + y1) / 2 - 0.012, front, 0.04, (y0 + y1) / 2, d / 2, "dark")
    return m


def chair(w, h, d, seat_h=0.45):
    m = Model()
    t = 0.035
    legs(m, w, d, seat_h, t=t, inset=0.02)
    m.centered(0, seat_h, 0, w, 0.035, d)                     # dudukan
    back_z = -d / 2 + 0.02 + t / 2
    for sx in (-1, 1):                                        # tiang sandaran
        m.centered(sx * (w / 2 - 0.02 - t / 2), seat_h, back_z, t, h - seat_h, t)
    m.centered(0, h - 0.10, back_z, w - 0.04, 0.09, 0.02)     # sandaran atas
    m.centered(0, seat_h + 0.18, back_z, w - 0.06, 0.04, 0.018)
    return m


def shelf(w, h, d, levels=4, back=True):
    m = Model()
    t = 0.02
    m.box(-w / 2, 0, -d / 2, -w / 2 + t, h, d / 2)            # sisi kiri/kanan
    m.box(w / 2 - t, 0, -d / 2, w / 2, h, d / 2)
    for i in range(levels + 1):                              # papan rak
        y = 0.04 + i * (h - 0.04 - t) / levels
        m.box(-w / 2 + t, y, -d / 2, w / 2 - t, y + t, d / 2)
    m.box(-w / 2 + t, 0, d / 2 - 0.03, w / 2 - t, 0.04, d / 2 - 0.01)   # plint depan
    if back:
        m.box(-w / 2 + t, 0.04, -d / 2, w / 2 - t, h, -d / 2 + 0.006)
    return m


def wardrobe(w, h, d):
    m = Model()
    plinth = 0.06
    # gagang 2 cm + pintu 2 cm tetap di dalam kedalaman d → ukuran total = d
    front = d / 2 - 0.02
    m.box(-w / 2 + 0.02, 0, -d / 2 + 0.02, w / 2 - 0.02, plinth, front - 0.04)
    m.box(-w / 2, plinth, -d / 2, w / 2, h - 0.025, front - 0.02)     # badan
    gap = 0.004
    for sx in (-1, 1):                                       # 2 pintu
        x0, x1 = (gap / 2, w / 2 - 0.004) if sx > 0 else (-w / 2 + 0.004, -gap / 2)
        m.box(x0, plinth + 0.004, front - 0.02, x1, h - 0.029, front)
        cx = sx * 0.04
        m.box(cx - 0.008, plinth + (h - plinth) * 0.45 - 0.11, front, cx + 0.008, plinth + (h - plinth) * 0.45 + 0.11, d / 2, "dark")
    m.box(-w / 2, h - 0.025, -d / 2, w / 2, h, front)          # list atas
    return m


def desk_shelf(w, h, d):
    """Meja dengan rak terbuka di bawah (Meja Rak Sela)."""
    m = Model()
    t = 0.025
    m.box(-w / 2, h - t, -d / 2, w / 2, h, d / 2)               # daun meja
    m.box(-w / 2, 0, -d / 2, -w / 2 + t, h - t, d / 2)          # sisi
    m.box(w / 2 - t, 0, -d / 2, w / 2, h - t, d / 2)
    for y in (0.03, (h - t) * 0.36, (h - t) * 0.68):           # 3 rak
        m.box(-w / 2 + t, y, -d / 2, w / 2 - t, y + 0.02, d / 2 - 0.01)
    m.box(-w / 2 + t, 0.03, -d / 2, w / 2 - t, h - t, -d / 2 + 0.006)
    return m


# id produk → (nama, pembuat, (lebar, tinggi, dalam) cm) — sesuai default di supabase/seed.sql
PRODUCTS = {
    "bbbbbbb1-0000-0000-0000-000000000001": ("Meja Kerja Minimalis", lambda w, h, d: table(w, h, d, drawer=True), (120, 75, 60)),
    "bbbbbbb1-0000-0000-0000-000000000002": ("Rak Buku Terbuka", lambda w, h, d: shelf(w, h, d, levels=4), (80, 160, 30)),
    "bbbbbbb1-0000-0000-0000-000000000003": ("Lemari Pakaian 2 Pintu", wardrobe, (100, 190, 55)),
    "bbbbbbb1-0000-0000-0000-000000000004": ("Kursi Makan Aruna", chair, (45, 85, 50)),
    "bbbbbbb1-0000-0000-0000-000000000005": ("Meja Samping Nara", nightstand, (45, 55, 40)),
    "bbbbbbb1-0000-0000-0000-000000000006": ("Meja Rak Sela", desk_shelf, (80, 110, 35)),
    "bbbbbbb1-0000-0000-0000-000000000007": ("Meja Makan Aruna", lambda w, h, d: table(w, h, d, top=0.04, leg=0.06), (160, 75, 90)),
}


if __name__ == "__main__":
    for pid, (name, build, (w, h, d)) in PRODUCTS.items():
        model = build(w / 100, h / 100, d / 100)
        out = OUT / pid / "model.glb"
        write_glb(model, out, name)
        n = sum(len(v) for v in model.boxes.values())
        print(f"{name:26s} {w}x{h}x{d} cm  {n:2d} balok  {out.stat().st_size/1024:5.1f} KB  -> {out.relative_to(OUT.parent)}")

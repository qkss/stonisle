# Texture a white mesh from turnaround views: fit each view to the mesh silhouette, then give every face
# the view that actually sees it (facing it AND inside that view's drawn silhouette). numpy + PIL only.
# usage: python3 bake4.py change-30k.glb <dir with view-front/back/side.png> out.glb
import sys, json, struct, io, numpy as np
from PIL import Image, ImageFilter
src, views, out = sys.argv[1:4]
b = open(src, 'rb').read(); jl = struct.unpack_from('<I', b, 12)[0]; js = json.loads(b[20:20+jl]); bin0 = 28 + jl
DT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def read(i):
    a = js['accessors'][i]; v = js['bufferViews'][a['bufferView']]
    return np.frombuffer(b, DT[a['componentType']], a['count'] * NC[a['type']], bin0 + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1)
Ps, Fs, base = [], [], 0
for mesh in js['meshes']:
    for pr in mesh['primitives']:
        p = read(pr['attributes']['POSITION']).astype(np.float64); Ps.append(p); Fs.append(read(pr['indices']).reshape(-1, 3).astype(np.int64) + base); base += len(p)
P = np.concatenate(Ps); F = np.concatenate(Fs)
mn, mx = P.min(0), P.max(0); P = P - [(mn[0]+mx[0])/2, mn[1], (mn[2]+mx[2])/2]; P *= 1.9 / (mx[1]-mn[1])   # same normalisation as before: joints stay valid
fn = np.cross(P[F[:, 1]]-P[F[:, 0]], P[F[:, 2]]-P[F[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
FC = P[F].mean(1)
key = {}; rep = np.array([key.setdefault(tuple(q), i) for i, q in enumerate(np.round(P, 5))]); par = np.arange(len(P))
def find(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for f in F: a0 = find(rep[f[0]]); par[find(rep[f[1]])] = a0; par[find(rep[f[2]])] = a0
roots = np.array([find(rep[f[0]]) for f in F]); u_, c_ = np.unique(roots, return_counts=True)
tail = roots != u_[c_.argmax()]                            # loose sheets = trailing ribbon
bow = ~tail & (-FC[:, 0] > .38) & (FC[:, 1] > 1.05)        # final x = -x here
keep = ~tail; F, fn, FC, bow = F[keep], fn[keep], FC[keep], bow[keep]; tail = np.zeros(len(F), bool)   # loose sheets are broken bits: dropped, the game draws one continuous ribbon instead
ribbon = bow
print('ribbon faces', int(tail.sum()), 'tail +', int(bow.sum()), 'bow')
S = 720
def load(n):  # pad onto an S x S canvas, alpha mask
    im = Image.open(f'{views}/view-{n}.png').convert('RGBA'); c = Image.new('RGBA', (S, S)); c.paste(im, ((S-im.width)//2, (S-im.height)//2)); return c
imgs = {n: load(n) for n in ['front', 'back', 'side']}
horiz = {'front': lambda Q: Q[:, 0], 'back': lambda Q: -Q[:, 0], 'side': lambda Q: -Q[:, 2]}   # screen-right axis for each view
def fit(n):  # uniform scale + offset so the projected mesh best overlaps the drawn silhouette (IoU, coarse grid at 1/4 res)
    k = 4; A = np.asarray(imgs[n].resize((S//k, S//k)))[..., 3] > 127; h, y = horiz[n](P), P[:, 1]
    best = (-1, None)
    def score(s, dx, dy):
        u = np.round((h * s + dx) / k).astype(int); v = np.round((-y * s + dy) / k).astype(int); ok = (u >= 0) & (v >= 0) & (u < S//k) & (v < S//k)
        M = np.zeros_like(A); M[v[ok], u[ok]] = True; M = np.asarray(Image.fromarray(M.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(3))) > 0
        return (M & A).sum() / max((M | A).sum(), 1)
    ys, xs = np.nonzero(np.asarray(imgs[n])[..., 3] > 127); s0 = (ys.max()-ys.min()) / 1.9
    for s in s0 * np.linspace(.9, 1.1, 9):
        for dx in S/2 + np.linspace(-60, 60, 13):
            for dy in ys.max() + np.linspace(-30, 30, 7):
                sc = score(s, dx, dy)
                if sc > best[0]: best = (sc, (s, dx, dy))
    s, dx, dy = best[1]
    for _ in range(2):  # refine
        for s2 in s * np.linspace(.97, 1.03, 7):
            for dx2 in dx + np.linspace(-8, 8, 9):
                for dy2 in dy + np.linspace(-8, 8, 9):
                    sc = score(s2, dx2, dy2)
                    if sc > best[0]: best = (sc, (s2, dx2, dy2))
        s, dx, dy = best[1]
    print(n, 'IoU %.3f' % best[0]); fit.last = best[0]; return best[1]
maps = {}
for n in imgs:  # the drawing may be mirrored relative to our guess: try both and keep the better fit
    h0 = horiz[n]; r1 = fit(n); sc1 = fit.last
    horiz[n] = lambda Q, h0=h0: -h0(Q); r2 = fit(n)
    if fit.last > sc1: maps[n] = r2
    else: horiz[n] = h0; maps[n] = r1
alpha = {n: np.asarray(imgs[n].filter(ImageFilter.MinFilter(5)))[..., 3] > 127 for n in imgs}   # eroded: stay off the outline
def proj(n, Q): s, dx, dy = maps[n]; return horiz[n](Q) * s + dx, -Q[:, 1] * s + dy
def inside(n, Q):
    u, v = proj(n, Q); ui, vi = np.clip(np.round(u).astype(int), 0, S-1), np.clip(np.round(v).astype(int), 0, S-1); return alpha[n][vi, ui]
# candidate views per face, ordered by how squarely they face it; side image serves both +x and -x (mirrored)
facing = np.c_[fn[:, 2], -fn[:, 2], np.abs(fn[:, 0])]; names = ['front', 'back', 'side']
ins = np.c_[[inside(n, FC) for n in names]].T
score = facing + (ins * 2) * (facing > 0.05)          # prefer views that see the face and contain it
view = score.argmax(1)
print('faces outside every view:', int((~ins.any(1)).sum()), 'of', len(F))
# atlas: three S x S tiles, transparent pixels filled with nearby colour
def fill(img):
    a = np.asarray(img).astype(np.float32); al = (a[..., 3:] > 127).astype(np.float32); rgb = a[..., :3] * al
    for r in (2, 4, 8, 16, 32, 64, 128, 256, 512):
        bl = lambda x: np.asarray(Image.fromarray(x.astype(np.uint8)).filter(ImageFilter.BoxBlur(r))).astype(np.float32)
        brgb, bal = bl(rgb), bl(al[..., 0] * 255)[..., None] / 255
        m = (al == 0) & (bal > 0.01); rgb = np.where(m, brgb / np.maximum(bal, 1e-3), rgb); al = np.where(m, 1.0, al)
    return np.clip(rgb, 0, 255)
yy, xx = np.mgrid[0:S, 0:S] / S   # ribbon silk: the drawing's mint colour with soft folds (the drawn ribbons are too translucent to sample)
fold = np.sin(xx * 40 + np.sin(yy * 9) * 2) * 9 + np.sin(yy * 23) * 4
tile = np.clip(np.array([168, 212, 201], np.float32) + fold[..., None], 0, 255)
atlas = np.concatenate([fill(imgs[n]) for n in names] + [tile], 1)
V = P[F].reshape(-1, 3); vw = np.repeat(view, 3); UV = np.zeros((len(V), 2))
for i, n in enumerate(names):
    k = (vw == i) & ~np.repeat(ribbon, 3); u, v = proj(n, V[k]); UV[k] = np.c_[(np.clip(u, 0, S-1) + i*S) / (4*S), np.clip(v, 0, S-1) / S]
k = np.repeat(ribbon, 3); h = np.where(np.abs(V[k, 0]) > np.abs(V[k, 2]), V[k, 2], V[k, 0])   # ribbon: flat swatch mapping, one patch per ~12cm
hy = V[k, 1]; UV[k] = np.c_[(3 + .01 + .98 * (h - h.min()) / np.ptp(h)) / 4, .01 + .98 * (hy - hy.min()) / np.ptp(hy)]   # continuous across the whole ribbon: the tile itself repeats the patch
RIB = np.repeat(np.where(tail, 1.0, np.where(bow, 2.0, 0.0)), 3).astype(np.float32)   # 1 tail, 2 bow: the game hangs these on their own bones
V[:, 0] *= -1; V[:, 2] *= -1   # face -z like the avatars
buf = io.BytesIO(); Image.fromarray(atlas.astype(np.uint8)).save(buf, 'JPEG', quality=88); jpg = buf.getvalue()
pos, uvb, rib = V.astype(np.float32).tobytes(), UV.astype(np.float32).tobytes(), RIB.tobytes()
pad = lambda x: x + b'\0' * (-len(x) % 4); parts = [pad(pos), pad(uvb), pad(jpg), pad(rib)]; o1 = len(parts[0]); o2 = o1 + len(parts[1]); o3 = o2 + len(parts[2]); blob = b''.join(parts)
g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
     'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'TEXCOORD_0': 1, '_RIBBON': 2}, 'material': 0}]}],
     'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}], 'textures': [{'source': 0}], 'images': [{'bufferView': 2, 'mimeType': 'image/jpeg'}],
     'buffers': [{'byteLength': len(blob)}],
     'bufferViews': [{'buffer': 0, 'byteOffset': 0, 'byteLength': len(pos)}, {'buffer': 0, 'byteOffset': o1, 'byteLength': len(uvb)}, {'buffer': 0, 'byteOffset': o2, 'byteLength': len(jpg)}, {'buffer': 0, 'byteOffset': o3, 'byteLength': len(rib)}],
     'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(V), 'type': 'VEC3', 'min': V.min(0).tolist(), 'max': V.max(0).tolist()}, {'bufferView': 1, 'componentType': 5126, 'count': len(V), 'type': 'VEC2'}, {'bufferView': 3, 'componentType': 5126, 'count': len(V), 'type': 'SCALAR'}]}
jb = json.dumps(g).encode(); jb += b' ' * (-len(jb) % 4)
open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(jb) + len(blob)) + struct.pack('<II', len(jb), 0x4E4F534A) + jb + struct.pack('<II', len(blob), 0x004E4942) + blob)
print(len(V)//3, 'faces ->', out)

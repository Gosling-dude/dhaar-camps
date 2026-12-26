"""Makes the footer's picture, its depth masks and the skyline cut from the Moila road photograph.
usage: python build-footer.py <original.jpg>      (needs numpy, scipy, pillow and cwebp)
Original: Ashish Gupta, CC BY 2.0, see CREDITS.md. Nothing is painted in: the lines are traced from the photo."""
import subprocess, sys, tempfile, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public', 'media')
im = Image.open(sys.argv[1]).convert('RGB')
im = im.crop((0, 200, im.width, im.height))
a = np.asarray(im).astype(float) / 255
H, W, _ = a.shape
L = a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11

def seam(score, lo, hi, step=3, bend=.015):
    """best left-to-right line through score, between rows lo and hi"""
    s = score[lo:hi]; n = s.shape[0]
    cost = np.empty_like(s); back = np.zeros(s.shape, int); cost[:, 0] = s[:, 0]
    for x in range(1, W):
        best = np.full(n, -1e9)
        for d in range(-step, step + 1):
            prev = np.full(n, -1e9)
            if d >= 0: prev[d:] = cost[:n - d, x - 1]
            else: prev[:d] = cost[-d:, x - 1]
            prev -= bend * abs(d)
            m = prev > best; best[m] = prev[m]; back[m, x] = -d
        cost[:, x] = best + s[:, x]
    y = np.empty(W, int); y[-1] = cost[:, -1].argmax()
    for x in range(W - 1, 0, -1): y[x - 1] = y[x] + back[y[x], x]
    return y + lo

def step_score(ch, k):  # brighter above than below, over k rows
    c = np.cumsum(np.pad(ch, ((k + 1, k), (0, 0)), mode='edge'), 0)
    up = (c[k:-k] - c[:-2 * k])[:H] / k
    dn = (c[2 * k:] - c[k:-k])[:H] / k
    return up - dn

blue = nd.gaussian_filter(a[..., 2], (0, .6))
y0 = lambda f: int(f * 1633) - 200
score = step_score(blue, 9)
xa, xb = int(W * .737), int(W * .787)
score[int(H * .4875):, xa:xb] -= 1          # a small wooded hump here; keep the line from dropping behind it
ridge = seam(score, y0(.505), y0(.585))

yy = np.arange(H)[:, None]
m_ridge = nd.gaussian_filter(np.clip(yy - ridge[None] + .5, 0, 1), .7)
# rock and snow have grain and cloud has none, which is what tells white peaks from white sky
grain = nd.gaussian_filter(np.abs(L - nd.gaussian_filter(L, 5)), 9)
m_range = np.clip((grain - .012) / .02, 0, 1)
m_range = np.where(yy < y0(.335), 0, np.where(yy > y0(.43), 1, m_range))
m_range = nd.gaussian_filter(m_range, 5)

def webp(arr, name, q, w):
    p = Image.fromarray((np.clip(arr, 0, 1) * 255).astype('uint8'))
    p = p.resize((w, round(p.height * w / p.width)), Image.LANCZOS)
    t = tempfile.mktemp('.png'); p.save(t)
    subprocess.run(['cwebp', '-quiet', '-q', str(q), '-m', '6', t, '-o', os.path.join(OUT, name)], check=True)
    os.remove(t); print(name, p.size, os.path.getsize(os.path.join(OUT, name)))

for w in (2400, 1400): webp(a, f'foot-range-{w}.webp', 74, w)
webp(np.concatenate([m_ridge, m_range]), 'foot-masks.webp', 60, 1600)

# the same ridge line, as the cut that opens the footer
xs = np.linspace(0, W - 1, 260).astype(int); p = nd.gaussian_filter1d(ridge.astype(float), 1.5)[xs]
p = (p - p.min()) / (p.max() - p.min()) * 88 + 14
print('edge:', 'M0 121V%.1f' % p[0] + ''.join('L%.1f %.1f' % (x / (W - 1) * 1440, y) for x, y in zip(xs[1:], p[1:])) + 'V121z', file=open(sys.argv[2], 'w') if len(sys.argv) > 2 else sys.stdout)
if len(sys.argv) > 3:
    d = a.copy()
    for x in range(W):
        d[ridge[x] - 1:ridge[x] + 2, x] = [1, 0, 0]
    d[..., 0] = np.maximum(d[..., 0], m_range * .8 * (1 - m_ridge))
    Image.fromarray((d * 255).astype('uint8')).crop((0, 300, W, 1433)).resize((1500, 694)).save(sys.argv[3])

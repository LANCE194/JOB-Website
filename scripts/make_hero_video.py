"""Render a seamless, looping abstract "aurora + constellation" background video.

Every time-dependent term is periodic over the clip length, so the last frame
flows straight back into the first. Output: MP4 (H.264) + WebM (VP9) + poster JPG.

usage: python make_hero_video.py <out_dir>
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
import imageio_ffmpeg

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)

W, H = 1280, 720
FPS = 30
SECONDS = 12
FRAMES = FPS * SECONDS
TAU = 2 * np.pi
rng = np.random.default_rng(7)

# palette (linear-ish 0..1)
BG = np.array([7, 11, 20]) / 255
BLUE = np.array([79, 140, 255]) / 255
CYAN = np.array([34, 211, 238]) / 255
VIOLET = np.array([124, 92, 255]) / 255

xs = np.linspace(0, 1, W, dtype=np.float32)[None, :]
ys = np.linspace(0, 1, H, dtype=np.float32)[:, None]
aspect = W / H

# ribbons: (base y, amplitude, x-freq, time-cycles, width, color, strength, phase)
RIBBONS = [
    (0.34, 0.10, 1.3, 1, 0.060, BLUE, 0.85, 0.0),
    (0.42, 0.08, 2.1, -1, 0.040, CYAN, 0.55, 1.7),
    (0.30, 0.12, 0.9, 2, 0.090, VIOLET, 0.40, 3.1),
    (0.55, 0.07, 1.7, -2, 0.050, BLUE, 0.35, 4.4),
]

# soft vertical "curtain" modulation so ribbons read like aurora, not lines
def curtain(theta, seed):
    return 0.55 + 0.45 * np.sin(xs * TAU * 3.0 + np.sin(xs * TAU * 1.1 + theta + seed) * 2.0 + theta * 2)

# bokeh particles drifting upward, wrapping seamlessly (integer cycles per loop)
N = 70
p_x = rng.uniform(0, 1, N)
p_y0 = rng.uniform(0, 1, N)
p_cycles = rng.integers(1, 3, N)            # how many times it crosses the screen per loop
p_wob = rng.uniform(0.004, 0.02, N)
p_wob_k = rng.integers(1, 4, N)
p_phase = rng.uniform(0, TAU, N)
p_r = rng.uniform(1.2, 4.5, N)              # px radius
p_a = rng.uniform(0.15, 0.6, N)
p_col = np.where(rng.uniform(0, 1, N)[:, None] < 0.6, BLUE, CYAN)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# constellation: nodes orbit small Lissajous loops (integer frequencies = seamless),
# and every pair closer than LINK px is joined by a line that fades with distance.
# Weighted to the right half, so the busy part sits away from the hero copy.
K = 46
LINK = 175.0
n_x = np.concatenate([rng.uniform(0.0, 0.5, K // 4), rng.uniform(0.38, 1.0, K - K // 4)]) * W
n_y = rng.uniform(0.04, 0.96, K) * H
n_ax = rng.uniform(30, 85, K)
n_ay = rng.uniform(25, 70, K)
n_fx = rng.integers(1, 3, K)
n_fy = rng.integers(1, 3, K)
n_ph = rng.uniform(0, TAU, K)
n_col = np.where(rng.uniform(0, 1, K)[:, None] < 0.55, CYAN, BLUE)
n_dim = np.where(n_x < W * 0.45, 0.45, 1.0)      # quieter behind the text column


def constellation(img, theta):
    px = n_x + n_ax * np.sin(theta * n_fx + n_ph)
    py = n_y + n_ay * np.cos(theta * n_fy + n_ph * 1.7)
    # lines
    for a in range(K):
        for b in range(a + 1, K):
            dx, dy = px[b] - px[a], py[b] - py[a]
            dist = (dx * dx + dy * dy) ** 0.5
            if dist > LINK or dist < 1:
                continue
            alpha = (1 - dist / LINK) ** 1.5 * 0.42 * min(n_dim[a], n_dim[b])
            x0, x1 = int(max(min(px[a], px[b]) - 2, 0)), int(min(max(px[a], px[b]) + 3, W))
            y0, y1 = int(max(min(py[a], py[b]) - 2, 0)), int(min(max(py[a], py[b]) + 3, H))
            if x1 <= x0 or y1 <= y0:
                continue
            gx, gy = xx[y0:y1, x0:x1] - px[a], yy[y0:y1, x0:x1] - py[a]
            t = np.clip((gx * dx + gy * dy) / (dist * dist), 0, 1)
            d2 = (gx - t * dx) ** 2 + (gy - t * dy) ** 2
            line = np.exp(-d2 / 0.9) * alpha
            col = (n_col[a] + n_col[b]) * 0.5
            img[y0:y1, x0:x1] += line[..., None] * col
    # nodes: bright core + soft halo, gently pulsing
    for a in range(K):
        r = 7
        x0, x1 = int(max(px[a] - r * 3, 0)), int(min(px[a] + r * 3, W))
        y0, y1 = int(max(py[a] - r * 3, 0)), int(min(py[a] + r * 3, H))
        if x1 <= x0 or y1 <= y0:
            continue
        d2 = (xx[y0:y1, x0:x1] - px[a]) ** 2 + (yy[y0:y1, x0:x1] - py[a]) ** 2
        pulse = 0.75 + 0.25 * np.sin(theta * 2 + n_ph[a])
        glow = (np.exp(-d2 / 3.0) * 0.9 + np.exp(-d2 / 40.0) * 0.18) * pulse * n_dim[a]
        img[y0:y1, x0:x1] += glow[..., None] * (n_col[a] * 0.7 + 0.3)

# static vignette + faint lower glow
vx = (xs - 0.5) * aspect
vy = ys - 0.45
vignette = np.clip(1.15 - (vx ** 2 + vy ** 2) * 1.1, 0.25, 1.0)[..., None]

# faint perspective grid in the lower third, scrolling toward the viewer
horizon = 0.62


def grid(theta):
    g = np.zeros((H, W), np.float32)
    below = ys > horizon
    d = np.clip(ys - horizon, 1e-3, None)
    z = 0.08 / d                               # depth
    phase = theta / TAU                        # 0..1 over the loop
    rows = np.abs(((z + phase * 2) % 1.0) - 0.5)
    line_r = np.exp(-(rows / (0.02 + 0.02 / z.clip(1))) ** 2)
    cols = np.abs((((xs - 0.5) / d * 0.12) % 1.0) - 0.5)
    line_c = np.exp(-(cols / 0.03) ** 2)
    fade = np.clip((ys - horizon) / (1 - horizon), 0, 1) ** 1.2
    g = np.where(below, (line_r * 0.6 + line_c * 0.6) * fade, 0)
    return g.astype(np.float32)


def frame(f):
    theta = TAU * f / FRAMES
    img = np.broadcast_to(BG, (H, W, 3)).astype(np.float32).copy()

    for i, (y0, amp, kx, cyc, width, col, strength, ph) in enumerate(RIBBONS):
        center = (
            y0
            + amp * np.sin(xs * TAU * kx * 0.5 + theta * cyc + ph)
            + amp * 0.45 * np.sin(xs * TAU * kx * 1.3 - theta * (cyc + 1) + ph * 2)
        )
        d = (ys - center) / width
        band = np.exp(-d * d)
        # aurora curtains hang *below* the ribbon edge: add a long soft tail downward
        tail = np.where(ys > center, np.exp(-((ys - center) / (width * 4)) ** 2) * 0.35, 0)
        inten = (band + tail) * curtain(theta, i * 1.3) * strength
        img += inten[..., None] * col * 0.9

    # grid
    img += grid(theta)[..., None] * (BLUE * 0.10)

    constellation(img, theta)

    # particles
    for j in range(N):
        px = (p_x[j] + p_wob[j] * np.sin(theta * p_wob_k[j] + p_phase[j])) * W
        py = ((p_y0[j] - theta / TAU * p_cycles[j]) % 1.0) * (H + 40) - 20
        r = p_r[j]
        x0, x1 = int(max(px - r * 4, 0)), int(min(px + r * 4, W))
        y0_, y1 = int(max(py - r * 4, 0)), int(min(py + r * 4, H))
        if x1 <= x0 or y1 <= y0_:
            continue
        twinkle = 0.65 + 0.35 * np.sin(theta * 3 + p_phase[j])
        sub = ((xx[y0_:y1, x0:x1] - px) ** 2 + (yy[y0_:y1, x0:x1] - py) ** 2) / (r * r)
        img[y0_:y1, x0:x1] += (np.exp(-sub) * p_a[j] * twinkle)[..., None] * p_col[j]

    img *= vignette
    # soft tone-map so overlaps glow instead of clipping
    img = 1 - np.exp(-img * 1.6)
    img = img / (1 - np.exp(-1.6))
    # tiny dither to avoid banding in the dark gradients
    img += rng.uniform(-0.6, 0.6, img.shape).astype(np.float32) / 255
    return (np.clip(img, 0, 1) * 255).astype(np.uint8)


ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
cmd = [
    ffmpeg, '-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
    # H.264 for Safari/iOS
    '-map', '0', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p',
    '-profile:v', 'high', '-movflags', '+faststart', '-an', str(OUT / 'hero-loop.mp4'),
    # VP9 for everyone else (smaller)
    '-map', '0', '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-row-mt', '1',
    '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p', '-an', str(OUT / 'hero-loop.webm'),
]
proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
for f in range(FRAMES):
    proc.stdin.write(frame(f).tobytes())
    if f % 60 == 0:
        print(f'frame {f}/{FRAMES}', flush=True)
proc.stdin.close()
proc.wait()

# poster = first frame (also what reduced-motion / data-saver visitors see)
subprocess.run(
    [ffmpeg, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
     '-i', '-', '-frames:v', '1', '-q:v', '4', str(OUT / 'hero-poster.jpg')],
    input=frame(0).tobytes(), check=True,
)
for p in sorted(OUT.iterdir()):
    print(p.name, round(p.stat().st_size / 1024), 'KB')

import json
import numpy as np
import torch
from PIL import Image
from rembg import remove
from transformers import pipeline

IMAGE_PATH = "me.jpeg"
OUTPUT_PATH = "public/assets/portrait-points.json"
NUM_POINTS = 16000
SCALE = 4.5          # Overall bust height in 3D units (increase to zoom in more)
DEPTH_SCALE = 1.65   # 3D facial relief depth
BUST_RATIO = 0.75    # Keeps top 75% of cutout (head + shoulders); set to 1.0 for full torso

device = 0 if torch.cuda.is_available() else -1
print(f"Running depth estimation on: {'CUDA GPU' if device == 0 else 'CPU'}")

# 1. Remove background to isolate person
raw_img = Image.open(IMAGE_PATH).convert("RGB")
cutout = remove(raw_img).convert("RGBA")
alpha = np.array(cutout)[:, :, 3]

# 2. Estimate depth map
depth_pipe = pipeline(
    task="depth-estimation",
    model="depth-anything/Depth-Anything-V2-Small-hf",
    device=device,
)
depth_map = np.array(depth_pipe(raw_img)["depth"], dtype=np.float32)

# 3. Tightly crop to head + shoulders bounding box
ys, xs = np.where(alpha > 140)
min_y, max_y = ys.min(), ys.max()
cutoff_y = min_y + (max_y - min_y) * BUST_RATIO

keep = ys <= cutoff_y
ys, xs = ys[keep], xs[keep]

min_x, max_x = xs.min(), xs.max()
fg_w = max(1, max_x - min_x)
fg_h = max(1, cutoff_y - min_y)
aspect = fg_w / fg_h

indices = np.random.choice(len(xs), size=min(NUM_POINTS, len(xs)), replace=False)

# Percentile normalization prevents edge outliers from flattening facial features
fg_depth = depth_map[ys[indices], xs[indices]]
d_min, d_max = np.percentile(fg_depth, 2), np.percentile(fg_depth, 98)
d_norm = np.clip((fg_depth - d_min) / (d_max - d_min + 1e-6), 0.0, 1.0)

points = []
for idx, d in zip(indices, d_norm):
    nx = (((xs[idx] - min_x) / fg_w) - 0.5) * SCALE * aspect
    ny = (0.5 - ((ys[idx] - min_y) / fg_h)) * SCALE + 0.05
    nz = (d - 0.5) * DEPTH_SCALE
    points.extend([round(float(nx), 4), round(float(ny), 4), round(float(nz), 4)])

with open(OUTPUT_PATH, "w") as f:
    json.dump(points, f)

print(f"Saved {len(points) // 3} 3D points to {OUTPUT_PATH}")
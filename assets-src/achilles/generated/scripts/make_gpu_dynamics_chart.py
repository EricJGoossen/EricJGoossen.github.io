"""Time for one dynamics pass against environment count: CPU (SSE, AVX2) and GPU.

    python3 make_gpu_dynamics_chart.py <output.svg>

Values are Eric's (cuAchilles PR #2): three robots per environment, best of five runs,
one thread of a Ryzen 7 7800X3D against an RTX 5080. Dynamics only.
"""
import sys
from svgchart import Chart

ENVS = [1, 64, 1024, 4096, 8192]
SSE = [0.017, 0.30, 4.9, 23, 56]
AVX2 = [0.022, 0.18, 2.9, 15, 38]
GPU = [0.14, 0.22, 0.40, 0.47, 1.3]

c = Chart("Time for one dynamics pass on the CPU and the GPU",
          "Milliseconds for one dynamics pass, by number of environments of three robots each, both on log scales; lower is better. "
          "At 1, 64, 1,024, 4,096 and 8,192 environments: one CPU thread with SSE takes 0.017, 0.30, 4.9, 23 and 56 ms; "
          "one CPU thread with AVX2 takes 0.022, 0.18, 2.9, 15 and 38 ms; the GPU takes 0.14, 0.22, 0.40, 0.47 and 1.3 ms.",
          h=430, mt=92, mr=92)  # headroom: the site's full-screen button covers the top right corner
c.xscale(1, 8192, log=True); c.yscale(0.01, 100, log=True)
c.axes(ENVS, [0.01, 0.1, 1, 10, 100], "environments (log scale)", "ms per dynamics pass (log scale, lower is better)",
       xfmt=lambda v: f"{v:,}", yfmt=lambda v: f"{v:g}")
# Direct labels sit at each line's right end; the two CPU ones are nudged apart.
for name, ys, var, dy in (("CPU, SSE", SSE, "--s2", 0), ("CPU, AVX2", AVX2, "--s3", 9), ("GPU", GPU, "--s1", 4)):
    c.line(ENVS, ys, var, width=2)
    for x, y in zip(ENVS, ys):
        c.body.append(f'<circle cx="{c.X(x):.1f}" cy="{c.Y(y):.1f}" r="4.5" style="fill:var({var})"/>')
    c.body.append(f'<text class="s b" style="fill:var({var})" x="{c.X(ENVS[-1]) + 11:.1f}" y="{c.Y(ys[-1]) + dy:.1f}">{name}</text>')
open(sys.argv[1], "w").write(c.svg())

---
title: First dynamics on the GPU
date: 2026-12-30 12:00:00
summary: "The dynamics pass now runs in CUDA: about 31× faster than one AVX2 CPU thread at 4,096 environments, and about 8× slower than one CPU thread for a single one."
short: "First GPU dynamics"
skillTags: [C++, Performance & SIMD, Kinematics & Dynamics]
info:
  language: [C++20, CUDA]
  tools: [CUDA, GoogleTest, Docker]
  hardware: Desktop (RTX 5080)
  role: Design and review
  status: In main
links:
  - label: "Pull request"
    url: "https://github.com/EricJGoossen/cuAchilles/pull/2"
---
{# From Eric (Dec 30): text, facts and numbers. No `loc:` on purpose: Claude wrote most of this PR, so it stays out of "lines of code I wrote" (don't add it to assets-src/loc/count.py). Dynamics only: the full step still runs on the CPU, and nothing here was measured against MuJoCo. The SSE and AVX2 times are one CPU thread; "about 8× slower" is against SSE, the faster of the two at one environment. #}
{% row "images/tree-gather.mp4", "Two panels, each a parent with two children carrying forces of 3 and 5. Left, adding into the parent: both children read the parent's total of 0 at the same moment, work out 0 + 3 and 0 + 5, and write back; the 5 overwrites the 3, so the total ends at 5 and the 3 is crossed out and marked lost. Right, parent gathers: the children write 3 and 5 into their own boxes, then the parent reads both and its total is 8", { poster: "images/tree-gather.jpg", caption: "Two children passing force to their parent at once. Left: one update is lost. Right: each child writes its own row, then the parent sums them." } %}
Achilles was designed with a GPU port in mind, and this is the first piece of it: the dynamics pass now runs in CUDA. The full simulation step still runs on the CPU while I move the other passes over.

Each GPU thread walks one robot part, and parts are processed one attachment depth at a time. The hard part is passing forces up the tree. On the CPU, each child added its force straight into its parent, but on a GPU two children can do that at once and one force is lost. Now each child writes only to its own row, and the parent adds up its children's. Any operation that writes outside its own row won't compile for these passes.
{% endrow %}

{% row "images/gpu-dynamics-speed.svg", "Line chart, log scale on both axes, of the time for one dynamics pass by number of environments; lower is better. At 1, 64, 1,024, 4,096 and 8,192 environments, one CPU thread with SSE takes 0.017, 0.30, 4.9, 23 and 56 ms, and with AVX2 0.022, 0.18, 2.9, 15 and 38 ms. The GPU takes 0.14, 0.22, 0.40, 0.47 and 1.3 ms: slowest at one environment, about even at 64, and far below both CPU lines from 1,024 up.", { caption: "Time for one dynamics pass, three robots per environment, best of five runs. CPU: one thread of a Ryzen 7 7800X3D. GPU: RTX 5080. Dynamics only, without collisions or contacts." } %}
For one environment of three robots, the GPU is about 8× slower than a single CPU thread. The two are about even at 64 environments, and at 4,096 the GPU is about 31× faster than one AVX2 thread: 0.47 ms against 15 ms. Its results match the CPU's to within about one part in a million.
{% endrow %}

// Frames for tree-gather.mp4: two children passing force to one parent at once.
// Left, both add into the parent and one update is lost; right, each writes its
// own row and the parent sums them.
//
//   node make_tree_gather_frames.mjs <empty output folder>     (from the repo root)
//
// Writes 0000.png... at 30 fps (10 s) and poster.png. Then, with ffmpeg:
//   ffmpeg -framerate 30 -i %04d.png -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -movflags +faststart tree-gather.mp4
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { Resvg } = createRequire(path.resolve("package.json"))("@resvg/resvg-js");

const OUT = process.argv[2], FPS = 30, SECONDS = 10, W = 960, H = 600;
const C = { bg: "#1f1e1c", text: "#f2f1ef", muted: "#a39d97", line: "#57534e", box: "#2a2826",
            a: "#d95926", b: "#3987e5", good: "#2fbf8a", bad: "#ff6b6b" };

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const ramp = (t, from, to) => ease((t - from) / (to - from));
const mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

const text = (x, y, s, { size = 28, fill = C.text, weight = 400, o = 1 } = {}) =>
  o <= 0 ? "" : `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" opacity="${o}" text-anchor="middle">${s}</text>`;
const box = (x, y, w, h, stroke, { o = 1, dash = "", fill = C.box, sw = 3 } = {}) =>
  `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${o}"${dash && ` stroke-dasharray="${dash}"`}/>`;
const token = ([x, y], s, fill, o = 1) =>
  o <= 0 ? "" : `<g opacity="${o}"><circle cx="${x}" cy="${y}" r="25" fill="${fill}"/><text x="${x}" y="${y + 11}" font-size="31" font-weight="700" fill="#fff" text-anchor="middle">${s}</text></g>`;

const P = [240, 160], KIDS = [[115, 440], [365, 440]], MID = [[115, 300], [365, 300]];
const FORCE = [3, 5], COLOR = [C.a, C.b];

function frame(t) {
  // The last 0.6 s fades back to the opening state, so the loop has no jump.
  const keep = 1 - ramp(t, 9.4, 9.95);
  const step = (from, to) => ramp(t, from, from + 0.25) * (1 - ramp(t, to - 0.25, to));
  let L = "", R = "";

  // Shared scenery: connectors, parent, children.
  const base = (title) =>
    text(240, 58, title, { size: 32, weight: 700 }) +
    KIDS.map((k) => `<path d="M${k[0]} ${k[1] - 45} V300 L${P[0] + (k[0] < 240 ? -45 : 45)} ${P[1] + 50}" fill="none" stroke="${C.line}" stroke-width="3"/>`).join("") +
    KIDS.map((k, i) => box(...k, 170, 90, COLOR[i]) + text(k[0], k[1] - 9, "Child", { size: 26, fill: C.muted }) + text(k[0], k[1] + 29, `force ${FORCE[i]}`, { size: 31, weight: 700 })).join("");
  const parent = (value, stroke, o = 1) =>
    box(...P, 190, 104, stroke) + text(P[0], P[1] - 17, "Parent total", { size: 26, fill: C.muted }) + text(P[0], P[1] + 36, value, { size: 48, weight: 700, o });

  // --- Left: both read 0, add their own force, and write back.
  L += base("Adding into the parent");
  const wrote3 = t >= 4.9 && t < 9.65, wrote5 = t >= 5.7 && t < 9.65;
  const swap = t >= 9.4 ? (t < 9.65 ? 1 - ramp(t, 9.4, 9.65) : ramp(t, 9.65, 9.9)) : 1;
  L += parent(wrote5 ? 5 : wrote3 ? 3 : 0, C.line, swap);
  KIDS.forEach((k, i) => {
    const read = ramp(t, 1.0, 2.2);
    if (t >= 1.0 && t < 2.5) L += token(mix([P[0] + (i ? 45 : -45), P[1] + 30], MID[i], read), 0, "#78716c", ramp(t, 1.0, 1.15) * (1 - ramp(t, 2.3, 2.5)));
    // The sum, worked out from the 0 each one read.
    const o = ramp(t, 2.3, 2.6) * (1 - ramp(t, 3.9, 4.1));
    if (o > 0) L += `<g opacity="${o}">${box(...MID[i], 176, 58, COLOR[i], { sw: 2 })}</g>` + text(MID[i][0], MID[i][1] + 11, `0 + ${FORCE[i]} = ${FORCE[i]}`, { size: 31, weight: 700, o });
    // Write back: both leave together, and land one after the other.
    const go = ramp(t, 4.0, i ? 5.7 : 4.9), land = i ? 5.7 : 4.9;
    if (t >= 3.95 && t < land) L += token(mix(MID[i], [P[0] + (i ? 45 : -45), P[1] + 30], go), FORCE[i], COLOR[i], ramp(t, 3.95, 4.1));
  });
  // The overwritten 3 is pushed out of the total and marked as lost.
  if (t >= 5.7) {
    const at = mix([P[0], P[1] + 20], [68, 150], ramp(t, 5.7, 6.4)), o = keep;
    const x = ramp(t, 6.3, 6.6) * keep;
    L += `<g opacity="${o}"><circle cx="${at[0]}" cy="${at[1]}" r="25" fill="${C.bg}" stroke="${C.bad}" stroke-width="3" stroke-dasharray="6 5"/>` + text(at[0], at[1] + 11, 3, { size: 31, weight: 700, fill: C.bad }) + `</g>`;
    if (x > 0) L += `<path d="M${at[0] - 26} ${at[1] + 26} L${at[0] + 26} ${at[1] - 26}" stroke="${C.bad}" stroke-width="4" stroke-linecap="round" opacity="${x}"/>` + text(at[0], at[1] + 58, "lost", { size: 28, weight: 700, fill: C.bad, o: x });
  }
  L += text(240, 552, "Both read 0", { o: step(1.0, 2.4) }) + text(240, 552, "Each adds its own force", { o: step(2.4, 4.0) }) +
       text(240, 552, "Both write back", { o: step(4.0, 5.8) }) + text(240, 552, "Total 5: the 3 is lost", { fill: C.bad, weight: 700, o: ramp(t, 5.8, 6.1) * keep });

  // --- Right: each child fills its own row, then the parent reads both.
  R += base("Parent gathers");
  KIDS.forEach((k, i) => {
    const done = t >= 2.2;
    R += box(...MID[i], 110, 66, COLOR[i], { dash: "7 6", sw: 2, fill: C.box });
    if (done) R += text(MID[i][0], MID[i][1] + 12, FORCE[i], { size: 34, weight: 700, o: keep });
    if (t >= 1.0 && t < 2.35) R += token(mix([k[0], k[1] - 30], MID[i], ramp(t, 1.0, 2.2)), FORCE[i], COLOR[i], ramp(t, 1.0, 1.15) * (1 - ramp(t, 2.2, 2.35)));
    if (t >= 4.0 && t < 5.5) R += token(mix(MID[i], [P[0] + (i ? 45 : -45), P[1] + 30], ramp(t, 4.0, 5.4)), FORCE[i], COLOR[i], ramp(t, 4.0, 4.15) * (1 - ramp(t, 5.35, 5.5)));
  });
  const summed = t >= 5.4 && t < 9.65;
  R += parent(summed ? 8 : 0, summed ? C.good : C.line, swap);
  R += text(240, 552, "Each writes its own row", { o: step(1.0, 4.0) }) + text(240, 552, "Parent reads both", { o: step(4.0, 5.6) }) +
       text(240, 552, "Total 8: 3 + 5", { fill: C.good, weight: 700, o: ramp(t, 5.8, 6.1) * keep });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Inter"><rect width="${W}" height="${H}" fill="${C.bg}"/>` +
    `<path d="M480 30 V570" stroke="${C.line}" stroke-width="2"/><g>${L}</g><g transform="translate(480 0)">${R}</g></svg>`;
}

const fonts = ["Regular", "SemiBold", "Bold"].map((w) => `assets-src/fonts/Inter-${w}.otf`);
const render = (t) => new Resvg(frame(t), { font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Inter" } }).render().asPng();
for (let i = 0; i < FPS * SECONDS; i++) fs.writeFileSync(path.join(OUT, `${String(i).padStart(4, "0")}.png`), render(i / FPS));
fs.writeFileSync(path.join(OUT, "poster.png"), render(8));

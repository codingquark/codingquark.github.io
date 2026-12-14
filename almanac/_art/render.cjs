// Offline generator for the five responsive hero paintings.
// From almanac/_art, run with Playwright 1.60 and its Chromium installed.
// Set OUT to an existing directory to preview without replacing the PNGs.
const path = require("node:path");
const out = process.env.OUT || path.resolve(__dirname, "../assets");
const { chromium } = require("playwright"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch(),
    page = await b.newPage();
  for (const [w, h, file] of [
    [560, 276, "sky"],
    [430, 276, "sky-small"],
    [730, 276, "sky-wide"],
    [207, 215, "sky-phone"],
    [300, 215, "sky-tablet"],
  ]) {
    const data = await page.evaluate(
      ([W, H]) => {
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        const p = c.getContext("2d");
        const mobile = H === 215,
          X = Math.round(W * (mobile ? 0.49 : W > 600 ? 0.674 : 0.735)),
          Y = mobile ? 61 : 98,
          R = mobile ? 34 : W < 500 ? 37 : 41,
          lake = H - 78;
        let seed = 428;
        const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
          n = (a) => Math.floor(rand() * a),
          pick = (a) => a[n(a.length)];
        const dot = (x, y, col, w = 1, h = 1) => {
          p.fillStyle = col;
          p.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
        };
        function circle(x, y, r, col) {
          for (let i = -r; i <= r; i++) {
            let d = Math.round(Math.sqrt(r * r - i * i));
            dot(x - d, y + i, col, d * 2 + 1);
          }
        }
        function line(x, y, x1, y1, col, l = 1) {
          let steps = Math.max(Math.abs(x1 - x), Math.abs(y1 - y));
          for (let i = 0; i <= steps; i++)
            dot(x + ((x1 - x) * i) / steps, y + ((y1 - y) * i) / steps, col, l, l);
        }
        function grad(y1, y2, colors) {
          let g = p.createLinearGradient(0, y1, 0, y2);
          colors.forEach(([pos, col]) => g.addColorStop(pos, col));
          dot(0, y1, g, W, y2 - y1);
        }
        grad(0, lake, [
          [0, "#100f2c"],
          [0.24, "#21194c"],
          [0.48, "#473180"],
          [0.68, "#8a51a5"],
          [0.817, "#ec819d"],
          [0.935, "#ffb181"],
          [1, "#ffda90"],
        ]);
        function glow(x, y, r, color) {
          const g = p.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, color);
          g.addColorStop(1, "transparent");
          dot(x - r, y - r, g, r * 2, r * 2);
        }
        glow(X, lake - 9, 104, "#ffbd7088");
        glow(X, Y, R * 2.4, "#ffc67370");
        function star(x, y, size, col) {
          dot(x - size, y, col, size * 2 + 1);
          dot(x, y - size, col, 1, size * 2 + 1);
          if (size > 2) dot(x - 1, y - 1, col, 3, 3);
        }
        for (let i = 0; i < W * 0.82; i++) {
          let x = n(W),
            y = n(lake * 0.83);
          if (!mobile && x < W * 0.49 && x > W * 0.05 && y > 45 && rand() < 0.86) continue;
          let color = pick(["#f9dcdf99", "#9e87ddaa", "#fff3e7cc", "#b99fffe0", "#ec9fbfaa", "#ffbf7977"]);
          dot(x, y, color);
          if (rand() < 0.042) star(x, y, 1, "#f9dfb8");
        }
        for (let [dx, dy, r] of [
          [-55, -18, 3],
          [56, 10, 2],
          [-34, -43, 1],
          [48, -39, 2],
          [-94, 12, 2],
          [84, -19, 1],
          [-64, 29, 1],
          [27, -52, 1],
        ]) {
          let x = X + dx,
            y = Y + dy;
          star(x, y, r, "#ffd080");
          dot(x, y, "#fff9c8");
        }
        function meteor(x, y, s) {
          for (let i = 0; i < s; i++) {
            p.globalAlpha = (1 - i / s) ** 1.35;
            dot(x + i, y - Math.floor(i * 0.5), "#fee4ba", 1, i < 5 ? 2 : 1);
          }
          p.globalAlpha = 1;
          star(x, y, 1, "#fff6df");
          dot(x + 7, y - 1, "#f9ad9b");
          dot(x + 3, y - 4, "#ffcd98");
        }
        meteor(X - (mobile ? 69 : 98), Y - (mobile ? 28 : 41), mobile ? 20 : 36);
        if (!mobile) meteor(X + 83, Y - 20, 18);
        for (const [r, col] of [
          [R + 13, "#ffc07c0b"],
          [R + 8, "#ffca8615"],
          [R + 4, "#ffda891c"],
          [R + 1, "#ffe4a345"],
          [R, "#fffbd0"],
          [R - 1, "#ffea9c"],
          [R - 2, "#fff2ae"],
        ])
          circle(X, Y, r, col);
        // lunar seas, pitted edge and crater rims
        let seas = [
          [-0.34, -0.36, 0.22],
          [-0.47, -0.15, 0.17],
          [-0.6, 0.03, 0.17],
          [-0.73, 0.19, 0.09],
          [-0.3, 0.08, 0.09],
          [-0.07, -0.07, 0.14],
          [0.16, -0.25, 0.145],
          [0.32, -0.09, 0.14],
          [0.52, 0.1, 0.15],
          [0.31, 0.19, 0.09],
          [0.61, -0.22, 0.094],
          [-0.45, 0.47, 0.08],
          [0.1, 0.69, 0.08],
        ];
        for (let y = -R + 1; y < R; y++)
          for (let x = -R + 1; x < R; x++) {
            let a = x / R,
              b = y / R,
              d = Math.hypot(a, b);
            if (d > 0.975) continue;
            let m =
              Math.min(...seas.map(([u, v, r]) => Math.hypot(a - u, b - v) - r)) +
              0.029 * Math.sin(x * 0.7 + y * 0.56) +
              0.032 * Math.sin(y * 1.3 - x * 0.32) +
              rand() * 0.04;
            if (d > 0.93 && b < -0.25) dot(X + x, Y + y, "#fffcd2");
            else if (m < 0 || Math.hypot(a + 0.115, b - 0.145) > 0.94)
              dot(X + x, Y + y, pick(["#ffda84", "#ffda84", "#ffdf87", "#ffdf87", "#ffc878"]));
            else if (m < 0.058 || Math.hypot(a + 0.08, b - 0.09) > 0.905 || rand() < 0.03)
              dot(X + x, Y + y, "#ffe594");
          }
        for (let [a, b, r] of [
          [-0.55, -0.51, 3],
          [-0.12, -0.74, 2],
          [0.07, 0.35, 2],
          [0.48, 0.57, 4],
          [-0.22, 0.61, 3],
          [0.67, 0.38, 2],
          [-0.74, -0.24, 2],
          [-0.05, 0.53, 1],
          [0.74, -0.39, 2],
          [0.19, -0.51, 1],
          [-0.64, 0.4, 1],
        ]) {
          let x = X + a * R,
            y = Y + b * R;
          circle(x, y, r, "#fffbc2");
          circle(x, y - 1, r, "#ffd278");
          circle(x + 1, y, r - 1, "#ffe697");
        }
        function cloud(x, y, s, t) {
          const dark = t ? "#9656a5" : "#68439b",
            peach = t ? "#ffa293" : "#be74ba";
          for (let i = 0; i < 8; i++) {
            let u = n(s),
              l = n(s * 0.42) + 3,
              v = Math.round(-Math.sin((u / s) * 3) * s * 0.08) + n(3);
            dot(x + u, y + v, peach, l, 2);
            dot(x + u + 2, y + v - 1, dark, l, 2);
          }
          dot(x + s * 0.15, y + 2, peach, s * 0.91);
          dot(x - 7, y + 3, peach, s * 0.18);
          dot(x + s + 3, y + 4, peach, s * 0.23);
        }
        for (let i = 0; i < W / 10; i++) {
          let y = lake - 4 - n(44),
            x = n(W);
          p.globalAlpha = 0.18 + rand() * 0.32;
          dot(x, y, "#ffd496", 2 + n(36), 1 + n(2));
        }
        p.globalAlpha = 1;
        cloud(X - 110, Y + 29, 68, 0);
        cloud(X + 28, Y + 26, 45, 0);
        cloud(X - 75, lake - 40, 51, 1);
        cloud(X + 13, lake - 29, 40, 1);
        cloud(X + 81, lake - 50, 60, 1);
        if (!mobile) {
          cloud(X - 195, lake - 60, 51, 0);
          cloud(X - 131, lake - 39, 36, 1);
          cloud(10, lake - 80, 43, 0);
        }
        grad(lake, H, [
          [0, "#ffb899"],
          [0.16, "#e184a3"],
          [0.43, "#8356a0"],
          [0.78, "#493878"],
          [1, "#221b43"],
        ]);
        for (let i = 0; i < 1800; i++) {
          dot(n(W), lake + n(70), pick(["#3d277035", "#6243994a", "#ffb3a53b", "#ffcc9538"]), n(18) + 1);
        }
        for (let i = 0; i < 290; i++) {
          let dy = n(67),
            s = rand();
          p.globalAlpha = (1 - dy / 75) * 0.89;
          dot(
            X + (rand() - 0.5) * (dy * 0.98 + 13) * s - n(9),
            lake + dy,
            pick(["#fffdb0", "#ffeb90", "#fff8ae", "#ffc277"]),
            1 + n(10),
          );
        }
        p.globalAlpha = 1;
        function pine(x, y, h, col, lit) {
          const top = y - h,
            th = Math.max(1, Math.floor(h * 0.028));
          dot(x - th, top + 2, col, 2 * th, h);
          dot(x, top, col);
          for (let i = 1; i < h * 0.94; i += 1 + n(Math.max(1, h * 0.03))) {
            for (let side of [-1, 1]) {
              let span = Math.floor((i * 0.28 + 1) * (0.65 + rand() * 0.45));
              for (let k = 0; k < span; k++) {
                let v = top + i + k * (0.45 + rand() * 0.3);
                dot(x + side * k, v, col, 1, Math.ceil((1 - k / span) * h * 0.12) + 1 + n(3));
                if (lit && side < 0 && rand() < 0.62) dot(x + side * k, v, lit, 1, 1 + n(2));
              }
            }
          }
        }
        function ridge(points, base, col, light, trees = 0) {
          let noise = 0;
          for (let j = 1; j < points.length; j++) {
            let [xa, a] = points[j - 1],
              [xb, b] = points[j];
            for (let x = xa; x < xb; x++) {
              let t = (x - xa) / (xb - xa);
              noise = noise * 0.83 + rand() * 2 - 1;
              let y = Math.round(lake - a - (b - a) * t + noise);
              if (y > base) continue;
              dot(X + x, y, col, 1, base - y + 1);
              if (light && (b - a) * x < 0) dot(X + x, y, light, 1, 1 + n(2) + (n(9) == 0 ? n(7) : 0));
              if (trees && n(3) == 0) pine(X + x, y + 1, 2 + n(trees), col);
            }
          }
        }
        ridge(
          [
            [-800, 68],
            [-245, 49],
            [-108, 48],
            [-86, 23],
            [-63, 34],
            [-31, 12],
            [-20, 17],
            [-3, 7],
            [30, 21],
            [43, 17],
            [77, 48],
            [115, 29],
            [200, 63],
            [600, 72],
          ],
          lake - 1,
          "#a05a98",
          "#ce7196",
        );
        ridge(
          [
            [-800, 30],
            [-215, 29],
            [-114, 59],
            [-84, 32],
            [-76, 34],
            [-48, 12],
            [-33, 16],
            [-12, 6],
            [-4, -4],
            [9, -4],
            [22, 7],
            [63, 26],
            [97, 61],
            [148, 45],
            [400, 77],
          ],
          lake + 1,
          "#693f8a",
          "#8c559b",
        );
        ridge(
          [
            [-800, 44],
            [-196, 66],
            [-125, 32],
            [-112, 36],
            [-73, 17],
            [-44, 8],
            [-34, 8],
            [-21, -7],
            [19, -7],
            [32, 1],
            [101, 37],
            [355, 41],
          ],
          lake + 3,
          "#443175",
          null,
          4,
        );
        ridge(
          [
            [-800, 29],
            [-242, 55],
            [-195, 26],
            [-126, 18],
            [-85, 3],
            [-64, 1],
            [-40, -14],
            [33, -14],
            [52, 1],
            [100, 14],
            [255, 50],
          ],
          lake + 9,
          "#2d2359",
          null,
          9,
        );
        ridge(
          [
            [-800, 69],
            [-230, 34],
            [-191, 18],
            [-176, 24],
            [-128, 1],
            [-95, -6],
            [-74, -23],
            [80, -23],
            [101, 7],
            [201, 25],
            [400, 45],
          ],
          lake + 18,
          "#1d1a45",
          null,
          14,
        );
        for (let i = 0; i < 145; i++) {
          let x = n(W);
          if (Math.abs(x - X) < 48) continue;
          dot(x, lake + 1 + n(20), "#36225f55", n(18) + 2);
        }
        if (!mobile) {
          const g = p.createLinearGradient(0, 0, W * 0.68, 0);
          g.addColorStop(0, "#100e30a6");
          g.addColorStop(0.53, "#130f32a1");
          g.addColorStop(0.97, "#1d103600");
          dot(0, 0, g, W, H);
        }
        const ink = "#0c0c23",
          stone = "#191638",
          edge = "#413062",
          side = mobile ? 14 : 25,
          ledge = X + side,
          ground = lake + 15;
        for (let x = 0; x < W; x++) {
          let d = x - ledge;
          let y =
            ground +
            Math.round(
              d < 0
                ? 52 + Math.sin(x * 0.054) * 6 - Math.max(0, X - x - 60) * 0.16 + rand() * 2
                : Math.sin(d * 0.09) * 2 + Math.sin(d * 0.23) * 1.5 - Math.max(0, d - 48) * 0.22 + n(2),
            );
          if (d >= 0) {
            dot(x, y, ink, 1, H);
            dot(x, y, stone, 1, 6 + n(11));
            dot(x, y, edge, 1, 3 + n(3));
            dot(x, y, pick(["#b66189", "#f89688", "#874374"]), 1, 1 + n(2));
            if (rand() < 0.6) dot(x, y - n(4), edge, 1, 3);
            if (n(9) == 0) dot(x, y + 4, ink, 1, 6 + n(10));
          } else {
            dot(x, y, ink, 1, H);
            if (n(4) == 0) pine(x, y + 4, 3 + n(11), ink);
          }
        }
        for (let [x, y, w, h] of [
          [-3, 2, 15, 5],
          [-2, 6, 13, 4],
          [2, 9, 18, 9],
          [6, 17, 15, 7],
          [-1, 24, 33, 14],
          [-8, 30, 27, 12],
          [-14, 40, 44, 22],
        ]) {
          dot(ledge + x, ground + y, ink, w, h);
          dot(ledge + x, ground + y, stone, w * 0.57, h - 2);
          dot(ledge + x, ground + y, edge, w * 0.55);
          if (y < 3) dot(ledge + x, ground + y, "#f68d80", w);
        }
        for (let i = 0; i < 86; i++) {
          let x = n(W),
            d = x - X;
          if (d < -(mobile ? 50 : 108))
            pine(
              x,
              H - 3 - Math.max(0, -d - 80) * 0.09,
              Math.min(60, 8 + n(Math.abs(d) * 0.32)),
              pick([ink, "#151331", "#19153c"]),
            );
          else if (d > (mobile ? 59 : 83))
            pine(x, ground + 7, 6 + n(Math.min(89, d * 0.57)), pick([stone, "#24184c", "#161433"]));
        }
        for (let [x, h] of [
          [2, 115],
          [14, 81],
          [31, 69],
          [46, 56],
          [65, 36],
          [74, 47],
          [92, 26],
        ])
          pine(x, H - 7, h * (mobile ? 0.77 : 1.06), ink);
        for (let [x, h] of [
          [1, 139],
          [14, 108],
          [30, 78],
          [43, 55],
          [57, 43],
          [64, 61],
          [77, 33],
          [88, 23],
        ])
          if (W - x > ledge + 52) pine(W - x, ground + 12, h * (mobile ? 0.72 : 1), ink, "#251c46");
        for (let i = 0; i < 205; i++) {
          let x = n(W),
            y = H - n(17);
          if (x > ledge + 44) y -= n(35);
          let h = n(14);
          for (let j = -3; j <= 3; j++) line(x, y, x + j * 2, y - h + n(8), ink, 2);
          if (n(4) === 0) dot(x, y - h, rand() > 0.5 ? "#8b5798" : "#ed966a", 2, 1);
        }
        // Stargazer and brass telescope
        const px = ledge + 30,
          py = ground + 1;
        function sprite(rows, x, y, palette) {
          rows.forEach((row, j) =>
            [...row].forEach((ch, i) => {
              if (palette[ch]) dot(x + i, y + j, palette[ch]);
            }),
          );
        }
        sprite(
          [
            "       kk       ",
            "      kkykk     ",
            "     kyoorrk    ",
            "    kyooorrrk   ",
            "    koorrrrbk   ",
            "   kyyooooorrk  ",
            "   koorrrrrrbk  ",
            "   kfhhdhhhhk   ",
            "   kfdkdhhddk   ",
            "   kfffdhhdk    ",
            "    kffdddk     ",
            "   kyyooooork   kk   ",
            "    korrrrrrkkkrookk ",
            "   kwnnnnnbkrroorrrrk",
            "  kwnnnpppbkkrrkk  k ",
            "  kwnpbvvvpbkkk      ",
            "  knnpbvvvpbk   ",
            "  kbnpbppppbk   ",
            "  kfnbbbpppbk   ",
            "   kkkkkkkkk    ",
            "   kbbkkbbk     ",
            "   kbbkkbbk     ",
            "  kddkkkddk     ",
            "  kkkkkkkkk     ",
          ],
          px - 6,
          py - 23,
          {
            k: "#0b0b20",
            y: "#ffdc80",
            o: "#fc873f",
            r: "#df3b3c",
            b: "#3b2141",
            n: "#5d5896",
            p: "#793e58",
            v: "#b85b50",
            f: "#ffc790",
            d: "#552e3b",
            h: "#2b1d32",
            w: "#d9a6bc",
          },
        );
        let tx = ledge + 13,
          ty = ground - 13;
        for (let i of [-7, 1, 7]) {
          line(tx, ty, tx + i, ground + 1, ink, 2);
          line(tx, ty + 1, tx + i, ground, "#683b53");
        }
        dot(tx - 1, ty - 2, ink, 5, 4);
        dot(tx, ty - 1, "#ffb559", 2);
        for (let i = 0; i < 19; i++) {
          let y = ty - 10 + Math.floor(i * 0.5),
            x = tx - 9 + i,
            h = i < 4 ? 8 : i < 13 ? 6 : i < 16 ? 4 : 3;
          dot(x, y - Math.floor(h / 2), ink, 1, h);
          if (i > 0 && i !== 3 && i !== 12 && i !== 16)
            dot(x, y - Math.floor(h / 2) + 1, i < 3 || i > 12 ? "#ef9a55" : "#a893b5", 1, h - 2);
          if (i > 3 && i < 12) dot(x, y - 2, "#fff7c8");
        }
        for (let i = 0; i < 26; i++) {
          let x = n(W),
            y = H - 19 - n(50);
          if (x > X - 76 && x < ledge + 50) continue;
          glow(x, y, 4, "#ff9c393e");
          dot(x, y, pick(["#ffce63", "#ffa364", "#c6706b"]));
        }
        dot(0, H - 7, ink, W, 7);
        return c.toDataURL().split(",")[1];
      },
      [w, h],
    );
    fs.writeFileSync(path.join(out, file + ".png"), Buffer.from(data, "base64"));
  }
  await b.close();
})();

'use strict';
/* ========== 重點筆記裡的演算法動畫 ==========
 * 筆記寫「> 動畫：名稱」的地方會放一個播放器（app.js 的 mdToHtml 產生 .demo，這裡負責填內容）。
 * 每個動畫 = { title, presets, code, run(cfg) → steps, view(step, cfg) → HTML }
 * 步驟 = { line: 對應虛擬碼第幾行, text: 白話說明, mark: 可以直接跳到的標籤, ...畫面狀態 }
 * 所有數字都由 run 實際計算，不是寫死的。
 */
const LS$ = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cp = o => JSON.parse(JSON.stringify(o, (k, v) => (v === Infinity ? '∞' : v)));
const inf = v => (v === Infinity || v == null ? '∞' : v);
const LET = 'ABCDEFGHIJ';

/* ---------- 共用畫面 ---------- */
const cells = (arr, cls = () => '', start = 0) => `<div class="ls-row">${arr.map((v, k) =>
  `<div class="ls-cell ${cls(k)}"><b>${v == null ? '' : LS$(v)}</b><small>${k + start}</small></div>`).join('')}</div>`;
const formula = s => (s ? `<div class="ls-formula">${s}</div>` : '');
// head：欄標題；rows：[列標題, ...格子]；cls(r, c) 傳回該格的樣式
const grid = (head, rows, cls = () => '', cap = '') => `<div class="ls-tw">${cap ? `<div class="ls-cap">${cap}</div>` : ''}<table class="ls-table"><tr>${head.map(h => `<th>${LS$(h)}</th>`).join('')}</tr>${
  rows.map((r, i) => `<tr>${r.map((c, j) => (j === 0 ? `<th>${LS$(c)}</th>` : `<td class="${cls(i, j - 1)}">${c ?? ''}</td>`)).join('')}</tr>`).join('')}</table></div>`;

/* 圖：nodes {名稱:[x,y]}、edges [[u,v,w]]；sub 是節點下方的小字 */
function graphSVG(g, { edge = () => '', node = () => '', sub = null, directed = false }) {
  const R = 19, has = new Set(g.edges.map(([u, v]) => u + v));
  const mk = c => `<marker id="ar-${c}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ar ${c}"/></marker>`;
  const lines = g.edges.map(([u, v, w], k) => {
    const [x1, y1] = g.nodes[u], [x2, y2] = g.nodes[v], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L, both = directed && has.has(v + u);
    const bend = (g.bend && g.bend[u + v]) ?? (both ? 20 : 0);
    const mx = (x1 + x2) / 2 + nx * bend, my = (y1 + y2) / 2 + ny * bend;
    const cut = (ax, ay, bx, by, r) => { const l = Math.hypot(bx - ax, by - ay) || 1; return [ax + (bx - ax) * r / l, ay + (by - ay) * r / l]; };
    const [sx, sy] = cut(x1, y1, mx, my, R), [ex, ey] = cut(x2, y2, mx, my, R + (directed ? 2 : 0));
    const c = edge(k, u, v) || 'n';
    // 標籤位置：交叉的邊可以用 g.at 指定靠近哪一端
    const t = (g.at && g.at[u + v]) ?? .5, q = 1 - t;
    const lx = q * q * sx + 2 * q * t * mx + t * t * ex + nx * (both || bend ? 8 * Math.sign(bend || 1) : 0), ly = q * q * sy + 2 * q * t * my + t * t * ey + ny * (both || bend ? 8 * Math.sign(bend || 1) : 0);
    return { c, a: `<path class="ge ${c}" d="M${sx} ${sy}Q${mx} ${my} ${ex} ${ey}" ${directed ? `marker-end="url(#ar-${c.split(' ')[0]})"` : ''}/>`,
      b: w === '' ? '' : `<g class="gw ${c}"><rect x="${lx - 11}" y="${ly - 9}" width="22" height="18" rx="5"/><text x="${lx}" y="${ly + 4.5}">${w}</text></g>` };
  });
  const ns = Object.entries(g.nodes).map(([n, [x, y]]) => `<g class="gn ${node(n)}">${g.rag && n[0] === 'R' ? `<rect x="${x - R}" y="${y - R}" width="${R * 2}" height="${R * 2}" rx="4"/>` : `<circle cx="${x}" cy="${y}" r="${R}"/>`}<text x="${x}" y="${sub && sub(n) !== '' ? y - 1 : y + 5}">${n}</text>${sub ? `<text class="s" x="${x}" y="${y + 12}">${sub(n)}</text>` : ''}</g>`).join('');
  return `<svg class="ls-graph" viewBox="0 0 ${g.w} ${g.h}" role="img" aria-label="圖">${directed ? `<defs>${['n', 'cur', 'ok', 'no', 'dim'].map(mk).join('')}</defs>` : ''}${lines.map(l => l.a).join('')}${lines.map(l => l.b).join('')}${ns}</svg>`;
}

/* ================= 第 9 章：雜湊表 ================= */
const KA = [10, 22, 31, 4, 15, 28, 17, 88, 59], KB = [10, 31, 22, 15, 17, 88, 14, 28, 59];
const PROBES = {
  linear: { f: (k, i, c) => (k + i) % c.m, s: (k, i, c) => `h(${k}, ${i}) = (${k} + ${i}) mod ${c.m}` },
  quad: { f: (k, i, c) => (k + c.c1 * i + c.c2 * i * i) % c.m, s: (k, i, c) => `h(${k}, ${i}) = (${k} + ${c.c1}×${i} + ${c.c2}×${i}²) mod ${c.m}` },
  double: { f: (k, i, c) => (k % c.m + i * (c.a + k % c.b)) % c.m, s: (k, i, c) => `h(${k}, ${i}) = (${k % c.m} + ${i}×${c.a + k % c.b}) mod ${c.m}` },
};
const HASH_OPEN = (title, presets) => ({
  title, presets,
  code: ['i ← 0', 'repeat j ← h(k, i)', '    if T[j] = NIL', '        then T[j] ← k', '             return j', '        else i ← i + 1', 'until i = m', 'error "hash table overflow"'],
  run(cfg) {
    const p = PROBES[cfg.mode], T = Array(cfg.m).fill(null), steps = [];
    const snap = (line, text, x = {}) => steps.push(cp({ line, text, T, ...x }));
    snap(1, `空的雜湊表，m = ${cfg.m}，依序插入 ${cfg.keys.join('、')}。`);
    for (const k of cfg.keys) {
      const tried = [];
      const h2 = cfg.mode === 'double' ? `h₁(${k}) = ${k} mod ${cfg.m} = ${k % cfg.m}，h₂(${k}) = ${cfg.a} + (${k} mod ${cfg.b}) = ${cfg.a + k % cfg.b}` : '';
      let ok = false;
      for (let i = 0; i < cfg.m; i++) {
        const j = p.f(k, i, cfg), f = `${h2 ? h2 + '<br>' : ''}${p.s(k, i, cfg)} = <b>${j}</b>`;
        if (T[j] == null) {
          T[j] = k; ok = true;
          snap(4, `第 ${j} 格是空的，把 ${k} 放進去${i ? `（共探測 ${i + 1} 次）` : ''}。`, { k, hit: j, tried, f, mark: `插入 ${k}` });
          break;
        }
        // 走到試過的格子代表序列開始循環，後面不會再有新位置
        const loop = cfg.mode !== 'quad' && tried.includes(j);
        const again = !loop && tried.includes(j);
        tried.push(j);
        snap(6, loop ? `又回到第 ${j} 格，探測序列在繞圈，後面不會有新位置。` : again ? `又跳回第 ${j} 格，還是滿的。二次探測可能重複經過同一格，i 繼續加 1。` : `第 ${j} 格已經有 ${T[j]}，碰撞！i 加 1，換下一個位置。`, { k, bad: j, tried: tried.slice(0, -1), f });
        if (loop) break;
      }
      if (!ok) snap(8, `${k} 找不到合法位置，插入失敗。`, { k, tried, mark: `${k} 失敗` });
    }
    snap(5, `全部處理完：${T.map((v, j) => (v == null ? '' : `A[${j}]=${v}`)).filter(Boolean).join('，')}。`, { mark: '結果', done: true });
    return steps;
  },
  view: s => `${formula(s.f)}<div class="ls-now">${s.k != null && !s.done ? `正在插入 <span class="ls-chip">${s.k}</span>` : '&nbsp;'}</div>${cells(s.T, j => (s.hit === j ? 'hit' : s.bad === j ? 'bad' : (s.tried || []).includes(j) ? 'tried' : s.T[j] != null ? 'full' : ''))}`,
});
const DEMOS = {
  'hash-chain': {
    title: '鏈結法：碰撞就接到串列前面',
    presets: [{ label: 'm = 9', m: 9, keys: [5, 28, 19, 15, 20, 33, 12, 17, 10] }, { label: 'm = 11（題庫的鍵值）', m: 11, keys: KA }],
    code: ['CHAINED-HASH-INSERT(T, x)', '    把 x 插到串列 T[h(key[x])] 的最前面', 'CHAINED-HASH-SEARCH(T, k)', '    在串列 T[h(k)] 裡找鍵值 k'],
    run({ m, keys }) {
      const T = Array.from({ length: m }, () => []), steps = [];
      const snap = (line, text, x = {}) => steps.push(cp({ line, text, T, ...x }));
      snap(1, `每一格都是一條空的鏈結串列，h(k) = k mod ${m}。`);
      for (const k of keys) {
        const j = k % m, was = T[j].length;
        T[j].unshift(k);
        snap(2, was ? `第 ${j} 格已經有資料，發生碰撞，直接把 ${k} 接在最前面，所以插入永遠是 O(1)。` : `第 ${j} 格是空的，${k} 成為第一個節點。`, { hit: j, f: `h(${k}) = ${k} mod ${m} = <b>${j}</b>`, mark: `插入 ${k}` });
      }
      const long = T.reduce((b, l, i) => (l.length > T[b].length ? i : b), 0), target = T[long].at(-1);
      T[long].forEach((v, n) => snap(4, v === target ? `找到 ${target}，一共比較 ${n + 1} 次。搜尋時間和串列長度有關，平均長度是 α = n/m = ${keys.length}/${m}。` : `搜尋 ${target}：先看 ${v}，不是，往下一個節點走。`,
        { hit: long, look: v, f: `h(${target}) = ${target} mod ${m} = <b>${long}</b>`, mark: n ? '' : `搜尋 ${target}` }));
      return steps;
    },
    view: s => `${formula(s.f)}<div class="ls-chain">${s.T.map((l, j) => `<div class="${s.hit === j ? 'on' : ''}"><span class="ls-idx">${j}</span>${l.map((v, n) => `<i>→</i><span class="ls-chip ${s.look === v || (s.look == null && s.hit === j && !n) ? 'hot' : ''}">${v}</span>`).join('') || '<em>NIL</em>'}</div>`).join('')}</div>`,
  },
  'hash-linear': HASH_OPEN('線性探測：往右一格一格找', [{ label: '題庫數據一', mode: 'linear', m: 11, keys: KA }, { label: '題庫數據二', mode: 'linear', m: 11, keys: KB }]),
  'hash-quad': HASH_OPEN('二次探測：跳的距離越來越大', [{ label: '數據一 c₁=1, c₂=3', mode: 'quad', m: 11, c1: 1, c2: 3, keys: KA }, { label: '數據二 c₁=1, c₂=3', mode: 'quad', m: 11, c1: 1, c2: 3, keys: KB }, { label: '數據二 c₁=1, c₂=5', mode: 'quad', m: 11, c1: 1, c2: 5, keys: KB }]),
  'hash-double': HASH_OPEN('雙重雜湊：每個鍵值有自己的步長', [{ label: '數據一 h₂=1+(k mod 10)', mode: 'double', m: 11, a: 1, b: 10, keys: KA }, { label: '數據二 h₂=1+(k mod 10)', mode: 'double', m: 11, a: 1, b: 10, keys: KB }, { label: '數據二 h₂=3+(k mod 10)', mode: 'double', m: 11, a: 3, b: 10, keys: KB }, { label: '投影片：插入 14', mode: 'double', m: 13, a: 1, b: 11, keys: [79, 72, 69, 98, 50, 14] }]),
};

/* ================= 第 10 章：動態規劃 ================= */
DEMOS.assembly = {
  title: '裝配線排程：每一站取兩條路的最小值',
  presets: [
    { label: '課本 6 站', e: [2, 4], x: [3, 2], a: [[7, 9, 3, 4, 8, 4], [8, 5, 6, 4, 5, 7]], t: [[2, 3, 1, 3, 4], [2, 1, 2, 2, 1]] },
    { label: '題庫 4 站（一）', e: [3, 2], x: [2, 4], a: [[5, 8, 4, 7], [7, 3, 9, 4]], t: [[4, 2, 3], [2, 5, 1]] },
    { label: '題庫 4 站（二）', e: [2, 3], x: [4, 2], a: [[6, 3, 8, 2], [4, 7, 2, 6]], t: [[2, 4, 3], [3, 1, 5]] },
    { label: '題庫 4 站（三）', e: [2, 3], x: [3, 2], a: [[4, 2, 6, 3], [2, 7, 1, 5]], t: [[3, 1, 4], [2, 5, 2]] },
  ],
  code: ['f₁[1] ← e₁ + a₁,₁ ； f₂[1] ← e₂ + a₂,₁', 'for j ← 2 to n', '    f₁[j] ← min(f₁[j−1] + a₁,ⱼ , f₂[j−1] + t₂,ⱼ₋₁ + a₁,ⱼ)', '    l₁[j] ← 來自哪一條線', '    f₂[j] ← min(f₂[j−1] + a₂,ⱼ , f₁[j−1] + t₁,ⱼ₋₁ + a₂,ⱼ)', '    l₂[j] ← 來自哪一條線', 'f* ← min(f₁[n] + x₁ , f₂[n] + x₂)', 'PRINT-STATIONS：從 l* 往回查 l 表'],
  run({ e, x, a, t }) {
    const n = a[0].length, f = [[], []], l = [[], []], steps = [];
    const snap = (line, text, o = {}) => steps.push(cp({ line, text, f, l, ...o }));
    for (const i of [0, 1]) f[i][0] = e[i] + a[i][0];
    snap(1, `第 1 站只有一種來源：進入時間加組裝時間。`, { f_: `f₁[1] = ${e[0]} + ${a[0][0]} = <b>${f[0][0]}</b>　　f₂[1] = ${e[1]} + ${a[1][0]} = <b>${f[1][0]}</b>`, cur: [[0, 0], [1, 0]], mark: '第 1 站' });
    for (let j = 1; j < n; j++) for (const i of [0, 1]) {
      const o = 1 - i, stay = f[i][j - 1] + a[i][j], sw = f[o][j - 1] + t[o][j - 1] + a[i][j];
      f[i][j] = Math.min(stay, sw); l[i][j] = stay <= sw ? i + 1 : o + 1;
      snap(i ? 5 : 3, stay <= sw ? `留在線 ${i + 1} 比較快（${stay} ≤ ${sw}），l${i ? '₂' : '₁'}[${j + 1}] = ${i + 1}。` : `從線 ${o + 1} 換過來比較快（${sw} < ${stay}），l${i ? '₂' : '₁'}[${j + 1}] = ${o + 1}。`,
        { f_: `f${i ? '₂' : '₁'}[${j + 1}] = min(${f[i][j - 1]} + ${a[i][j]}, ${f[o][j - 1]} + ${t[o][j - 1]} + ${a[i][j]}) = min(${stay}, ${sw}) = <b>${f[i][j]}</b>`, cur: [[i, j]], src: [[l[i][j] - 1, j - 1]], mark: i ? '' : `第 ${j + 1} 站` });
    }
    const z = [f[0][n - 1] + x[0], f[1][n - 1] + x[1]], L = z[0] <= z[1] ? 0 : 1;
    snap(7, `別忘了離開時間！最少總時間 f* = ${z[L]}，最後在線 ${L + 1}（l* = ${L + 1}）。`, { f_: `f* = min(${f[0][n - 1]} + ${x[0]}, ${f[1][n - 1]} + ${x[1]}) = min(${z}) = <b>${z[L]}</b>`, cur: [[L, n - 1]], mark: '離開' });
    const path = [[L, n - 1]];
    for (let j = n - 1, i = L; j > 0; j--) { i = l[i][j] - 1; path.unshift([i, j - 1]); snap(8, `查 l 表：線 ${path[1][0] + 1} 第 ${j + 1} 站的來源是線 ${i + 1}，往回走到 S${i + 1}${j}。`, { path }); }
    snap(8, `最快路徑：${[path[0][0] + 1, ...path.map(([i, j]) => `S${i + 1}${j + 1}`)].join(',')}，總時間 ${z[L]}。`, { path, best: z[L], mark: '路徑' });
    return steps;
  },
  view(s, c) {
    const n = c.a[0].length, on = (L, i, j) => (L || []).some(([p, q]) => p === i && q === j);
    const W = 78, X = j => 92 + j * W, Y = [56, 176], wd = 130 + n * W;
    let g = '';
    for (const i of [0, 1]) {
      g += `<text x="4" y="${Y[i] + 5}">e${i + 1}=${c.e[i]}</text><path class="ge n" d="M52 ${Y[i]}L${X(0) - 20} ${Y[i]}"/>`;
      for (let j = 0; j < n; j++) {
        if (j < n - 1) {
          const thru = (a, b) => on(s.path, a, j) && on(s.path, b, j + 1);
          const from = b => on(s.cur, b, j + 1) && on(s.src, i, j);
          g += `<path class="ge ${thru(i, i) ? 'ok' : from(i) ? 'cur' : 'n'}" d="M${X(j) + 20} ${Y[i]}L${X(j + 1) - 20} ${Y[i]}"/>`;
          const o = 1 - i;
          g += `<path class="ge ${thru(i, o) ? 'ok' : from(o) ? 'cur' : 'dim'}" d="M${X(j) + 14} ${Y[i] + (i ? -14 : 14)}L${X(j + 1) - 14} ${Y[o] + (i ? 14 : -14)}"/><text class="t" x="${X(j) + 28}" y="${i ? Y[1] - 33 : Y[0] + 42}">${c.t[i][j]}</text>`;
        }
        g += `<g class="gn ${on(s.path, i, j) ? 'ok' : on(s.cur, i, j) ? 'cur' : s.f[i][j] != null ? 'seen' : ''}"><circle cx="${X(j)}" cy="${Y[i]}" r="20"/><text x="${X(j)}" y="${Y[i] + 5}">${c.a[i][j]}</text></g>`;
      }
      g += `<path class="ge n" d="M${X(n - 1) + 20} ${Y[i]}L${X(n - 1) + 48} ${Y[i]}"/><text x="${X(n - 1) + 52}" y="${Y[i] + 5}">x${i + 1}=${c.x[i]}</text>`;
    }
    const h = ['j', ...c.a[0].map((_, j) => j + 1)], r = M => [0, 1].map(i => [M === s.f ? `f${i + 1}[j]` : `l${i + 1}[j]`, ...c.a[0].map((_, j) => M[i][j] ?? '')]);
    const cls = (i, j) => (on(s.path, i, j) ? 'ok' : on(s.cur, i, j) ? 'cur' : on(s.src, i, j) ? 'src' : '');
    return `<svg class="ls-graph" viewBox="0 0 ${wd} 220">${g}</svg>${formula(s.f_)}<div class="ls-two">${grid(h, r(s.f), cls)}${grid(h, r(s.l), (i, j) => (on(s.cur, i, j) ? 'cur' : ''))}</div>`;
  },
};

DEMOS.matrix = {
  title: '矩陣鏈乘法：依長度 l 由短到長填表',
  presets: [{ label: '課本 6 個矩陣', p: [30, 35, 15, 5, 10, 20, 25] }, { label: '題庫 3×3,3×2,2×2,2×3,3×4', p: [3, 3, 2, 2, 3, 4] }, { label: '題庫 3×2,2×2,2×3,3×4', p: [3, 2, 2, 3, 4] }, { label: '題庫 2×4,4×3,3×2,2×5', p: [2, 4, 3, 2, 5] }],
  code: ['n ← length[p] − 1', 'for i ← 1 to n', '    do m[i, i] ← 0', 'for l ← 2 to n', '    do for i ← 1 to n − l + 1', '        do j ← i + l − 1', '           m[i, j] ← ∞', '           for k ← i to j − 1', '               do q ← m[i,k] + m[k+1,j] + pᵢ₋₁pₖpⱼ', '                  if q < m[i, j]', '                      then m[i, j] ← q ； s[i, j] ← k', 'return m and s'],
  run({ p }) {
    const n = p.length - 1, m = Array.from({ length: n }, () => Array(n).fill(null)), S = m.map(r => r.slice()), steps = [];
    const nm = (i, j) => LET.slice(i, j + 1);
    const snap = (line, text, o = {}) => steps.push(cp({ line, text, m, S, ...o }));
    for (let i = 0; i < n; i++) m[i][i] = 0;
    snap(3, '一個矩陣不用乘，對角線全部填 0。', { mark: 'l = 1' });
    for (let l = 2; l <= n; l++) for (let i = 0; i + l <= n; i++) {
      const j = i + l - 1, L = [];
      let best = Infinity;
      for (let k = i; k < j; k++) {
        const c = p[i] * p[k + 1] * p[j + 1], q = m[i][k] + m[k + 1][j] + c;
        L.push(`k=${k + 1}：(${nm(i, k)})(${nm(k + 1, j)}) = ${m[i][k]} + ${m[k + 1][j]} + ${p[i]}×${p[k + 1]}×${p[j + 1]} = ${q}`);
        if (q < best) { best = q; m[i][j] = q; S[i][j] = k + 1; }
      }
      const w = S[i][j] - 1;
      snap(l === 2 ? 11 : 9, l === 2 ? `${nm(i, j)} 只有一種切法，直接相乘。` : `${nm(i, j)} 有 ${L.length} 種切法，最少的是 k = ${w + 1}，所以 m[${i + 1},${j + 1}] = ${best}，s[${i + 1},${j + 1}] = ${w + 1}。${L.filter(t => t.endsWith('= ' + best)).length > 1 ? '有平手的切法，程式用「小於」才更新，所以留下先算到的那個。' : ''}`,
        { f: L.map((t, k) => (k === w - i ? `<b>${t}</b>` : t)).join('<br>'), cur: [i, j], src: [[i, w], [w + 1, j]], mark: i ? '' : `l = ${l}` });
    }
    const par = (i, j) => (i === j ? LET[i] : `(${par(i, S[i][j] - 1)}${par(S[i][j], j)})`);
    snap(12, `最少乘法次數是右上角的 m[1,${n}] = ${m[0][n - 1]}，照 s 表切開得到 ${par(0, n - 1)}。`, { cur: [0, n - 1], ans: par(0, n - 1), mark: '結果' });
    return steps;
  },
  view(s, c) {
    const n = c.p.length - 1, h = ['i \\ j', ...Array.from({ length: n }, (_, k) => `${k + 1} ${LET[k]}`)];
    const R = M => M.map((r, i) => [i + 1, ...r.map((v, j) => (j < i ? '' : v ?? ''))]);
    const cls = main => (i, j) => (j < i ? 'void' : s.cur && s.cur[0] === i && s.cur[1] === j ? 'cur' : main && (s.src || []).some(([a, b]) => a === i && b === j) ? 'src' : '');
    return `<div class="ls-dims">${c.p.slice(1).map((v, k) => `<span>${LET[k]}：${c.p[k]}×${v}</span>`).join('')}</div>${formula(s.f)}<div class="ls-two">${grid(h, R(s.m), cls(true), 'm 表（最少次數）')}${grid(h, R(s.S), cls(false), 's 表（在哪裡切）')}</div>`;
  },
};

DEMOS.lcs = {
  title: '最長共同子序列：填表，再沿箭頭走回來',
  presets: [{ label: '課本 ABCBDAB / BDCABA', X: 'ABCBDAB', Y: 'BDCABA' }, { label: '題庫 ABAZDC / BACZDBA', X: 'ABAZDC', Y: 'BACZDBA' }],
  code: ['for i ← 1 to m', '    do for j ← 1 to n', '        do if xᵢ = yⱼ', '             then c[i,j] ← c[i−1,j−1] + 1 ； b ← ↖', '             else if c[i−1,j] ≥ c[i,j−1]', '                 then c[i,j] ← c[i−1,j] ； b ← ↑', '                 else c[i,j] ← c[i,j−1] ； b ← ←', '', 'PRINT-LCS(b, X, i, j)', '    if b = ↖ then PRINT-LCS(i−1, j−1)，再 print xᵢ', '    else if b = ↑ then PRINT-LCS(i−1, j)', '    else PRINT-LCS(i, j−1)'],
  run({ X, Y }) {
    const m = X.length, n = Y.length, c = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i && j ? null : 0))), b = c.map(r => r.map(() => '')), steps = [];
    const snap = (line, text, o = {}) => steps.push(cp({ line, text, c, b, ...o }));
    snap(1, '第 0 列和第 0 行全部是 0，因為和空字串沒有共同的字。');
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      const mark = j === 1 ? `第 ${i} 列 ${X[i - 1]}` : '';
      if (X[i - 1] === Y[j - 1]) {
        c[i][j] = c[i - 1][j - 1] + 1; b[i][j] = '↖';
        snap(4, `[${i},${j}]：兩個字都是 ${X[i - 1]}，左上角 ${c[i - 1][j - 1]} + 1 = ${c[i][j]}，箭頭 ↖（LU）。`, { cur: [i, j], src: [[i - 1, j - 1]], mark });
      } else {
        const up = c[i - 1][j] >= c[i][j - 1];
        c[i][j] = up ? c[i - 1][j] : c[i][j - 1]; b[i][j] = up ? '↑' : '←';
        snap(up ? 6 : 7, `[${i},${j}]：${X[i - 1]} ≠ ${Y[j - 1]}，上面 ${c[i - 1][j]}、左邊 ${c[i][j - 1]}，${up ? (c[i - 1][j] === c[i][j - 1] ? '一樣大時選上面' : '上面比較大') + '，箭頭 ↑（U）' : '左邊比較大，箭頭 ←（L）'}。`, { cur: [i, j], src: [up ? [i - 1, j] : [i, j - 1]], mark });
      }
    }
    let i = m, j = n, out = '';
    const path = [];
    while (i && j) {
      path.push([i, j]);
      const a = b[i][j];
      if (a === '↖') out = X[i - 1] + out;
      snap(a === '↖' ? 10 : a === '↑' ? 11 : 12, a === '↖' ? `[${i},${j}] 是 ↖，收下 ${X[i - 1]}，走到左上角。目前收到「${out}」。` : `[${i},${j}] 是 ${a}，往${a === '↑' ? '上' : '左'}走，不收字。`, { path, mark: path.length === 1 ? '回溯' : '' });
      if (a === '↖') { i--; j--; } else if (a === '↑') i--; else j--;
    }
    snap(10, `碰到邊界停止。最長共同子序列是 ${out}，長度 ${c[m][n]}。`, { path, ans: out, mark: '結果' });
    return steps;
  },
  view: (s, { X, Y }) => grid(['i \\ j', '0', ...[...Y].map((y, j) => `${j + 1} ${y}`)], s.c.map((r, i) => [i ? `${i} ${X[i - 1]}` : '0', ...r.map((v, j) => (v == null ? '' : `<i>${s.b[i][j]}</i>${v}`))]),
    (i, j) => { const at = L => (L || []).some(([a, b]) => a === i && b === j); return at(s.path) ? (s.b[i][j] === '↖' ? 'ok' : 'path') : s.cur && at([s.cur]) ? 'cur' : at(s.src) ? 'src' : ''; }),
};

const KNAP = [
  { label: '題庫 W = 50（A,B,C）', W: 50, u: 10, names: 'ABC', v: [60, 100, 120], w: [10, 20, 30] },
  { label: '題庫 W = 40（A～D）', W: 40, u: 5, names: 'ABCD', v: [70, 120, 140, 60], w: [10, 20, 25, 15] },
  { label: '題庫水果 W = 8', W: 8, u: 1, names: '01234', v: [4500, 5700, 2250, 1100, 6700], w: [4, 5, 2, 1, 6] },
];
DEMOS.knapsack = {
  title: '0/1 背包：每個物品只有「拿」或「不拿」',
  presets: KNAP,
  code: ['for w ← 0 to W', '    do K[0, w] ← 0', 'for i ← 1 to n', '    do for w ← 0 to W', '        do if wᵢ > w', '             then K[i, w] ← K[i−1, w]　　　放不下', '             else K[i, w] ← max(K[i−1, w],', '                                 vᵢ + K[i−1, w − wᵢ])', '回溯：K[i, w] ≠ K[i−1, w] 就是有拿 i'],
  run(c) {
    const C = c.W / c.u, n = c.v.length, K = Array.from({ length: n + 1 }, (_, i) => Array(C + 1).fill(i ? null : 0)), steps = [];
    const snap = (line, text, o = {}) => steps.push(cp({ line, text, K, ...o }));
    snap(2, '第 0 列代表什麼都不能拿，價值全部是 0。');
    for (let i = 1; i <= n; i++) for (let k = 0; k <= C; k++) {
      const wt = c.w[i - 1] / c.u, no = K[i - 1][k], w = k * c.u, nm = c.names[i - 1], mark = k ? '' : `物品 ${nm}`;
      if (wt > k) { K[i][k] = no; snap(6, `容量 ${w} 放不下 ${nm}（重 ${c.w[i - 1]}），照抄上面的 ${no}。`, { cur: [i, k], src: [[i - 1, k]], mark }); continue; }
      const yes = c.v[i - 1] + K[i - 1][k - wt];
      K[i][k] = Math.max(no, yes);
      snap(7, `容量 ${w}：不拿 ${nm} 是 ${no}，拿 ${nm} 是 ${c.v[i - 1]} + K[${i - 1}, ${w - c.w[i - 1]}] = ${yes}，選 ${K[i][k]}。`, { cur: [i, k], src: [[i - 1, k], [i - 1, k - wt]], mark });
    }
    const pick = [], path = [];
    for (let i = n, k = C; i > 0; i--) {
      path.push([i, k]);
      const t = K[i][k] !== K[i - 1][k];
      if (t) pick.unshift(c.names[i - 1]);
      snap(9, t ? `${K[i][k]} 和上面的 ${K[i - 1][k]} 不同，代表有拿 ${c.names[i - 1]}，剩餘容量 ${(k * c.u) - c.w[i - 1]}。` : `${K[i][k]} 和上面一樣，沒有拿 ${c.names[i - 1]}。`, { path, mark: i === n ? '回溯' : '' });
      if (t) k -= c.w[i - 1] / c.u;
    }
    snap(9, `最高價值 ${K[n][C]}，拿的物品是 ${pick.join('')}。`, { path, ans: pick.join(''), best: K[n][C], mark: '結果' });
    return steps;
  },
  view: (s, c) => grid(['重,值 \\ 容量', ...s.K[0].map((_, k) => k * c.u)], s.K.map((r, i) => [i ? `${c.names[i - 1]}（${c.w[i - 1]},${c.v[i - 1]}）` : '0', ...r.map(v => v ?? '')]),
    (i, j) => { const at = L => (L || []).some(([a, b]) => a === i && b === j); return at(s.path) ? 'ok' : s.cur && at([s.cur]) ? 'cur' : at(s.src) ? 'src' : ''; }),
};

DEMOS.obst = {
  title: '最佳二元搜尋樹：試每一個鍵當根',
  presets: [{ label: '課本 5 個鍵', p: [15, 10, 5, 10, 20], q: [5, 10, 5, 5, 5, 10] }],
  code: ['for i ← 1 to n + 1', '    do e[i, i−1] ← qᵢ₋₁ ； w[i, i−1] ← qᵢ₋₁', 'for l ← 1 to n', '    do for i ← 1 to n − l + 1', '        do j ← i + l − 1', '           w[i, j] ← w[i, j−1] + pⱼ + qⱼ', '           for r ← i to j', '               do t ← e[i, r−1] + e[r+1, j] + w[i, j]', '                  取最小的 t 放進 e[i, j] ； root[i, j] ← r'],
  run({ p, q }) { // 機率 ×100 用整數算，避免小數誤差
    const n = p.length, mk = () => Array.from({ length: n + 2 }, () => Array(n + 1).fill(null)), e = mk(), w = mk(), R = mk(), steps = [], d = v => (v / 100).toFixed(2);
    const snap = (line, text, o = {}) => steps.push(cp({ line, text, e, w, R, ...o }));
    for (let i = 1; i <= n + 1; i++) e[i][i - 1] = w[i][i - 1] = q[i - 1];
    snap(2, '沒有任何鍵的子樹只剩一個虛擬鍵，成本就是 qᵢ₋₁。');
    for (let l = 1; l <= n; l++) for (let i = 1; i + l <= n + 1; i++) {
      const j = i + l - 1, L = [];
      w[i][j] = w[i][j - 1] + p[j - 1] + q[j];
      for (let r = i; r <= j; r++) {
        const t = e[i][r - 1] + e[r + 1][j] + w[i][j];
        L.push([r, `根 k${r}：${d(e[i][r - 1])} + ${d(e[r + 1][j])} + ${d(w[i][j])} = ${d(t)}`]);
        if (e[i][j] == null || t < e[i][j]) { e[i][j] = t; R[i][j] = r; }
      }
      snap(9, `k${i}～k${j} 的最佳根是 k${R[i][j]}，e[${i},${j}] = ${d(e[i][j])}。`, { f: L.map(([r, t]) => (r === R[i][j] ? `<b>${t}</b>` : t)).join('<br>'), cur: [i, j], mark: i === 1 ? `l = ${l}` : '' });
    }
    snap(9, `整棵樹的根是 k${R[1][n]}，期望搜尋成本 ${d(e[1][n])}。`, { cur: [1, n], best: d(e[1][n]), mark: '結果' });
    return steps;
  },
  view(s, c) {
    const n = c.p.length, h = ['i \\ j', ...Array.from({ length: n + 1 }, (_, j) => j)], cl = (i, j) => (j < i ? 'void' : s.cur && s.cur[0] === i + 1 && s.cur[1] === j ? 'cur' : '');
    const T = (M, f) => Array.from({ length: n + 1 }, (_, i) => [i + 1, ...M[i + 1].map(v => (v == null ? '' : f(v)))]);
    return `${formula(s.f)}<div class="ls-two">${grid(h, T(s.e, v => (v / 100).toFixed(2)), cl, 'e 表（期望成本）')}${grid(h, T(s.R, v => 'k' + v), cl, 'root 表（最佳根）')}</div>`;
  },
};

/* ================= 第 11 章：貪婪演算法 ================= */
DEMOS.activity = {
  title: '活動選擇：每次選最早結束的相容活動',
  presets: [{ label: '課本 11 個活動', s: [1, 3, 0, 5, 3, 5, 6, 8, 8, 2, 12], f: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] }, { label: '題庫另一組', s: [2, 1, 4, 3, 6, 5, 7, 9, 8, 11, 13], f: [4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 16] }],
  code: ['n ← length[s]', 'A ← {a₁}', 'i ← 1', 'for m ← 2 to n', '    do if sₘ ≥ fᵢ', '         then A ← A ∪ {aₘ}', '              i ← m', 'return A'],
  run({ s, f }) {
    const steps = [], A = [0];
    let i = 0;
    const snap = (line, text, o = {}) => steps.push(cp({ line, text, A, i, ...o }));
    snap(2, `活動已經依結束時間排好。第一個 a1 最早結束，一定選它，f = ${f[0]}。`, { mark: '選 a1' });
    const no = [];
    for (let m = 1; m < s.length; m++) {
      const ok = s[m] >= f[i], t = `s${m + 1} = ${s[m]} ${ok ? '≥' : '<'} f${i + 1} = ${f[i]}`;
      if (ok) { A.push(m); snap(6, `${t}，不重疊，選 a${m + 1}，之後改和它的結束時間 ${f[m]} 比。`, { m, no, mark: `選 a${m + 1}` }); i = m; } else { no.push(m); snap(5, `${t}，和 a${i + 1} 重疊，跳過 a${m + 1}。`, { m, no }); }
    }
    snap(8, `最多可以選 ${A.length} 個：{${A.map(k => 'a' + (k + 1)).join(', ')}}。`, { no, ans: A.map(k => 'a' + (k + 1)).join(''), mark: '結果' });
    return steps;
  },
  view(s, c) {
    const M = Math.max(...c.f), bar = k => `left:${c.s[k] / M * 100}%;width:${(c.f[k] - c.s[k]) / M * 100}%`;
    return `<div class="ls-gantt">${c.s.map((_, k) => `<div class="${s.A.includes(k) ? 'ok' : (s.no || []).includes(k) ? 'no' : ''} ${s.m === k ? 'cur' : ''}"><span>a${k + 1}</span><div><i style="${bar(k)}">${c.s[k]}–${c.f[k]}</i><u style="left:${c.f[s.i] / M * 100}%"></u></div></div>`).join('')}</div>`;
  },
};

DEMOS.greedyknap = {
  title: '貪婪背包：依單位價值由高到低拿',
  presets: KNAP.slice(0, 2),
  code: ['算出每個物品的單位價值 vᵢ / wᵢ', '依單位價值由高到低排序', '還放得下 → 整個拿走', '放不下（0/1 背包）→ 跳過', '放不下（分數背包）→ 切一部分補滿'],
  run(c) {
    const o = c.v.map((v, i) => ({ n: c.names[i], v, w: c.w[i], r: v / c.w[i] })).sort((a, b) => b.r - a.r), steps = [];
    let left = c.W, val = 0; const got = [], bag = [];
    const snap = (line, text, x = {}) => steps.push(cp({ line, text, o, left, val, bag, ...x }));
    snap(2, `單位價值：${o.map(x => `${x.n} = ${x.v}/${x.w} = ${+x.r.toFixed(2)}`).join('，')}。由高到低拿。`, { mark: '排序' });
    let frac = null;
    for (const x of o) {
      if (x.w <= left) { left -= x.w; val += x.v; got.push(x.n); bag.push([x.n, x.w]); snap(3, `拿 ${x.n}，價值累積 ${val}，剩餘容量 ${left}。`, { cur: x.n, mark: `拿 ${x.n}` }); } else {
        if (!frac && left) frac = [x, left, val];
        snap(4, `${x.n} 重 ${x.w}，只剩 ${left}，放不下，0/1 背包只能跳過。`, { cur: x.n });
      }
    }
    snap(4, `0/1 背包用貪婪法得到 ${val}（${got.sort().join('')}）。動態規劃可以得到更高的價值，所以 0/1 背包不能用貪婪法。`, { ans: got.join(''), best: val, mark: '0/1 結果' });
    if (frac) {
      const [x, l, v0] = frac, add = x.v * l / x.w;
      left = 0; val = +(v0 + add).toFixed(2); bag.length = 0; let u = c.W;
      for (const y of o) { const t = Math.min(y.w, u); if (t) bag.push([y.n, t]); u -= t; if (y === x) break; }
      snap(5, `如果可以切（分數背包），就拿 ${l}/${x.w} 的 ${x.n} 補滿，多 ${+add.toFixed(2)}，總價值 ${val}，這時貪婪法就是最佳解。`, { cur: x.n, mark: '分數背包' });
    }
    return steps;
  },
  view: (s, c) => `${grid(['物品', ...s.o.map(x => x.n)], [['價值', ...s.o.map(x => x.v)], ['重量', ...s.o.map(x => x.w)], ['單位價值', ...s.o.map(x => +x.r.toFixed(2))]], (_, j) => (s.o[j].n === s.cur ? 'cur' : s.bag.some(b => b[0] === s.o[j].n) ? 'ok' : ''))}
    <div class="ls-bag">${s.bag.map(([n, w]) => `<span style="width:${w / c.W * 100}%">${n} ${w}</span>`).join('')}</div><div class="ls-now">價值 <span class="ls-chip">${s.val}</span>　剩餘容量 <span class="ls-chip">${s.left}</span></div>`,
};

DEMOS.huffman = {
  title: '霍夫曼編碼：一直合併最小的兩個',
  presets: [{ label: '課本 45,13,12,16,9,5', F: { a: 45, b: 13, c: 12, d: 16, e: 9, f: 5 } }, { label: '題庫 35,20,18,12,10,5', F: { a: 35, b: 20, c: 18, d: 12, e: 10, f: 5 } }],
  code: ['n ← |C|', 'Q ← C', 'for i ← 1 to n − 1', '    do allocate a new node z', '       left[z] ← x ← EXTRACT-MIN(Q)', '       right[z] ← y ← EXTRACT-MIN(Q)', '       f[z] ← f[x] + f[y]', '       INSERT(Q, z)', 'return EXTRACT-MIN(Q)'],
  run({ F }) {
    let Q = Object.entries(F).map(([c, f]) => ({ c, f })).sort((a, b) => a.f - b.f);
    const steps = [], snap = (line, text, o = {}) => steps.push(cp({ line, text, Q, ...o })), N = Q.length;
    snap(2, '把所有字元依頻率由小到大放進優先佇列。', { mark: '開始' });
    for (let i = 1; i < N; i++) {
      const [x, y] = Q, nm = t => t.c || `(${t.f})`;
      snap(6, `取出最小的兩個：${nm(x)} = ${x.f} 放左邊，${nm(y)} = ${y.f} 放右邊。`, { pick: 2 });
      const z = { f: x.f + y.f, l: x, r: y, z: i };
      Q = Q.slice(2); const at = Q.findIndex(t => t.f > z.f);
      Q.splice(at < 0 ? Q.length : at, 0, z);
      snap(8, `合併成新節點 ${x.f} + ${y.f} = ${z.f}，放回佇列。`, { new: i, mark: `合併 ${i}` });
    }
    const code = {}; (function go(t, s) { if (t.c) code[t.c] = s; else { go(t.l, s + '0'); go(t.r, s + '1'); } })(Q[0], '');
    const B = Object.entries(code).reduce((a, [c, s]) => a + F[c] * s.length, 0);
    snap(9, `左邊標 0、右邊標 1，從根走到葉就是編碼。頻率越高的字元離根越近，編碼越短。總成本 B(T) = ${B}。`, { code, mark: '編碼' });
    return steps;
  },
  view(s) {
    // 每棵樹各自排版：葉節點由左到右平均分配，往上取中點
    let x = 0, out = '', H = 0;
    const put = (t, d, on) => {
      H = Math.max(H, d);
      if (t.c) { t.x = x; x += 54; } else { put(t.l, d + 1, on); put(t.r, d + 1, on); t.x = (t.l.x + t.r.x) / 2; }
      t.d = d; t.on = on || (s.new && t.z === s.new);
    };
    const T = cp(s.Q), Y = d => 24 + d * 56, X = v => v + 28;
    T.forEach((t, k) => { put(t, 0, s.pick && k < s.pick); x += 14; });
    const draw = t => {
      if (!t.c) for (const [k, u] of [['0', t.l], ['1', t.r]]) {
        out += `<path class="ge ${s.code ? 'ok' : 'n'}" d="M${X(t.x)} ${Y(t.d) + 17}L${X(u.x)} ${Y(u.d) - 17}"/><text class="t" x="${(X(t.x) + X(u.x)) / 2 + (k === '0' ? -11 : 11)}" y="${(Y(t.d) + Y(u.d)) / 2}">${k}</text>`; draw(u);
      }
      out += `<g class="gn ${t.on ? 'cur' : t.c ? 'leaf' : ''}">${t.c ? `<rect x="${X(t.x) - 23}" y="${Y(t.d) - 17}" width="46" height="34" rx="6"/>` : `<circle cx="${X(t.x)}" cy="${Y(t.d)}" r="18"/>`}<text x="${X(t.x)}" y="${Y(t.d) + 5}">${t.c ? t.c + ':' : ''}${t.f}</text></g>`;
    };
    T.forEach(draw);
    return `<svg class="ls-graph ls-huff" viewBox="0 0 ${Math.max(x, 380)} ${Y(H) + 30}">${out}</svg>${s.code ? grid(['字元', ...Object.keys(s.code).sort()], [['編碼', ...Object.keys(s.code).sort().map(c => s.code[c])]], () => 'ok') : ''}`;
  },
};

/* ================= 第 12 章：最小生成樹 ================= */
const G9 = { a: [30, 125], b: [120, 40], c: [260, 40], d: [400, 40], e: [490, 125], f: [400, 210], g: [260, 210], h: [120, 210], i: [190, 125] };
const up = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toUpperCase(), v]));
const E = s => s.split(' ').map(t => [t[0], t[1], +t.slice(2)]);
const MST_G = [
  { label: '課本圖', w: 520, h: 250, nodes: G9, edges: E('ab4 bc8 cd7 de9 ef10 fg2 gh1 ah8 bh11 hi7 ci2 gi6 cf4 df14') },
  { label: '題庫圖（A～I）', w: 520, h: 250, nodes: up(G9), edges: E('AB3 BC9 CD6 DE8 EF11 FG3 GH1 AH7 BH10 HI4 CI2 GI7 CF5 DF12') },
  { label: '題庫圖（A～G）', w: 440, h: 250, nodes: { A: [30, 125], B: [130, 35], C: [310, 35], D: [130, 215], E: [410, 125], F: [220, 125], G: [310, 215] }, edges: E('AB3 BC6 CF2 CE5 CG4 AD7 BD8 FG1 EG9 DG9') },
];
const eName = ([u, v]) => `(${[u, v].sort().join('')})`;
DEMOS.kruskal = {
  title: 'Kruskal：邊由小到大，不形成迴路就收',
  presets: MST_G,
  code: ['A ← ∅', 'for each vertex v ∈ V[G]', '    do MAKE-SET(v)', 'sort the edges of E by nondecreasing weight w', 'for each edge (u, v) ∈ E, 由小到大', '    do if FIND-SET(u) ≠ FIND-SET(v)', '        then A ← A ∪ {(u, v)}', '             UNION(u, v)', 'return A'],
  run(g) {
    const V = Object.keys(g.nodes).sort(), set = Object.fromEntries(V.map(v => [v, v])), steps = [], A = [], no = [];
    const order = g.edges.map((e, k) => k).sort((a, b) => g.edges[a][2] - g.edges[b][2] || eName(g.edges[a]).localeCompare(eName(g.edges[b])));
    let sum = 0;
    const groups = () => V.filter(v => set[v] === v).map(r => V.filter(v => set[v] === r).join(''));
    const snap = (line, text, o = {}) => steps.push(cp({ line, text, A, no, sum, G: groups(), order, ...o }));
    snap(3, `每個頂點自己是一個集合，共 ${V.length} 個集合。`);
    snap(4, `邊依權重由小到大排序：${order.map(k => g.edges[k].slice(0, 2).join('') + g.edges[k][2]).join('、')}。`, { mark: '排序' });
    for (const k of order) {
      const [u, v, w] = g.edges[k];
      if (set[u] !== set[v]) {
        const r = set[v], to = set[u]; for (const x of V) if (set[x] === r) set[x] = to;
        A.push(k); sum += w;
        snap(7, `${eName(g.edges[k])} = ${w}：${u} 和 ${v} 在不同集合，收下並合併。總權重 ${sum}。`, { cur: k, mark: `第 ${A.length} 條 ${eName(g.edges[k])}` });
      } else { no.push(k); snap(6, `${eName(g.edges[k])} = ${w}：${u} 和 ${v} 已經在同一個集合，加進去會形成迴路，丟掉。`, { cur: k }); }
      if (A.length === V.length - 1) break;
    }
    snap(9, `收滿 V − 1 = ${V.length - 1} 條邊就完成了：${A.map(k => eName(g.edges[k])).join('')}，總權重 ${sum}。`, { ans: A.map(k => eName(g.edges[k])), best: sum, mark: '結果' });
    return steps;
  },
  view: (s, g) => `${graphSVG(g, { edge: k => (s.cur === k ? (s.no.includes(k) ? 'no' : 'cur') : s.A.includes(k) ? 'ok' : s.no.includes(k) ? 'dim' : 'n'), node: v => (g.edges.some((e, k) => s.A.includes(k) && (e[0] === v || e[1] === v)) ? 'ok' : '') })}
    <div class="ls-sets"><span>集合</span>${s.G.map(x => `<b>{${[...x].join(',')}}</b>`).join('')}</div><div class="ls-now">總權重 <span class="ls-chip">${s.sum}</span></div>`,
};
DEMOS.prim = {
  title: 'Prim：從一個點長大，每次拉進最近的點',
  presets: MST_G,
  code: ['Q ← V[G]', 'for each u ∈ Q', '    do key[u] ← ∞', 'key[r] ← 0', 'π[r] ← NIL', 'while Q ≠ ∅', '    do u ← EXTRACT-MIN(Q)', '       for each v ∈ Adj[u]', '           do if v ∈ Q and w(u, v) < key[v]', '               then π[v] ← u', '                    key[v] ← w(u, v)'],
  run(g) {
    const V = Object.keys(g.nodes).sort(), r = V[0], key = Object.fromEntries(V.map(v => [v, Infinity])), pi = {}, steps = [], done = [], A = [];
    let sum = 0;
    const snap = (line, text, o = {}) => steps.push(cp({ line, text, key, pi, done, A, sum, ...o }));
    key[r] = 0;
    snap(4, `從 ${r} 出發，key[${r}] = 0，其他都是 ∞。key 代表「連到樹上最便宜的邊」。`, { mark: '初始' });
    while (done.length < V.length) {
      const u = V.filter(v => !done.includes(v)).reduce((a, b) => (key[b] < key[a] ? b : a));
      done.push(u);
      const nb = g.edges.map(([a, b, w], k) => ({ k, v: a === u ? b : b === u ? a : null, w })).filter(x => x.v).sort((a, b) => a.v.localeCompare(b.v));
      if (pi[u]) { A.push(g.edges.findIndex(([a, b]) => (a === u && b === pi[u]) || (b === u && a === pi[u]))); sum += key[u]; }
      const ch = nb.filter(x => !done.includes(x.v) && x.w < key[x.v]);
      snap(7, `取出 key 最小的 ${u}（${key[u]}）${pi[u] ? `，收下邊 ${eName([u, pi[u]])}，總權重 ${sum}` : ''}。`, { u, mark: pi[u] ? `第 ${A.length} 條 ${eName([u, pi[u]])}` : `取出 ${u}` });
      const old = { ...key };
      for (const x of ch) { key[x.v] = x.w; pi[x.v] = u; }
      if (done.length < V.length) snap(ch.length ? 11 : 9, ch.length ? `更新鄰居：${ch.map(x => `key[${x.v}] ${inf(old[x.v])} → ${x.w}`).join('，')}。` : `${u} 的鄰居沒有更便宜的邊，不用更新。`, { u, look: ch.map(x => x.k), chg: ch.map(x => x.v) });
    }
    snap(6, `佇列空了，完成：${A.map(k => eName(g.edges[k])).join('')}，總權重 ${sum}。`, { ans: A.map(k => eName(g.edges[k])), best: sum, mark: '結果' });
    return steps;
  },
  view(s, g) {
    const V = Object.keys(g.nodes).sort();
    return `${graphSVG(g, { edge: k => (s.A.includes(k) ? 'ok' : (s.look || []).includes(k) ? 'cur' : 'n'), node: v => (s.u === v ? 'cur' : s.done.includes(v) ? 'ok' : '') })}
      ${grid(['頂點', ...V], [['key', ...V.map(v => s.key[v])], ['π', ...V.map(v => s.pi[v] || '–')]], (_, j) => ((s.chg || []).includes(V[j]) ? 'cur' : s.done.includes(V[j]) ? 'ok' : ''))}`;
  },
};

/* ================= 第 13 章：最短路徑 ================= */
const N5 = { s: [40, 130], u: [170, 45], v: [370, 45], x: [170, 215], y: [370, 215] };
const SP_VIEW = (s, g) => {
  const V = g.order || Object.keys(g.nodes);
  return `${graphSVG(g, { directed: true, sub: v => s.d[v], edge: k => (s.cur === k ? (s.hit ? 'cur' : 'no') : g.edges[k] && s.pi[g.edges[k][1]] === g.edges[k][0] ? 'ok' : 'n'), node: v => (s.u === v ? 'cur' : (s.S || []).includes(v) ? 'ok' : '') })}${formula(s.f)}
    ${grid(['頂點', ...V], [['d', ...V.map(v => s.d[v])], ['π', ...V.map(v => s.pi[v] || '–')]], (_, j) => (s.hit && g.edges[s.cur][1] === V[j] ? 'cur' : (s.S || []).includes(V[j]) ? 'ok' : ''))}`;
};
// 共用的鬆弛：回傳這一步的說明；min 顛倒時不用（課程只考最短）
function relaxer(g, snap, S0) {
  const V = Object.keys(g.nodes), d = Object.fromEntries(V.map(v => [v, Infinity])), pi = {};
  d[S0] = 0;
  const relax = (k, line, o = {}) => {
    const [u, v, w] = g.edges[k], q = d[u] + w, hit = q < d[v], old = d[v], ws = w < 0 ? `(${w})` : w;
    if (hit) { d[v] = q; pi[v] = u; }
    snap(line, d[u] === Infinity ? `鬆弛 (${u}, ${v})：d[${u}] 還是 ∞，沒有作用。` : hit ? `鬆弛 (${u}, ${v})：${q} 比原本的 ${inf(old)} 小，更新 d[${v}] = ${q}，π[${v}] = ${u}。` : `鬆弛 (${u}, ${v})：${q} 沒有比 ${inf(old)} 小，不變。`,
      { cur: k, hit, f: `d[${u}] + w(${u},${v}) = ${inf(d[u])} + ${ws} = ${inf(hit ? q : d[u] + w)}　${hit ? '<' : '≥'}　d[${v}] = ${inf(old)}`, ...o });
    return hit;
  };
  return { d, pi, relax, V };
}
DEMOS.relax = {
  title: '鬆弛：繞過 u 會不會比較近？',
  presets: [{ label: 'd[v] = 9', w: 300, h: 90, nodes: { u: [60, 40], v: [230, 40] }, edges: [['u', 'v', 2]], dv: 9 }, { label: 'd[v] = 6', w: 300, h: 90, nodes: { u: [60, 40], v: [230, 40] }, edges: [['u', 'v', 2]], dv: 6 }],
  code: ['RELAX(u, v, w)', 'if d[v] > d[u] + w(u, v)', '    then d[v] ← d[u] + w(u, v)', '         π[v] ← u'],
  run({ dv }) {
    const b = { d: { u: 5, v: dv }, pi: {} }, f = `d[u] + w(u,v) = 5 + 2 = 7　${7 < dv ? '<' : '≥'}　d[v] = ${dv}`;
    const st = [{ line: 1, text: `已知走到 u 要 5，走到 v 目前最短是 ${dv}，u 到 v 的邊是 2。`, ...b }, { line: 2, text: '問：先到 u 再走這條邊，會不會比較近？', f, u: 'u', ...b }];
    st.push(dv > 7 ? { line: 4, text: '會！更新 d[v] = 7，並記錄 v 的前驅是 u。', f, cur: 0, hit: true, d: { u: 5, v: 7 }, pi: { v: 'u' } } : { line: 2, text: '不會，d[v] 保持 6。所以鬆弛不一定會改變 d[v]，但絕對不會讓它變大。', f, cur: 0, ...b });
    return st;
  },
  view: SP_VIEW,
};
DEMOS.bellman = {
  title: 'Bellman-Ford：所有邊鬆弛 V − 1 輪',
  presets: [
    { label: '課本圖（有負邊）', w: 420, h: 290, src: 's', nodes: N5, edges: [['u', 'v', 5], ['u', 'x', 8], ['u', 'y', -4], ['v', 'u', -2], ['x', 'v', -3], ['x', 'y', 9], ['y', 'v', 7], ['y', 's', 2], ['s', 'u', 6], ['s', 'x', 7]], bend: { ys: -185 }, at: { uy: .26, xv: .26 } },
    { label: '有負權環', w: 420, h: 200, src: 's', nodes: { s: [40, 100], u: [170, 100], v: [300, 40], x: [380, 150] }, edges: [['s', 'u', 2], ['u', 'v', 3], ['v', 'x', -5], ['x', 'u', 1]] },
  ],
  code: ['INITIALIZE-SINGLE-SOURCE(G, s)', 'for i ← 1 to |V(G)| − 1', '    do for each edge (u, v) ∈ E[G]', '        do RELAX(u, v, w)', 'for each edge (u, v) ∈ E[G]', '    do if d[v] > d[u] + w(u, v)', '        then return FALSE', 'return TRUE'],
  run(g) {
    const steps = [], R = relaxer(g, (line, text, o) => snap(line, text, o), g.src), { d, pi, relax, V } = R;
    function snap(line, text, o = {}) { steps.push(cp({ line, text, d, pi, ...o })); }
    snap(1, `起點 d[${g.src}] = 0，其他都是 ∞。有 ${V.length} 個頂點，所以要做 ${V.length - 1} 輪。`, { mark: '初始' });
    for (let i = 1; i < V.length; i++) {
      let any = false;
      g.edges.forEach((_, k) => { any = relax(k, 4) || any; });
      snap(2, `第 ${i} 輪結束${any ? '' : '，這一輪沒有任何更新'}：${V.map(v => `${v} = ${inf(d[v])}`).join('，')}。`, { mark: `第 ${i} 輪後`, round: i });
    }
    const bad = g.edges.findIndex(([u, v, w]) => d[u] + w < d[v]);
    if (bad >= 0) { const [u, v, w] = g.edges[bad]; snap(7, `再檢查一次，邊 (${u}, ${v}) 還能讓 d[${v}] 從 ${d[v]} 變成 ${d[u] + w}，代表有負權環，回傳 FALSE。`, { cur: bad, mark: 'FALSE', ret: false }); } else snap(8, '每條邊再檢查一次都不能更新，沒有負權環，回傳 TRUE。', { S: V, mark: 'TRUE', ret: true });
    return steps;
  },
  view: SP_VIEW,
};
DEMOS.dag = {
  title: '有向無環圖：照拓樸順序只鬆弛一遍',
  presets: [{ label: '投影片的圖', w: 510, h: 215, src: 's', order: ['r', 's', 't', 'u', 'v', 'x'], nodes: { r: [30, 105], s: [120, 105], t: [210, 105], u: [300, 105], v: [390, 105], x: [480, 105] }, edges: [['r', 's', 5], ['r', 't', 3], ['s', 't', 2], ['s', 'u', 6], ['t', 'u', 7], ['t', 'v', 4], ['t', 'x', 2], ['u', 'v', -1], ['u', 'x', 1], ['v', 'x', -2]], bend: { rt: -70, su: 70, tv: -70, tx: 100, ux: -70 } }],
  code: ['topological sort the vertices of G', 'INITIALIZE-SINGLE-SOURCE(G, s)', 'for each vertex u, 依拓樸順序', '    do for each vertex v ∈ Adj[u]', '        do RELAX(u, v, w)'],
  run(g) {
    const steps = [], { d, pi, relax } = relaxer(g, (...a) => snap(...a), g.src), S = [];
    function snap(line, text, o = {}) { steps.push(cp({ line, text, d, pi, S, ...o })); }
    snap(2, `頂點已經依拓樸順序排成一列（所有邊都往右），起點 s 設為 0。`, { mark: '初始' });
    for (const u of g.order) {
      snap(3, `處理 ${u}，d[${u}] = ${inf(d[u])}。前面的點都處理完了，所以它已經是最終答案。`, { u, mark: `處理 ${u}` });
      g.edges.forEach((e, k) => { if (e[0] === u) relax(k, 5, { u }); });
      S.push(u);
    }
    snap(3, `完成：${g.order.map(v => `${v} = ${inf(d[v])}`).join('，')}。每條邊只看一次，所以是 O(V + E)。`, { mark: '結果' });
    return steps;
  },
  view: SP_VIEW,
};
DEMOS.dijkstra = {
  title: 'Dijkstra：每次把最近的點定案',
  presets: [{ label: '課本圖', w: 420, h: 290, src: 's', nodes: N5, edges: [['s', 'u', 10], ['s', 'x', 5], ['u', 'v', 1], ['u', 'x', 2], ['x', 'u', 3], ['x', 'v', 9], ['x', 'y', 2], ['v', 'y', 4], ['y', 'v', 6], ['y', 's', 7]], bend: { ys: -185 } }],
  code: ['INITIALIZE-SINGLE-SOURCE(G, s)', 'S ← ∅', 'Q ← V[G]', 'while Q ≠ ∅', '    do u ← EXTRACT-MIN(Q)', '       S ← S ∪ {u}', '       for each vertex v ∈ Adj[u]', '           do RELAX(u, v, w)'],
  run(g) {
    const steps = [], { d, pi, relax, V } = relaxer(g, (...a) => snap(...a), g.src), S = [];
    function snap(line, text, o = {}) { steps.push(cp({ line, text, d, pi, S, ...o })); }
    snap(1, `起點 d[${g.src}] = 0，其他都是 ∞，還沒有任何點定案。`, { mark: '初始' });
    while (S.length < V.length) {
      const u = V.filter(v => !S.includes(v)).reduce((a, b) => (d[b] < d[a] ? b : a));
      S.push(u);
      snap(6, `還沒定案的點裡，${u} 的 d = ${d[u]} 最小，把 ${u} 放進 S，之後不會再變。`, { u, mark: `定案 ${u}` });
      g.edges.forEach((e, k) => { if (e[0] === u) relax(k, 8, { u }); });
    }
    snap(4, `Q 空了，結束：${V.map(v => `${v} = ${d[v]}`).join('，')}。`, { mark: '結果' });
    return steps;
  },
  view: SP_VIEW,
};

/* ---------- 播放器：每個 .demo 一個，互不影響 ---------- */
function mountDemo(el) {
  const D = DEMOS[el.dataset.demo];
  if (!D) { el.innerHTML = `<p class="muted">找不到動畫：${LS$(el.dataset.demo)}</p>`; return; }
  let cfg, steps, at = 0, timer = null, all = false;
  el.innerHTML = `<div class="ls-head"><b>${LS$(D.title)}</b><button data-ls="all">攤開全部步驟</button></div>
    ${D.presets.length > 1 || D.custom ? `<div class="ls-pre">${D.presets.map((p, k) => `<button data-ls="pre" data-k="${k}">${LS$(p.label)}</button>`).join('')}${D.custom ? '<button data-ls="own">✏️ 自己輸入數字</button>' : ''}</div>` : ''}
    ${D.custom ? `<form class="ls-own" hidden>${D.custom.fields.map(([k, l, v]) => `<label>${LS$(l)}<input name="${k}" value="${LS$(v)}" autocomplete="off"></label>`).join('')}<button class="primary">計算</button><span class="ls-err" role="alert"></span></form>` : ''}
    <div class="ls-one"><div class="ls-body${D.wide ? ' wide' : ''}"><ol class="tr-code">${D.code.map((l, k) => `<li data-n="${k + 1}" class="${l ? '' : 'blank'}">${LS$(l)}</li>`).join('')}</ol><div class="ls-viz"></div></div>
      <div class="ls-text" aria-live="polite"></div>
      <div class="ls-ctrl"><button data-ls="first" aria-label="回到開頭">⏮</button><button data-ls="prev">◀ 上一步</button><button data-ls="play" class="primary">▶ 播放</button><button data-ls="next">下一步 ▶</button>
        <input type="range" min="0" value="0" aria-label="步驟"><span class="muted ls-count"></span></div>
      <div class="ls-marks"></div></div>
    <div class="ls-all" hidden></div>`;
  const $1 = s => el.querySelector(s), range = () => el.querySelector('.ls-ctrl input');
  const stop = () => { clearInterval(timer); timer = null; $1('[data-ls="play"]').textContent = '▶ 播放'; };
  const show = i => {
    at = Math.max(0, Math.min(steps.length - 1, i));
    const s = steps[at];
    $1('.ls-viz').innerHTML = D.view(s, cfg);
    // 表格比畫面寬時，自動捲到目前這一格
    el.querySelectorAll('.ls-viz .ls-tw').forEach(t => { const c = t.querySelector('td.cur') || [...t.querySelectorAll('td.ok')].at(-1); if (c && t.scrollWidth > t.clientWidth) t.scrollLeft = c.offsetLeft - t.clientWidth / 2; });
    $1('.ls-text').textContent = s.text;
    el.querySelectorAll('.tr-code li').forEach(li => li.classList.toggle('cur', +li.dataset.n === s.line));
    const box = $1('.tr-code'), li = $1('.tr-code li.cur');
    if (li && box.scrollHeight > box.clientHeight) box.scrollTop = li.offsetTop - box.clientHeight / 2; // 虛擬碼太長時，讓目前這一行留在畫面裡
    range().value = at;
    $1('.ls-count').textContent = `${at + 1} / ${steps.length}`;
    el.querySelectorAll('.ls-marks button').forEach(b => b.classList.toggle('on', +b.dataset.k === at));
  };
  const drawAll = () => { $1('.ls-all').innerHTML = steps.map((s, k) => `<figure><figcaption><b>${k + 1}</b>${LS$(s.text)}</figcaption>${D.view(s, cfg)}</figure>`).join(''); };
  const load = (k, own) => {
    stop(); cfg = own || D.presets[k]; steps = D.run(cfg);
    el.querySelector('[data-ls=own]')?.classList.toggle('on', !!own);
    el.querySelectorAll('.ls-pre button').forEach(b => b.classList.toggle('on', +b.dataset.k === k));
    range().max = steps.length - 1;
    $1('.ls-marks').innerHTML = steps.map((s, i) => (s.mark ? `<button data-ls="go" data-k="${i}">${LS$(s.mark)}</button>` : '')).join('');
    show(0); if (all) drawAll();
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-ls]'); if (!b) return;
    const a = b.dataset.ls;
    if (a === 'own') { $1('.ls-own').hidden = !$1('.ls-own').hidden; return; }
    if (a === 'pre') { if (D.custom) $1('.ls-own').hidden = true; return load(+b.dataset.k); }
    if (a === 'all') { all = !all; stop(); b.textContent = all ? '回到逐步播放' : '攤開全部步驟'; $1('.ls-one').hidden = all; $1('.ls-all').hidden = !all; if (all) drawAll(); else $1('.ls-all').innerHTML = ''; return; }
    if (a === 'play') {
      if (timer) return stop();
      if (at >= steps.length - 1) show(0);
      b.textContent = '⏸ 暫停';
      timer = setInterval(() => { if (!el.isConnected) return clearInterval(timer); if (at >= steps.length - 1) return stop(); show(at + 1); }, D.ms || 1700);
      return;
    }
    stop();
    show(a === 'first' ? 0 : a === 'prev' ? at - 1 : a === 'next' ? at + 1 : +b.dataset.k);
  });
  range().addEventListener('input', e => { stop(); show(+e.target.value); });
  $1('.ls-own')?.addEventListener('submit', e => {
    e.preventDefault();
    const err = $1('.ls-err'); err.textContent = '';
    try { load(-1, D.custom.parse(Object.fromEntries(new FormData(e.target)))); } catch (x) { err.textContent = x.message; }
  });
  if (el.cfg) load(-1, el.cfg); else load(0); // 模擬考的解答會直接給這一題的數字
}
if (typeof document !== 'undefined') window.mountDemos = root => root.querySelectorAll('.demo').forEach(mountDemo);
if (typeof module !== 'undefined') { Object.assign(globalThis, { DEMOS, cp, grid, cells, formula, graphSVG, LS$ }); module.exports = { DEMOS }; }

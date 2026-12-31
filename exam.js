'use strict';
/* ========== 模擬考：演算法、作業系統各一份，每份 40 題 ==========
 * EXAM_CALC：作業系統的計算題，數字每次隨機產生，答案由 lessons-os.js 的動畫算出來，
 * 所以解答裡的動畫和答案一定一致。q(cfg) 傳回 { text, html?, fields, demo?, sol? }
 * fields：[標籤, 種類, 答案, 範例]；種類 num 數字、vec 依序的數字、set 不管順序的數字
 */
const EXAM_CALC = (() => {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), one = a => a[R(0, a.length - 1)];
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const run = (k, cfg) => DEMOS[k].run(cfg), end = a => a[a.length - 1], sp = a => a.join(' ');
  const ids = a => a.map(p => +p.slice(1));
  /* 產生「每一步都只有一個程序能做」的資料，順序才會只有一種答案；stuck：最後幾個卡住（死結） */
  function chain(stuck) {
    for (;;) {
      const n = one([4, 5]), ord = mix([...Array(n).keys()]), A = [], N = [], go = n - stuck;
      let W = [R(0, 3), R(0, 3), R(0, 3)], prev = null;
      const V = W.slice(); let ok = true;
      ord.forEach((p, k) => {
        A[p] = [R(0, 3), R(0, 3), R(0, 3)];
        if (k >= go) { const c = R(0, 2); N[p] = W.map((w, j) => (j === c ? w + R(1, 2) : R(0, w))); return; }
        N[p] = W.map(w => R(0, w));
        if (prev) { const up = [0, 1, 2].filter(j => W[j] > prev[j]); if (!up.length) { ok = false; return; } const c = one(up); N[p][c] = R(prev[c] + 1, W[c]); }
        prev = W; W = W.map((w, j) => w + A[p][j]);
      });
      if (!ok || N.some(r => !r.some(Boolean)) || A.some(r => !r.some(Boolean))) continue;
      return { A, N, V, ord: ord.slice(0, go), stuck: ord.slice(go).sort() };
    }
  }
  const after = (st, p) => st.filter(s => s.mark && s.mark.startsWith(`P${p} 完成`))[0].W;
  const tbl = (h, A, B, V) => grid(['程序', 'Allocation', h], A.map((a, i) => ['P' + i, sp(a), sp(B[i])])) + `<p>Available = (${V.join(', ')})</p>`;
  const kb = n => (n >= 1024 ? `${n / 1024} MB` : `${n} KB`);
  const refs = () => { for (;;) { const a = [R(0, 5)]; while (a.length < 12) { const v = R(0, 5); if (v !== a[a.length - 1]) a.push(v); } if (new Set(a).size >= 5) return a; } };

  return {
    banker: {
      ch: 8, name: '銀行家演算法',
      gen() { const c = chain(0); return { A: c.A, M: c.N.map((r, i) => r.map((v, j) => v + c.A[i][j])), V: c.V, ask: c.ord[R(1, c.ord.length - 2)] }; },
      q(c) {
        const st = run('os-banker', { A: c.A, M: c.M, V: c.V }), e = end(st);
        return { text: '系統有 A、B、C 三種資源，目前狀態如下。請用銀行家演算法回答（這題的安全序列只有一種）。', html: tbl('Max', c.A, c.M, c.V),
          fields: [[`P${c.ask} 的 Need`, 'vec', e.N[c.ask], '例如 1,2,2'], ['安全序列', 'vec', ids(e.seq), '例如 P1,P3,P0,P2'], [`P${c.ask} 執行完後的 Available`, 'vec', after(st, c.ask), '例如 5,3,2']], demo: ['os-banker', { A: c.A, M: c.M, V: c.V }] };
      },
    },
    detect: {
      ch: 8, name: '死結偵測',
      gen() { const c = chain(2); return { A: c.A, R: c.N, V: c.V, ask: end(c.ord) }; },
      q(c) {
        const st = run('os-detect', c), e = end(st);
        return { text: '系統目前的分配與請求如下。請用死結偵測演算法回答。', html: tbl('Request', c.A, c.R, c.V),
          fields: [[`P${c.ask} 執行完後的 Available`, 'vec', after(st, c.ask), '例如 3,1,3'], ['哪些程序陷入死結', 'set', ids(e.dead), '例如 P1,P3']], demo: ['os-detect', c] };
      },
    },
    bits: {
      ch: 9, name: '頁數、p、d、記憶體大小',
      gen() { const z = 2 ** R(9, 13), p = R(4, 10), f = R(3, 9); return R(0, 1) ? { z, pages: 2 ** p, frames: 2 ** f } : { z, lbits: p + Math.log2(z), phys: 2 ** f * z }; },
      q(c) {
        const v = end(run('os-bits', c)).v, zs = c.z >= 1024 ? `${c.z / 1024} KB` : `${c.z} bytes`;
        if (c.pages) return { text: `頁面大小 ${zs}，邏輯位址空間有 ${c.pages} 頁，實體記憶體有 ${c.frames} 個框。`, demo: ['os-bits', c],
          fields: [['頁號 p 幾位元', 'num', v.p], ['偏移 d 幾位元', 'num', v.d], ['實體記憶體大小（KB）', 'num', c.frames * c.z / 1024], ['實體位址幾位元', 'num', v.pb]] };
        return { text: `邏輯位址 ${c.lbits} 位元，頁面大小 ${zs}，實體記憶體 ${kb(c.phys / 1024)}。`, demo: ['os-bits', c],
          fields: [['偏移 d 幾位元', 'num', v.d], ['頁號 p 幾位元', 'num', v.p], ['邏輯位址空間有幾頁', 'num', v.pages], ['實體記憶體有幾個框', 'num', v.frames]] };
      },
    },
    addr: {
      ch: 9, name: '邏輯位址換實體位址',
      gen() { const z = one([16, 32, 64]), T = mix([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4); return { z, T, a: R(1, 3) * z + R(1, z - 1) }; },
      q(c) {
        const d = Math.log2(c.z), p = Math.floor(c.a / c.z), bin = c.a.toString(2).padStart(d + 2, '0'), cfg = { z: c.z, pages: 4, frames: 8, addr: bin, fr: c.T[p] };
        return { text: `頁面大小 ${c.z} bytes，共 4 頁、8 個框，頁表如下。邏輯位址是二進位 ${bin}，請換算（都填十進位）。`, html: grid(['頁號', 0, 1, 2, 3], [['框號', ...c.T]]), demo: ['os-bits', cfg],
          fields: [['在第幾頁（從 0 開始）', 'num', p], ['偏移', 'num', c.a % c.z], ['實體位址', 'num', end(run('os-bits', cfg)).out]] };
      },
    },
    frag: {
      ch: 9, name: '分頁的內部碎片',
      gen() { const z = one([1024, 2048, 4096]); return { z, s: R(8, 30) * z + R(100, z - 100) }; },
      q(c) {
        const n = Math.ceil(c.s / c.z), r = c.s % c.z;
        return { text: `頁面大小 ${c.z} bytes，程序大小 ${c.s} bytes。`, fields: [['需要幾個框', 'num', n], ['內部碎片（bytes）', 'num', n * c.z - c.s]],
          sol: [`${c.s} ÷ ${c.z} = ${n - 1} 餘 ${r}，剩下的 ${r} bytes 也要占一個框，所以要 ${n} 個框。`, `最後一框只用了 ${r} bytes，內部碎片 = ${c.z} − ${r} = ${c.z - r} bytes。`] };
      },
    },
    tlb: {
      ch: 9, name: 'TLB 有效存取時間',
      gen: () => ({ m: one([50, 100, 200]), t: one([5, 10, 20]), h: one([80, 90, 95, 98]) }),
      q: c => ({ text: `記憶體存取 ${c.m} ns，TLB 查詢 ${c.t} ns，命中率 ${c.h}%。TLB 查詢時間要計入，頁表放在記憶體。`, demo: ['os-tlb', c],
        fields: [['命中時花多久（ns）', 'num', c.t + c.m], ['沒命中時花多久（ns）', 'num', c.t + 2 * c.m], ['有效存取時間（ns）', 'num', end(run('os-tlb', c)).out]] }),
    },
    page: {
      ch: 10, name: '頁面置換',
      gen: () => ({ alg: one(['fifo', 'lru', 'opt']), refs: refs(), n: one([3, 3, 4]) }),
      q(c) {
        const e = end(run('os-' + c.alg, c)), nm = { fifo: '先進先出（FIFO）', lru: 'LRU', opt: '最佳置換（OPT）' }[c.alg];
        return { text: `參考字串 ${c.refs.join(', ')}，有 ${c.n} 個框，一開始都是空的。用${nm}。`, demo: ['os-' + c.alg, c],
          fields: [['缺頁幾次', 'num', e.faults], ...(c.alg === 'opt' ? [['命中幾次', 'num', c.refs.length - e.faults]] : [['最後框裡有哪些頁（順序不拘）', 'set', end(e.cols).F.filter(x => x != null), '例如 1,2,5']])] };
      },
    },
    eat: {
      ch: 10, name: '需求分頁的有效存取時間',
      gen: () => ({ m: one([100, 200]), s: one([4, 5, 8, 10]), n: one([1000, 2000, 5000]) }),
      q: c => ({ text: `記憶體存取 ${c.m} ns，缺頁處理 ${c.s} ms，平均每 ${c.n} 次存取缺頁一次。`, demo: ['os-eat', c],
        fields: [['有效存取時間（μs，取到小數一位）', 'num', Math.round(end(run('os-eat', c)).out / 100) / 10, '例如 8.2', 0.051]] }),
    },
    alloc: {
      ch: 10, name: '比例分配框架',
      gen() { for (;;) { const z = [R(8, 40), R(50, 130), R(20, 80)].slice(0, one([2, 3])), m = R(40, 90); if (z.every(s => { const x = s * m / z.reduce((a, b) => a + b, 0); return x >= 1; })) return { m, z: mix(z) }; } },
      q: c => ({ text: `有 ${c.m} 個可用的框，${c.z.map((s, i) => `P${i} 有 ${s} 頁`).join('、')}。用比例分配，小數無條件捨去。`, demo: ['os-alloc', c],
        fields: end(run('os-alloc', c)).a.map((a, i) => [`P${i} 分到幾個框`, 'num', a]) }),
    },
    buddy: {
      ch: 10, name: '夥伴系統',
      gen() { const t = one([256, 512, 1024]); let r; do r = R(9, t / 2 - 1); while (Number.isInteger(Math.log2(r))); return { t, r }; },
      q(c) { const z = end(run('os-buddy', c)).out; return { text: `夥伴系統有一整塊 ${c.t} KB，核心要求 ${c.r} KB。`, demo: ['os-buddy', c], fields: [['分配到多大的區塊（KB）', 'num', z], ['內部碎片（KB）', 'num', z - c.r]] }; },
    },
  };
})();

/* 計算題一格的批改 */
function examField([, kind, ans, , tol], input) {
  const s = String(input || '').normalize('NFKC').replace(/[−–—]/g, '-').trim();
  if (!s) return false;
  if (kind === 'num') { const m = /^-?\d[\d,]*(?:\.\d+)?|^-?\.\d+/.exec(s.replace(/\s/g, '')); return !!m && Math.abs(Number(m[0].replace(/,/g, '')) - ans) <= (tol || 1e-6); }
  let a = (s.match(/\d+/g) || []);
  if (a.length === 1 && a[0].length === ans.length && ans.every(v => v < 10)) a = [...a[0]]; // 532 當成 5,3,2
  a = a.map(Number);
  const f = x => (kind === 'set' ? [...new Set(x)].sort((p, q) => p - q) : x).join();
  return f(a) === f(ans);
}
if (typeof module !== 'undefined') module.exports = { EXAM_CALC, examField };

if (typeof document !== 'undefined') (() => {
  const EX = 'qb_exam_v1', HIS = 'qb_exam_hist_v1', SET = 'qb_exam_set_v1';
  const PLAN = {
    演算法: { chs: ['9', '10', '11', '12', '13'], parts: [['single', 10], ['multi', 10], ['fill', 20]] },
    作業系統: { chs: ['7', '8', '9', '10'], parts: [['single', 15], ['multi', 15], ['fill', 5], ['calc', 5]] },
  };
  const NAME = { single: '單選題', multi: '複選題', fill: '填空題', calc: '計算題' };
  const PT = 100 / 40;
  // 缺圖的題目，還有重新計算後和題庫答案不同的題目，都不出
  const SKIP = new Set(['w13-8a45219f', 'w13-f984e30b', 'w13-a1727303', '2691', '2693', '2704', '2764', '2765', '2809']);
  const root = () => $('#exam-root');
  let E = lsGet(EX, null), drawn = '', timer = null, onlyBad = false, asking = false;
  let subject = lsGet(SET, {}).subject || '演算法';
  const save = () => lsSet(EX, E);
  const setting = () => { const s = lsGet(SET, {}); return { limit: s.limit ?? 60, chs: { ...Object.fromEntries(Object.entries(PLAN).map(([k, p]) => [k, p.chs])), ...s.chs } }; };

  /* ---------- 出題 ---------- */
  const zhText = s => (s.match(/[\u4e00-\u9fff]/g) || []).length >= 4;
  const stem = q => normQ(q.text).slice(0, 60);
  const pool = (sj, ch, type) => active().filter(q => subjectOf(q) === sj && q.chapter === ch && q.type === type && hasAnswer(q) && zhText(q.text) && !SKIP.has(baseId(q.id)));
  function pick(sj, chs, type, n, used) { // 各章輪流抽，題目開頭一樣的只出一題
    const by = shuffle(chs).map(c => shuffle(pool(sj, c, type))), out = [];
    while (out.length < n && by.some(b => b.length)) for (const b of by) {
      while (b.length && out.length < n) { const q = b.pop(), k = stem(q); if (used.has(k)) continue; used.add(k); out.push(q); break; }
    }
    return out;
  }
  function pickCalc(chs, n) { // 選到的章節先各出一題，其餘隨機，題型用完才重複
    const keys = shuffle(Object.keys(EXAM_CALC).filter(k => chs.includes(String(EXAM_CALC[k].ch))));
    if (!keys.length) return [];
    const main = ['banker', 'bits', 'page'].filter(k => keys.includes(k)), rest = keys.filter(k => !main.includes(k)), all = [...main, ...rest], out = [];
    while (out.length < n) out.push(all[out.length % all.length]);
    return out.sort((a, b) => EXAM_CALC[a].ch - EXAM_CALC[b].ch).map(k => ({ calc: k, cfg: EXAM_CALC[k].gen(), type: 'calc' }));
  }
  function make(sj, chs) {
    const used = new Set(), items = [];
    for (const [type, n] of PLAN[sj].parts) {
      const got = type === 'calc' ? pickCalc(chs, n) : pick(sj, chs, type, n, used).map(q => ({ id: q.id, type, order: type === 'fill' ? null : shuffle(sortedKeys(q)) }));
      if (got.length < n) return { err: `${NAME[type]}只找到 ${got.length} 題，不夠 ${n} 題，請多選幾章。` };
      items.push(...got);
    }
    return { items };
  }

  /* ---------- 批改 ---------- */
  const loose = s => normFill(s).replace(/[-_'’.()]/g, '');
  const same = (a, b) => normFill(a) === normFill(b) || (/[a-z]/i.test(a) && !/[\d(]/.test(a) && loose(a) === loose(b));
  const Q = it => DB.questions[it.id];
  const cache = new Map();
  const calcQ = it => { const k = it.calc + JSON.stringify(it.cfg); if (!cache.has(k)) cache.set(k, EXAM_CALC[it.calc].q(it.cfg)); return cache.get(k); };
  const answered = i => { const a = E.ans[i]; return !!a && a.some(v => String(v).trim()); };
  function parts(it, a = []) { // 每一格對不對；選擇題只有一格，要全對
    if (it.type === 'calc') return calcQ(it).fields.map((f, k) => examField(f, a[k]));
    const q = Q(it); if (!q) return [false];
    if (it.type === 'fill') return blankAlts(q).map((alts, k) => !!String(a[k] || '').trim() && alts.some(x => same(x, a[k])));
    return [[...a].sort().join() === [...q.answer].sort().join()];
  }
  const mark = i => { if (E.done.over.includes(i)) return 1; const p = E.done.parts[i]; return p.filter(Boolean).length / p.length; };
  const score = () => Math.round(E.items.reduce((s, _, i) => s + mark(i), 0) * PT * 10) / 10;
  function stat(id, ok, undo) {
    const s = stats[id] || { r: 0, w: 0 };
    if (undo) { if (ok) { s.w = Math.max(0, s.w - 1); s.r++; } else { s.r = Math.max(0, s.r - 1); s.w++; } } else if (ok) s.r++; else s.w++;
    s.last = ok ? 'r' : 'w'; s.t = nowISO(); stats[id] = s; lsSet(LS.stats, stats);
  }
  function history() {
    const h = lsGet(HIS, []).filter(x => x.t !== E.done.t);
    h.unshift({ t: E.done.t, subject: E.subject, score: score(), used: E.done.used });
    lsSet(HIS, h.slice(0, 20));
  }
  function submit(auto) {
    E.done = { t: Date.now(), used: Math.min(Date.now() - E.start, E.limit ? E.limit * 6e4 : Infinity), over: [], auto: !!auto, parts: E.items.map((it, i) => parts(it, E.ans[i])) };
    E.items.forEach((it, i) => { if (it.id && answered(i)) stat(it.id, mark(i) === 1); });
    onlyBad = false; asking = false; save(); history(); render(true); scrollTo(0, 0);
  }

  /* ---------- 畫面 ---------- */
  const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function setup() {
    const st = setting(), p = PLAN[subject], on = new Set(st.chs[subject]), h = lsGet(HIS, []);
    root().innerHTML = `<div class="panel"><h2>模擬考</h2>
      <div class="row ex-sj">${Object.keys(PLAN).map(s => `<button data-ex="sj" data-v="${s}" class="${s === subject ? 'primary' : ''}">${s}</button>`).join('')}</div>
      <p>共 40 題，滿分 100 分，每題 2.5 分：${p.parts.map(([t, n]) => `${NAME[t]} <b>${n}</b> 題`).join('、')}。</p>
      <div class="row">範圍：${p.chs.map(c => `<label class="check"><input type="checkbox" class="ex-ch" value="${c}" ${on.has(c) ? 'checked' : ''}> 第 ${c} 章</label>`).join('')}</div>
      <div class="row"><label>時間 <select id="ex-limit">${[[0, '不限時'], [40, '40 分鐘'], [60, '60 分鐘'], [90, '90 分鐘']].map(([v, l]) => `<option value="${v}" ${v === st.limit ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <button class="primary" data-ex="start">開始考試</button><span class="ls-err" role="alert"></span></div>
      <ul class="muted ex-tips"><li>題目都是中文，從題庫各章平均抽，選項順序會打亂。</li>
        ${subject === '作業系統' ? '<li>計算題的數字每次都不同，交卷後可以看這一題的計算動畫。</li>' : ''}
        <li>複選題要全對才給分。填空和計算題有很多格時，依答對的格數給分。</li>
        <li>作答會自動儲存在這台裝置，關掉再打開可以繼續寫，但時間照樣會走。時間到會自動交卷。</li></ul></div>
      ${h.length ? `<div class="panel"><h2>考試紀錄</h2><div class="table-wrap"><table class="ex-his"><tr><th>日期</th><th>科目</th><th>分數</th><th>用時</th></tr>${h.map(x => `<tr><td>${new Date(x.t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(x.subject)}</td><td><b>${x.score}</b></td><td>${mmss(x.used)}</td></tr>`).join('')}</table></div></div>` : ''}`;
  }
  function fillHint(q, k) { // 只說要填哪一種文字，不透露答案
    const a = String(blankAlts(q)[k]?.[0] || '');
    return /[\u4e00-\u9fff]/.test(a) ? '填中文' : /^[-\d.,\s]+$/.test(a) ? '填數字' : /^[A-Za-z][A-Za-z\s\-'()]*$/.test(a) ? '填英文' : '填答案';
  }
  function itemHTML(it, i) {
    const done = E.done, a = E.ans[i] || [], q = it.type === 'calc' ? null : Q(it), pr = done && done.parts[i], dis = done ? 'disabled' : '';
    if (!q && !it.calc) return `<div class="panel ex-q" id="ex-${i}"><b>${i + 1}.</b> 這題已經從題庫刪除。</div>`;
    const T = done && q ? s => kwHTML(s, q) : esc, c = it.calc && calcQ(it);
    let body, res = '';
    const box = (label, k, ph) => `<div class="fill-row"><span class="muted">${esc(label)}</span><input class="fill-input ex-in" data-i="${i}" data-k="${k}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="第 ${i + 1} 題 ${esc(label)}" placeholder="${esc(ph || '')}" value="${esc(a[k] || '')}" ${dis}>${done ? `<span class="${pr[k] ? 'ex-ok' : 'ex-no'}">${pr[k] ? '✔' : '✘'}</span>` : ''}</div>`;
    if (c) body = c.fields.map((f, k) => box(f[0], k, f[3])).join('');
    else if (it.type === 'fill') { const n = blankCount(q); body = Array.from({ length: n }, (_, k) => box(n > 1 ? `第 ${k + 1} 格` : '答案', k, fillHint(q, k))).join(''); } else {
      body = it.order.map((key, n) => { const on = a.includes(key), right = done && q.answer.includes(key); return `<label class="choice ${done ? (right ? 'right' : on ? 'wrong' : '') : ''}"><input type="${it.type === 'single' ? 'radio' : 'checkbox'}" class="ex-in" name="ex-${i}" data-i="${i}" value="${esc(key)}" ${on ? 'checked' : ''} ${dis}><span>${LETTERS[n]}. ${T(q.options[key])}</span></label>`; }).join('');
    }
    if (done) {
      const m = mark(i), full = m === 1;
      const ans = c ? c.fields.map(f => `${f[0]}：${Array.isArray(f[2]) ? (/序列|死結/.test(f[0]) ? f[2].map(x => 'P' + x) : f[2]).join(', ') : f[2]}`).join('　')
        : it.type === 'fill' ? answerText(q) : it.order.map((k, n) => (q.answer.includes(k) ? `${LETTERS[n]}. ${q.options[k]}` : '')).filter(Boolean).join('　');
      res = `<div class="result ${full ? 'ok' : 'bad'}">${full ? '✔ 答對' : answered(i) ? (m ? `部分答對，得 ${Math.round(m * PT * 10) / 10} 分` : '✘ 答錯') : '沒有作答'}　正確答案：<b>${esc(ans)}</b>
        ${(it.type === 'fill' || c) && answered(i) && (!full || done.over.includes(i)) ? `<button data-ex="over" data-i="${i}">${done.over.includes(i) ? '取消算對' : '我的寫法也對，算我對'}</button>` : ''}</div>
        ${q?.note ? `<div class="note">📝 ${esc(q.note)}</div>` : ''}${q ? explainHTML(q, false) : ''}
        ${c?.sol ? `<div class="callout tip">${c.sol.map(esc).join('<br>')}</div>` : ''}${c?.demo ? `<details class="ex-sol" data-i="${i}"><summary>▶ 看這一題的計算動畫</summary><div class="note-body"></div></details>` : ''}`;
    }
    return `<div class="panel ex-q ${done ? (mark(i) === 1 ? 'good' : 'badq') : ''}" id="ex-${i}"><div class="tags"><span class="tag">第 ${i + 1} 題</span><span class="tag grey">${c ? esc(EXAM_CALC[it.calc].name) : `第 ${esc(q.chapter)} 章`}</span><span class="tag grey">${NAME[it.type]}</span></div>
      <div class="qtext">${T(c ? c.text : q.text)}</div>${c?.html ? `<div class="note-body ex-tbl">${c.html}</div>` : ''}${q?.hint ? `<div class="hint">（${esc(q.hint)}）</div>` : ''}
      ${body}${res}</div>`;
  }
  const navHTML = () => E.items.map((_, i) => `<button data-ex="go" data-i="${i}" class="${E.done ? (mark(i) === 1 ? 'ok' : 'no') : answered(i) ? 'on' : ''}" aria-label="第 ${i + 1} 題${E.done ? '' : answered(i) ? '，已作答' : '，未作答'}">${i + 1}</button>`).join('');
  function left() { return E.limit ? E.start + E.limit * 6e4 - Date.now() : null; }
  function bar() {
    const n = E.items.filter((_, i) => answered(i)).length, l = left();
    $('#ex-time').textContent = l == null ? `已用 ${mmss(Date.now() - E.start)}` : `剩 ${mmss(l)}`;
    $('#ex-time').classList.toggle('hot', l != null && l < 3e5);
    $('#ex-count').textContent = `已寫 ${n} / ${E.items.length}`;
    $('#ex-ask').innerHTML = asking ? `<span>${n < E.items.length ? `還有 ${E.items.length - n} 題沒寫，` : ''}確定要交卷嗎？</span><button class="primary" data-ex="yes">確定交卷</button><button data-ex="no">繼續寫</button>` : '';
  }
  function sections() {
    let last = '', h = '';
    E.items.forEach((it, i) => {
      if (E.done && onlyBad && mark(i) === 1) return;
      if (it.type !== last) { last = it.type; h += `<h3 class="ex-h">${NAME[last]}（${E.items.filter(x => x.type === last).length} 題）</h3>`; }
      h += itemHTML(it, i);
    });
    return h || '<p class="muted">沒有答錯的題目。</p>';
  }
  function render(force) {
    if (!root()) return;
    const key = !E ? 'setup' : E.start + (E.done ? 'done' : 'on');
    clearInterval(timer);
    if (E && !E.items.every(it => it.calc || Q(it)) && !active().length) { root().innerHTML = '<p class="muted">題庫載入中…</p>'; drawn = ''; return; }
    if (E && !E.done && E.limit && left() <= 0) { submit(true); return; }
    if (!E) { setup(); drawn = key; return; }
    if (!E.done) timer = setInterval(() => { if (left() != null && left() <= 0) submit(true); else if (view.tab === 'exam') bar(); }, 1000);
    if (!force && drawn === key) return; // 同步題庫時不重畫，避免打斷作答
    drawn = key;
    if (!E.done) {
      root().innerHTML = `<div class="ex-bar"><b>${esc(E.subject)}模擬考</b><span class="ls-chip" id="ex-time"></span><span id="ex-count"></span><button class="primary" data-ex="submit">交卷</button><details class="ex-navd"><summary>題號</summary><div class="ex-nav">${navHTML()}</div></details><div id="ex-ask" role="alert"></div></div>
        ${sections()}<div class="row"><button class="primary" data-ex="submit">交卷</button><button data-ex="quit">放棄這份考卷</button></div>`;
      bar(); return;
    }
    const by = PLAN[E.subject].parts.map(([t]) => { const ix = E.items.map((x, i) => i).filter(i => E.items[i].type === t); return [NAME[t], Math.round(ix.reduce((s, i) => s + mark(i), 0) * PT * 10) / 10, ix.length * PT]; });
    root().innerHTML = `<div class="panel"><h2>${esc(E.subject)}模擬考成績</h2><div class="big">${score()} 分</div>
      <p class="muted">${E.done.auto ? '時間到，自動交卷。' : ''}用時 ${mmss(E.done.used)}　${by.map(([n, s, m]) => `${n} ${s} / ${m}`).join('　')}</p>
      <div class="ex-nav">${navHTML()}</div>
      <div class="row"><button class="primary" data-ex="new">再考一份新的</button><button data-ex="again">重考同一份</button><label class="check"><input type="checkbox" id="ex-bad" ${onlyBad ? 'checked' : ''}> 只看沒答對的</label></div></div>
      <div id="ex-list">${sections()}</div>`;
  }
  function begin(items, sj, limit) { E = { subject: sj, limit, start: Date.now(), items, ans: items.map(() => []), done: null }; asking = false; save(); render(true); scrollTo(0, 0); }

  /* ---------- 操作 ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('#exam-root [data-ex]'); if (!b) return;
    const act = b.dataset.ex, i = +b.dataset.i;
    if (act === 'sj') { subject = b.dataset.v; lsSet(SET, { ...lsGet(SET, {}), subject }); setup(); }
    if (act === 'start') {
      const st = setting(), chs = PLAN[subject].chs.filter(c => st.chs[subject].includes(c)), r = make(subject, chs);
      if (r.err) $('.ls-err', root()).textContent = r.err; else begin(r.items, subject, st.limit);
    }
    if (act === 'go') { if (E.done && onlyBad) { onlyBad = false; render(true); } b.closest('details')?.removeAttribute('open'); $('#ex-' + i)?.scrollIntoView({ block: 'start' }); }
    if (act === 'submit') { asking = true; bar(); $('#ex-ask [data-ex=yes]').focus({ preventScroll: true }); }
    if (act === 'no') { asking = false; bar(); }
    if (act === 'yes') submit();
    if (act === 'quit' && confirm('放棄這份考卷？寫過的答案會清掉，也不會計分。')) { E = null; save(); render(true); scrollTo(0, 0); }
    if (act === 'new') { E = null; save(); render(true); scrollTo(0, 0); }
    if (act === 'again') begin(E.items.map(it => ({ ...it, order: it.order && shuffle(it.order) })), E.subject, E.limit);
    if (act === 'over') {
      const o = E.done.over, on = !o.includes(i); E.done.over = on ? [...o, i] : o.filter(x => x !== i);
      if (E.items[i].id) stat(E.items[i].id, on, true);
      save(); history(); const y = scrollY; render(true); scrollTo(0, y);
    }
  });
  const write = t => { // 作答：打字和勾選都立刻存
    const i = +t.dataset.i;
    if (t.type === 'text') { const a = E.ans[i] || []; a[+t.dataset.k] = t.value; E.ans[i] = Array.from(a, v => v || ''); } else E.ans[i] = $$(`input[name="ex-${i}"]:checked`, root()).map(x => x.value);
    save(); bar(); $(`.ex-nav [data-i="${i}"]`, root())?.classList.toggle('on', answered(i));
  };
  document.addEventListener('input', e => { if (E && !E.done && e.target.matches?.('#exam-root .ex-in')) write(e.target); });
  document.addEventListener('change', e => {
    const t = e.target; if (!t.closest?.('#exam-root')) return;
    if (t.id === 'ex-bad') { onlyBad = t.checked; $('#ex-list').innerHTML = sections(); }
    if (t.id === 'ex-limit') lsSet(SET, { ...lsGet(SET, {}), limit: +t.value });
    if (t.classList.contains('ex-ch')) { const s = lsGet(SET, {}); lsSet(SET, { ...s, chs: { ...s.chs, [subject]: $$('.ex-ch:checked', root()).map(x => x.value) } }); }
  });
  document.addEventListener('toggle', e => { // 打開時才建立動畫
    const d = e.target; if (!d.matches?.('.ex-sol') || !d.open) return;
    const box = $('.note-body', d); if (box.firstChild) return;
    const [k, cfg] = calcQ(E.items[+d.dataset.i]).demo, el = document.createElement('div');
    el.className = 'demo'; el.dataset.demo = k; el.cfg = cfg; box.append(el); mountDemo(el);
  }, true);

  window.renderExam = render;
  window.examMake = make; // 方便檢查出題結果
  if (view.tab === 'exam') render();
})();

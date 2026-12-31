'use strict';
/* ========== 作業系統的動畫與計算題（沿用 lessons.js 的播放器） ==========
 * wide：畫面需要整個寬度；custom：可以自己輸入數字，parse 傳回設定，格式不對就丟出 Error
 */
{
  const S = (steps, line, text, o = {}) => steps.push(cp({ line, text, ...o }));
  const nums = s => { const a = String(s).split(/[\s,，、]+/).filter(Boolean).map(Number); if (!a.length || a.some(v => !Number.isFinite(v) || v < 0)) throw new Error('請輸入數字，用逗號或空格隔開'); return a; };
  const pos = (s, n) => { const v = Number(s); if (!Number.isFinite(v) || v <= 0) throw new Error(`${n}要大於 0`); return v; };
  const vec = a => `(${a.join(', ')})`;

  /* ================= 第 7 章：同步 ================= */
  DEMOS['os-race'] = {
    title: '競爭條件：count++ 和 count−− 交錯執行',
    presets: [{ label: '交錯執行（出錯）', seq: 'PPCCPC' }, { label: '一個做完再換另一個（正確）', seq: 'PPPCCC' }],
    code: ['生產者 count++ 拆成三步', '   r1 ← count', '   r1 ← r1 + 1', '   count ← r1', '消費者 count−− 拆成三步', '   r2 ← count', '   r2 ← r2 − 1', '   count ← r2'],
    run({ seq }) {
      const st = [], v = { count: 5, r1: '', r2: '' }, i = { P: 0, C: 0 };
      S(st, 1, '一開始 count = 5。生產者加 1、消費者減 1，正確結果應該還是 5。', { v });
      for (const w of seq) {
        const n = i[w]++, r = w === 'P' ? 'r1' : 'r2', who = w === 'P' ? '生產者' : '消費者';
        if (n === 0) v[r] = v.count; else if (n === 1) v[r] += w === 'P' ? 1 : -1; else v.count = v[r];
        S(st, (w === 'P' ? 2 : 6) + n, `${who}：${['把 count 讀進自己的暫存器', '在暫存器裡計算', '把結果寫回 count'][n]}，${n === 2 ? `count = ${v.count}` : `${r} = ${v[r]}`}。`, { v, cur: n === 2 ? 'count' : r });
      }
      S(st, 1, v.count === 5 ? 'count = 5，正確。因為沒有交錯，所以要用臨界區保護。' : `count = ${v.count}，不是 5！結果取決於執行順序，這就是競爭條件。`, { v, cur: 'count' });
      return st;
    },
    view: s => grid(['count（共享）', 'r1（生產者）', 'r2（消費者）'].reduce((a, h) => [...a, h], ['變數']), [['值', s.v.count, s.v.r1, s.v.r2]], (_, j) => (['count', 'r1', 'r2'][j] === s.cur ? 'cur' : '')),
  };

  DEMOS['os-peterson'] = {
    title: "Peterson：我想進去，但先讓你",
    presets: [{ label: 'P0、P1 同時想進去' }],
    code: ['flag[i] ← true　　　　我想進去', 'turn ← j　　　　　　　先讓你', 'while (flag[j] and turn = j) ;　　等', '    臨界區', 'flag[i] ← false　　　我出來了'],
    run() {
      const st = [], v = { flag0: 'F', flag1: 'F', turn: '–', P0: '外面', P1: '外面' };
      const go = (line, text, ch, cur) => { Object.assign(v, ch); S(st, line, text, { v, cur }); };
      go(1, '兩個程序都在外面，flag 都是 false。', {}, '');
      go(1, 'P0 舉手：flag[0] = true。', { flag0: 'T', P0: '想進去' }, 'flag0');
      go(1, 'P1 也舉手：flag[1] = true。', { flag1: 'T', P1: '想進去' }, 'flag1');
      go(2, 'P0 客氣：turn = 1，先讓 P1。', { turn: 1 }, 'turn');
      go(2, 'P1 也客氣：turn = 0，蓋掉剛才的 1。turn 只有一個值，最後寫的人要等。', { turn: 0 }, 'turn');
      go(3, 'P0 檢查：flag[1] 是 true，但 turn = 0 不是 1，不用等。', { P0: '臨界區' }, 'P0');
      go(3, 'P1 檢查：flag[0] 是 true，而且 turn = 0，兩個都成立，只能等。這就是互斥。', { P1: '等待' }, 'P1');
      go(5, 'P0 出來：flag[0] = false。', { flag0: 'F', P0: '外面' }, 'flag0');
      go(4, 'P1 的等待條件不成立了，馬上進去。只等了 P0 一次，符合有限等待。', { P1: '臨界區' }, 'P1');
      return st;
    },
    view: s => grid(['變數', 'flag[0]', 'flag[1]', 'turn'], [['值', s.v.flag0, s.v.flag1, s.v.turn]], (_, j) => (['flag0', 'flag1', 'turn'][j] === s.cur ? 'cur' : '')) +
      grid(['程序', 'P0', 'P1'], [['狀態', s.v.P0, s.v.P1]], (_, j) => (s.v['P' + j] === '臨界區' ? 'ok' : s.cur === 'P' + j ? 'cur' : '')),
  };

  DEMOS['os-buffer'] = {
    title: '有界緩衝區：三個信號量怎麼變',
    presets: [{ label: '放滿為止（n = 3）', n: 3, seq: 'PPPPC' }, { label: '空的時候先拿', n: 3, seq: 'CPPC' }],
    code: ['生產者', '  wait(empty)　　等空位', '  wait(mutex)', '  放入一個項目', '  signal(mutex)', '  signal(full)　　多一個可拿', '消費者', '  wait(full)　　等有東西', '  wait(mutex)', '  拿走一個項目', '  signal(mutex)', '  signal(empty)　　多一個空位'],
    run({ n, seq }) {
      const st = [], v = { mutex: 1, empty: n, full: 0 }, wait = [];
      S(st, 1, `初始值：mutex = 1，empty = n = ${n}，full = 0。`, { v, buf: 0, n, wait });
      const body = (w, woke) => {
        const P = w === 'P', a = P ? 'empty' : 'full', b = P ? 'full' : 'empty', b0 = P ? 1 : 7, nm = P ? '生產者' : '消費者';
        if (!woke) {
          if (v[a] <= 0) { wait.push(w); S(st, b0 + 1, `${nm} wait(${a})：${a} 是 0，${P ? '沒有空位' : '沒有東西'}，只能等。`, { v, buf: v.full, n, cur: a, bad: true, wait }); return; }
        } else S(st, b0 + 1, `剛才等待的${nm}被叫醒，可以繼續 wait(${a})。`, { v, buf: v.full, n, cur: a, wait });
        v[a]--; const items = P ? v.full : v.full + 1;
        S(st, b0 + 1, `${nm} wait(${a})：${a} 減 1，變成 ${v[a]}。`, { v, buf: items, n, cur: a, wait });
        v.mutex = 0; S(st, b0 + 2, `${nm} wait(mutex)：鎖住緩衝區。`, { v, buf: items, n, cur: 'mutex', wait });
        const after = P ? items + 1 : items - 1;
        S(st, b0 + 3, `${nm}${P ? '放入' : '拿走'}一個項目，現在有 ${after} 個。`, { v, buf: after, n, hot: true, wait });
        v.mutex = 1; S(st, b0 + 4, `${nm} signal(mutex)：解鎖。`, { v, buf: after, n, cur: 'mutex', wait });
        v[b]++; S(st, b0 + 5, `${nm} signal(${b})：${b} 加 1，變成 ${v[b]}。`, { v, buf: after, n, cur: b, wait });
        const k = wait.indexOf(P ? 'C' : 'P'); if (k >= 0) { const x = wait.splice(k, 1)[0]; body(x, true); }
      };
      for (const w of seq) { const at = st.length; body(w); if (st[at]) st[at].mark = w === 'P' ? '生產者' : '消費者'; }
      return st;
    },
    view: s => `${cells(Array.from({ length: s.n }, (_, k) => (k < s.buf ? '●' : null)), k => (k < s.buf ? (s.hot && k === s.buf - 1 ? 'hit' : 'full') : ''))}${grid(['信號量', 'mutex', 'empty', 'full'], [['值', s.v.mutex, s.v.empty, s.v.full]], (_, j) => (['mutex', 'empty', 'full'][j] === s.cur ? (s.bad ? 'no' : 'cur') : ''))}<div class="ls-now">等待中：${s.wait.map(w => (w === 'P' ? '生產者' : '消費者')).join('、') || '沒有'}</div>`,
  };

  DEMOS['os-philo'] = {
    title: '哲學家進餐：為什麼會死結',
    presets: [{ label: '每個人都先拿左邊', order: [0, 1, 2, 3, 4], mode: 'left' }, { label: '最多 4 個人', order: [0, 1, 2, 3], mode: 'left' }, { label: '奇數先左、偶數先右', order: [0, 1, 2, 3, 4], mode: 'odd' }],
    code: ['wait(chopstick[i])　　　　　拿一根', 'wait(chopstick[(i+1) % 5])　　拿另一根', '吃飯', 'signal 兩根筷子　　　　　　放下'],
    run({ order, mode }) {
      const st = [], own = Array(5).fill(null), L = i => i, R = i => (i + 1) % 5, fst = i => (mode === 'odd' && i % 2 === 0 ? R(i) : L(i)), snd = i => (fst(i) === L(i) ? R(i) : L(i)), blk = [], done = [];
      const sn = (l, t, o = {}) => S(st, l, t, { own, blk, done, ...o });
      sn(1, '五個人、五根筷子，要拿到左右兩根才能吃。');
      const got = [];
      for (const i of order) { const c = fst(i); if (own[c] == null) { own[c] = i; got.push(i); sn(1, `哲學家 ${i} 拿起第一根：筷子 ${c}。`, { who: i }); } else { blk.push(i); sn(1, `哲學家 ${i} 想先拿筷子 ${c}，但在哲學家 ${own[c]} 手上，等待。這時他手上沒有筷子。`, { who: i }); } }
      let any = true, eaten = 0;
      while (any) {
        any = false;
        for (const i of got.filter(x => !done.includes(x))) {
          const c = snd(i);
          if (own[c] == null) { own[c] = i; sn(3, `哲學家 ${i} 拿到第二根筷子 ${c}，開始吃飯。`, { who: i }); own[c] = null; own[fst(i)] = null; done.push(i); eaten++; sn(4, `哲學家 ${i} 吃完，放下兩根筷子。`, { who: i }); any = true; } else if (!eaten) sn(2, `哲學家 ${i} 等第二根筷子 ${c}，在哲學家 ${own[c]} 手上。`, { who: i });
        }
        for (const i of [...blk]) if (own[fst(i)] == null) { own[fst(i)] = i; got.push(i); blk.splice(blk.indexOf(i), 1); sn(1, `筷子 ${fst(i)} 空出來了，哲學家 ${i} 拿起第一根。`, { who: i }); any = true; }
      }
      sn(eaten ? 4 : 2, eaten ? `每個人都吃到了，沒有死結。${mode === 'odd' ? '因為有人先搶同一根筷子，搶輸的人手上沒有筷子，不會形成循環。' : '因為 5 根筷子給 4 個人，一定有人能湊滿兩根。'}` : '每個人都拿一根、等一根，形成循環等待，誰也吃不到，這就是死結。', { bad: !eaten });
      return st;
    },
    view(s) {
      const P = (r, k) => [150 + r * Math.sin(k * Math.PI * 2 / 5), 125 - r * Math.cos(k * Math.PI * 2 / 5)];
      let g = '<circle cx="150" cy="125" r="34" class="tb"/><text x="150" y="130" class="t">飯</text>';
      for (let i = 0; i < 5; i++) {
        const [x, y] = P(95, i), have = s.own.filter(o => o === i).length;
        g += `<g class="gn ${have === 2 ? 'ok' : s.who === i ? 'cur' : s.done.includes(i) ? 'seen' : ''}"><circle cx="${x}" cy="${y}" r="19"/><text x="${x}" y="${y + 5}">${i}</text></g>`;
        const c = P(66, i - .5), o = s.own[i], to = o == null ? c : P(68, o + (o === i ? -.17 : .17));
        g += `<text class="t ch ${o == null ? '' : 'on'}" x="${to[0]}" y="${to[1] + 5}">/${i}</text>`;
      }
      return `<svg class="ls-graph" style="max-width:340px" viewBox="0 0 300 250">${g}</svg><div class="ls-now">「/數字」是筷子編號，靠近誰就是在誰手上。</div>`;
    },
  };

  /* ================= 第 8 章：死結 ================= */
  const AL = [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]], MX = [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]];
  const AL2 = AL.map(r => r.slice()); AL2[1] = [3, 0, 2]; // P1 要到 (1,0,2) 之後
  const le = (a, b) => a.every((v, k) => v <= b[k]), add = (a, b) => a.map((v, k) => v + b[k]), sub = (a, b) => a.map((v, k) => v - b[k]);
  // ord：照指定順序做；沒給就從 P0 開始一輪一輪找。每個程序分兩步：先比較，再收回資源
  function safety(st, A, N, W, line, word, ord) {
    const n = A.length, fin = Array(n).fill(false), seq = [], P = i => 'P' + i;
    const finish = (i, why) => {
      const old = W;
      S(st, line, `${P(i)}：${word} ${vec(N[i])} ≤ Available ${vec(W)}，每一欄都夠，可以執行。${why}`, { A, N, W, fin, seq, cur: i, ok: true });
      W = add(W, A[i]); fin[i] = true; seq.push(P(i));
      S(st, line + 1, `${P(i)} 執行完，歸還 Allocation：${vec(old)} + ${vec(A[i])} = ${vec(W)}。所以 ${P(i)} 執行完後 Available = ${vec(W)}。`, { A, N, W, fin, seq, cur: i, ok: true, mark: `${P(i)} 完成 → ${W.join(',')}` });
    };
    const skip = i => S(st, line, `${P(i)}：${word} ${vec(N[i])} 沒有 ≤ Available ${vec(W)}，先跳過。`, { A, N, W, fin, seq, cur: i, ok: false });
    if (ord) {
      for (const i of ord) {
        if (!le(N[i], W)) { skip(i); break; }
        const can = A.map((_, k) => k).filter(k => !fin[k] && le(N[k], W));
        finish(i, can.length > 1 ? `現在 ${can.map(P).join('、')} 都可以做，這個順序選 ${P(i)}。` : '');
      }
      return { fin, seq, W };
    }
    let hit = true;
    while (hit && seq.length < n) {
      hit = false;
      for (let i = 0; i < n; i++) { if (fin[i]) continue; if (le(N[i], W)) { finish(i, ''); hit = true; } else skip(i); }
    }
    return { fin, seq, W };
  }
  const BLOG = s => { // 從現在的 Available 往回減，列出每個程序執行完的數字
    const ids = s.seq.map(p => +p.slice(1)), av = [s.W];
    for (let k = ids.length - 1; k >= 0; k--) av.unshift(sub(av[0], s.A[ids[k]]));
    return grid(['執行順序', '開始', ...s.seq], [['歸還', '', ...ids.map(i => s.A[i].join(' '))], ['Available', ...av.map(a => a.join(' '))]], (r, j) => (r === 1 && j === ids.length ? 'cur' : ''));
  };
  const BVIEW = (s, c) => `${grid(['程序', 'Allocation', ...(c.M ? ['Max'] : []), c.M ? 'Need' : 'Request', '完成'], s.A.map((a, i) => ['P' + i, a.join(' '), ...(c.M ? [c.M[i].join(' ')] : []), s.N[i].join(' '), s.fin[i] ? '✓' : '']), i => (s.cur === i ? (s.ok ? 'ok' : 'no') : s.fin[i] ? 'path' : ''))}${BLOG(s)}`;
  const matrix = (s, n) => { const r = String(s).trim().split(/[;；\n]+/).map(x => nums(x)); if (r.some(x => x.length !== r[0].length)) throw new Error(`${n}每一列的數量要一樣`); return r; };
  DEMOS['os-banker'] = {
    title: '銀行家演算法：找安全序列',
    ms: 3000,
    presets: [{ label: '投影片順序 P1,P3,P4,P2,P0', A: AL, M: MX, V: [3, 3, 2], ord: [1, 3, 4, 2, 0] }, { label: '從 P0 依序找', A: AL, M: MX, V: [3, 3, 2] }, { label: 'P1 要求 (1,0,2)', A: AL, M: MX, V: [3, 3, 2], req: [1, [1, 0, 2]] }, { label: '接著 P4 要求 (3,3,0)', A: AL2, M: MX, V: [2, 3, 0], req: [4, [3, 3, 0]] }, { label: '接著 P0 要求 (0,2,0)', A: AL2, M: MX, V: [2, 3, 0], req: [0, [0, 2, 0]] }],
    custom: {
      fields: [['A', 'Allocation（一列一個程序，用 ; 隔開）', '0 1 0; 2 0 0; 3 0 2; 2 1 1; 0 0 2'], ['M', 'Max', '7 5 3; 3 2 2; 9 0 2; 2 2 2; 4 3 3'], ['V', 'Available', '3 3 2'], ['O', '指定執行順序（可留空，用來檢查選項）', '']],
      parse(v) { const A = matrix(v.A, 'Allocation'), M = matrix(v.M, 'Max'), V = nums(v.V); if (A.length !== M.length || A[0].length !== M[0].length || V.length !== A[0].length) throw new Error('三個表的程序數和資源數要一致'); if (A.some((a, i) => !le(a, M[i]))) throw new Error('Allocation 不能大於 Max'); const O = v.O.replace(/[Pp<>]/g, ' ').trim(); if (!O) return { A, M, V }; const ord = nums(O); if (ord.length !== A.length || new Set(ord).size !== A.length || ord.some(i => !A[i])) throw new Error('執行順序要把每個程序各寫一次，例如 1 3 4 2 0'); return { A, M, V, ord }; },
    },
    code: ['Need ← Max − Allocation', '要求：Request ≤ Need？ Request ≤ Available？', '      通過就先假裝給它', 'Work ← Available ； 全部標成未完成', '找 Need ≤ Available 的程序，不夠就跳過', '      執行完：Available ← Available + Allocation', '全部完成 → 安全 ； 有人沒完成 → 不安全'],
    run({ A, M, V, req, ord }) {
      const st = []; A = cp(A); V = V.slice();
      let N = M.map((m, i) => sub(m, A[i]));
      const base = o => ({ A, N, W: V, fin: A.map(() => false), seq: [], ...o });
      S(st, 1, `先算 Need = Max − Allocation，例如 P0 = ${vec(M[0])} − ${vec(A[0])} = ${vec(N[0])}。`, base({ mark: '算 Need' }));
      if (req) {
        const [i, r] = req;
        if (!le(r, N[i])) { S(st, 2, `P${i} 要求 ${vec(r)}，超過它的 Need ${vec(N[i])}，錯誤。`, base({ cur: i, res: 'error' })); return st; }
        if (!le(r, V)) { S(st, 2, `P${i} 要求 ${vec(r)}，但 Available 只有 ${vec(V)}，不夠，P${i} 必須等待。`, base({ cur: i, res: 'wait', mark: '結果' })); return st; }
        S(st, 2, `P${i} 要求 ${vec(r)}：≤ Need ${vec(N[i])}，也 ≤ Available ${vec(V)}，兩關都過。`, base({ cur: i, ok: true, mark: '檢查要求' }));
        V = sub(V, r); A[i] = add(A[i], r); N = M.map((m, k) => sub(m, A[k]));
        S(st, 3, `假裝給它：Available = ${vec(V)}，P${i} 的 Allocation = ${vec(A[i])}，Need = ${vec(N[i])}。再檢查是否安全。`, base({ cur: i, ok: true }));
      }
      S(st, 4, `一開始 Available = ${vec(V)}，${ord ? `照 ${ord.map(i => 'P' + i).join('、')} 的順序檢查` : '從 P0 開始依序找'}。（課本把計算中的 Available 叫做 Work）`, base({}));
      const r = safety(st, A, N, V, 5, 'Need', ord), ok = r.fin.every(Boolean);
      S(st, 7, ok ? `全部完成，安全！安全序列 <${r.seq.join(', ')}>。${req ? `所以可以答應 P${req[0]}。` : '安全序列可能不只一組。'}` : ord ? '這個順序走不下去，所以它不是安全序列。別的順序可能還是安全的。' : `找不到下一個可以完成的程序，不安全。${req ? `所以拒絕 P${req[0]}，讓它等待，並還原資料。` : '不安全不等於已經死結，只是可能會發生。'}`, { A, N, W: r.W, fin: r.fin, seq: r.seq, res: ok ? 'safe' : 'unsafe', mark: '結果' });
      return st;
    },
    view: BVIEW,
  };
  const DA = [[0, 1, 0], [2, 0, 0], [3, 0, 3], [2, 1, 1], [0, 0, 2]], DR = [[0, 0, 0], [2, 0, 2], [0, 0, 0], [1, 0, 0], [0, 0, 2]];
  DEMOS['os-detect'] = {
    title: '死結偵測：用 Request 取代 Need',
    ms: 3000,
    presets: [{ label: '投影片順序 P0,P2,P3,P1,P4', A: DA, R: DR, V: [0, 0, 0], ord: [0, 2, 3, 1, 4] }, { label: '從 P0 依序找', A: DA, R: DR, V: [0, 0, 0] }, { label: 'P2 多要一個 C', A: DA, R: DR.map((r, i) => (i === 2 ? [0, 0, 1] : r)), V: [0, 0, 0] }],
    code: ['Work ← Available', '找 Request ≤ Available 的程序，不夠就跳過', '      執行完：Available ← Available + Allocation', '沒完成的程序就是死結'],
    run({ A, R, V, ord }) {
      const st = []; S(st, 1, `一開始 Available = ${vec(V)}。和銀行家不同，這裡比的是「現在正在要的」Request。`, { A, N: R, W: V, fin: A.map(() => false), seq: [] });
      const r = safety(st, A, R, V, 2, 'Request', ord), d = r.fin.map((f, i) => (f ? '' : 'P' + i)).filter(Boolean);
      S(st, 4, d.length ? `${d.join('、')} 永遠等不到，這些程序陷入死結。` : `全部可以完成，順序 <${r.seq.join(', ')}>，沒有死結。`, { A, N: R, W: r.W, fin: r.fin, seq: r.seq, dead: d, mark: '結果' });
      return st;
    },
    view: BVIEW,
  };
  DEMOS['os-rag'] = {
    title: '資源分配圖：有循環就一定死結嗎？',
    presets: [
      { label: '沒有循環', w: 420, h: 230, rag: true, inst: { R1: 1, R2: 2 }, nodes: { P1: [50, 180], P2: [210, 180], P3: [370, 180], R1: [130, 45], R2: [290, 45] }, edges: [['P1', 'R1', ''], ['R1', 'P2', ''], ['P2', 'R2', ''], ['R2', 'P3', ''], ['R2', 'P1', '']], cyc: null },
      { label: '有循環，各一個實例', w: 420, h: 230, rag: true, inst: { R1: 1, R2: 1 }, nodes: { P1: [80, 180], P2: [340, 180], R1: [210, 45], R2: [210, 185] }, edges: [['P1', 'R1', ''], ['R1', 'P2', ''], ['P2', 'R2', ''], ['R2', 'P1', '']], cyc: [0, 1, 2, 3], dead: true },
      { label: '有循環，多個實例', w: 420, h: 260, rag: true, inst: { R1: 2, R2: 2 }, nodes: { P1: [80, 130], P2: [340, 45], P3: [340, 130], P4: [80, 225], R1: [210, 60], R2: [210, 195] }, edges: [['P1', 'R1', ''], ['R1', 'P3', ''], ['P3', 'R2', ''], ['R2', 'P1', ''], ['R1', 'P2', ''], ['R2', 'P4', '']], cyc: [0, 1, 2, 3], free: ['P2', 'P4'] },
    ],
    code: ['P → R：請求邊，程序在等資源', 'R → P：分配邊，資源被程序佔用', '沿著箭頭走，能不能回到原點？', '沒有循環 → 沒有死結', '有循環，每種資源只有一個 → 死結', '有循環，資源有多個 → 可能死結'],
    run(g) {
      const st = [], done = [];
      S(st, 1, '圓形是程序，方形是資源，方形裡的點是實例數量。', { on: [] });
      g.edges.forEach(([a, b], k) => { done.push(k); S(st, a[0] === 'P' ? 1 : 2, a[0] === 'P' ? `${a} → ${b}：${a} 正在等 ${b}（請求邊）。` : `${a} → ${b}：${a} 的一個實例分配給 ${b}（分配邊）。`, { on: done, cur: k }); });
      if (!g.cyc) S(st, 4, '從任何一點沿箭頭走，都回不到原點，沒有循環，所以一定沒有死結。', { on: done, mark: '結論' });
      else {
        S(st, 3, `找到循環：${g.cyc.map(k => g.edges[k][0]).join(' → ')} → ${g.edges[g.cyc[0]][0]}。`, { on: done, ring: g.cyc, mark: '找循環' });
        S(st, g.dead ? 5 : 6, g.dead ? '每種資源只有一個實例，循環就代表死結。' : `但是 ${g.free.join('、')} 沒有在等任何資源，做完就會釋放一個實例，循環就解開了，所以沒有死結。`, { on: done, ring: g.cyc, free: g.free, dead: g.dead, mark: '結論' });
      }
      return st;
    },
    view: (s, g) => graphSVG(g, { directed: true, sub: n => (g.inst[n] ? '●'.repeat(g.inst[n]) : ''), edge: k => ((s.ring || []).includes(k) ? 'no' : s.cur === k ? 'cur' : s.on.includes(k) ? 'n' : 'dim'), node: n => ((s.free || []).includes(n) ? 'ok' : (s.ring || []).some(k => g.edges[k][0] === n) ? 'cur' : '') }),
  };

  /* ================= 第 9 章：主記憶體 ================= */
  DEMOS['os-fit'] = {
    title: '連續配置：首次、最佳、最差適配',
    presets: ['首次適配', '最佳適配', '最差適配'].map((label, m) => ({ label, m, H: [100, 500, 200, 300, 600], P: [212, 417, 112, 426] })),
    custom: { fields: [['H', '空洞大小', '100, 500, 200, 300, 600'], ['P', '程序大小', '212, 417, 112, 426'], ['m', '方法（1 首次、2 最佳、3 最差）', '1']], parse: v => { const m = Number(v.m) - 1; if (![0, 1, 2].includes(m)) throw new Error('方法請填 1、2 或 3'); return { H: nums(v.H), P: nums(v.P), m }; } },
    code: ['首次適配：第一個放得下的', '最佳適配：放得下的裡面最小的', '最差適配：最大的那一個', '放進去，剩下的變成新的小空洞', '都放不下 → 等待（外部碎片）'],
    run({ H, P, m }) {
      const st = [], h = H.map(x => ({ all: x, left: x, in: [] })), wait = [];
      S(st, m + 1, `空洞依序是 ${H.join('、')} KB，要放 ${P.join('、')} KB。`, { h });
      for (const p of P) {
        const f = h.map((x, i) => i).filter(i => h[i].left >= p);
        if (!f.length) { wait.push(p); S(st, 5, `${p} KB 沒有任何一個空洞放得下，必須等待。剩餘合計 ${h.reduce((a, x) => a + x.left, 0)} KB，但是不連續。`, { h, wait, mark: `${p} 等待` }); continue; }
        const i = m === 0 ? f[0] : f.reduce((a, b) => ((m === 1 ? h[b].left < h[a].left : h[b].left > h[a].left) ? b : a)), was = h[i].left;
        h[i].left -= p; h[i].in.push(p);
        S(st, 4, `${p} KB：放得下的有 ${f.map(k => (k === i ? was : h[k].left)).join('、')}，選${['第一個', '最小的', '最大的'][m]} ${was}，剩 ${h[i].left}。`, { h, cur: i, wait, mark: `放 ${p}` });
      }
      S(st, 5, wait.length ? `${wait.join('、')} KB 放不下。` : '全部都放得下。', { h, wait, end: true, mark: '結果' });
      return st;
    },
    view: s => `<div class="ls-mem">${s.h.map((x, i) => `<div class="${s.cur === i ? 'cur' : ''}"><span>${x.all}</span><div>${x.in.map(p => `<b style="flex:${p}">${p}</b>`).join('')}${x.left ? `<i style="flex:${x.left}">空 ${x.left}</i>` : ''}</div></div>`).join('')}</div><div class="ls-now">等待：${(s.wait || []).join('、') || '沒有'}</div>`,
  };
  DEMOS['os-paging'] = {
    title: '分頁：邏輯位址換成實體位址',
    presets: [{ label: '課本：頁面 4 位元組', z: 4, T: [5, 6, 1, 2], L: [0, 3, 4, 13] }, { label: '頁面 1024 位元組', z: 1024, T: [3, 7, 0, 5], L: [1500, 2048, 4095, 5000] }],
    custom: { fields: [['z', '頁面大小', '1024'], ['T', '頁表（第 0 頁起的框號）', '3, 7, 0, 5'], ['L', '邏輯位址', '1500, 2048']], parse: v => ({ z: pos(v.z, '頁面大小'), T: nums(v.T), L: nums(v.L) }) },
    code: ['頁號 p ← 邏輯位址 ÷ 頁面大小（取商）', '偏移 d ← 邏輯位址 mod 頁面大小（取餘數）', '查頁表：f ← 頁表[p]', '實體位址 ← f × 頁面大小 + d'],
    run({ z, T, L }) {
      const st = [];
      for (const a of L) {
        const p = Math.floor(a / z), d = a % z, f = T[p];
        S(st, 1, `邏輯位址 ${a}：${a} ÷ ${z} 的商是 ${p}，所以在第 ${p} 頁。`, { f: `p = ⌊${a} / ${z}⌋ = <b>${p}</b>`, mark: `位址 ${a}` });
        S(st, 2, `餘數 ${d} 是頁內的偏移，換算前後都不會變。`, { f: `d = ${a} mod ${z} = <b>${d}</b>` });
        if (f == null) { S(st, 3, `頁表沒有第 ${p} 頁，無效位址，觸發中斷（trap）。`, { bad: true, out: 'trap' }); continue; }
        S(st, 3, `查頁表：第 ${p} 頁放在第 ${f} 框。`, { cur: p, f: `f = 頁表[${p}] = <b>${f}</b>` });
        S(st, 4, `實體位址 = ${f * z + d}。`, { cur: p, f: `${f} × ${z} + ${d} = <b>${f * z + d}</b>`, out: f * z + d });
      }
      return st;
    },
    view: (s, c) => formula(s.f) + grid(['頁號 p', ...c.T.map((_, i) => i)], [['框號 f', ...c.T]], (_, j) => (j === s.cur ? 'cur' : '')),
  };
  /* 頁數、p、d、記憶體大小互相換算 */
  const UNIT = { '': 1, B: 1, K: 1024, KB: 1024, M: 1024 ** 2, MB: 1024 ** 2, G: 1024 ** 3, GB: 1024 ** 3 };
  const size = n => { for (const [u, k] of [['GB', 3], ['MB', 2], ['KB', 1]]) if (n >= 1024 ** k && n % 1024 ** k === 0) return `${n / 1024 ** k} ${u}`; return `${n} bytes`; };
  const bytes = (s, n) => { const m = /^([\d.]+)\s*([KMG]?B?)(?:YTES?)?$/i.exec(String(s).trim()); if (!m) throw new Error(`${n}請寫成像 4 KB 或 1024`); return pos(m[1], n) * UNIT[m[2].toUpperCase()]; };
  const lg = n => Math.ceil(Math.log2(n)), pow2 = n => Number.isInteger(Math.log2(n));
  DEMOS['os-bits'] = {
    title: '頁數、p、d、實體記憶體大小',
    ms: 3500,
    presets: [
      { label: '已知頁面大小、頁數、框數', z: 4096, pages: 256, frames: 64 },
      { label: '投影片：頁面 4 bytes', z: 4, pages: 4, frames: 8, addr: '1101', fr: 2 },
      { label: '反過來：已知記憶體大小', z: 1024, lbits: 16, phys: 32768 },
      { label: '位址 101111111（假設頁面 32 bytes）', z: 32, pages: 16, frames: 8, addr: '101111111', fr: 6 },
    ],
    custom: {
      fields: [['z', '頁面大小（2 的次方）', '4 KB'], ['pages', '頁數', '256'], ['frames', '框數（不知道就留空）', '64'], ['addr', '二進位邏輯位址（可留空）', ''], ['fr', '查頁表得到的框號（可留空）', '']],
      parse(v) {
        const z = bytes(v.z, '頁面大小'), int = (s, n) => { const x = pos(s, n); if (!Number.isInteger(x)) throw new Error(`${n}要是整數`); return x; };
        if (!pow2(z)) throw new Error('頁面大小要是 2 的次方，例如 512、1 KB、4 KB');
        const c = { z, pages: int(v.pages, '頁數') };
        if (v.frames.trim()) c.frames = int(v.frames, '框數');
        if (Math.max(c.pages, c.frames || 1) * z > 2 ** 50) throw new Error('數字太大了');
        const a = v.addr.replace(/\s/g, '');
        if (a) {
          if (!/^[01]+$/.test(a)) throw new Error('位址只能有 0 和 1');
          if (parseInt(a, 2) >= c.pages * z) throw new Error(`位址超出邏輯記憶體（最多 ${lg(c.pages) + lg(z)} 位元）`);
          c.addr = a;
          if (v.fr.trim()) { c.fr = Number(v.fr); if (!Number.isInteger(c.fr) || c.fr < 0 || (c.frames && c.fr >= c.frames)) throw new Error('框號要從 0 到框數 − 1'); }
        }
        return c;
      },
    },
    code: ['d ← log₂(頁面大小)', 'p ← log₂(頁數)', '      反過來：p ← 位址位元 − d ； 頁數 ← 2^p', '邏輯位址 ← p + d 位元', '邏輯記憶體 ← 頁數 × 頁面大小', '實體記憶體 ← 框數 × 頁面大小', '      反過來：框數 ← 實體記憶體 ÷ 頁面大小', 'f ← log₂(框數) ； 實體位址 ← f + d 位元', '切位址：右邊 d 位元是偏移，左邊是頁號', '實體位址 ← 框號接上偏移'],
    run({ z, pages, lbits, frames, phys, addr, fr }) {
      const st = [], d = lg(z), v = { z: size(z), d, pages, frames, lb: lbits, ps: phys && size(phys) };
      delete v.d;
      const go = (line, text, ch, cur, o = {}) => { Object.assign(v, ch); S(st, line, text, { v, cur, ...o }); };
      const up = (n, b) => (pow2(n) ? `2 的 ${b} 次方 = ${n}` : `2 的 ${b - 1} 次方不夠，要 2 的 ${b} 次方 = ${2 ** b} 才放得下 ${n}`);
      go(1, `先看題目給什麼：頁面大小 ${size(z)}，${pages ? `頁數 ${pages}` : `邏輯位址 ${lbits} 位元`}${frames ? `，框數 ${frames}` : phys ? `，實體記憶體 ${size(phys)}` : '，沒有給框數'}。其他的 ? 一格一格算出來。`, {}, '');
      go(1, `算 d：一頁有 ${z} bytes，${up(z, d)}，所以偏移 d = ${d} 位元。d 只看頁面大小。`, { d }, ['d', 'd2'], { f: `d = log₂ ${z} = <b>${d}</b>`, mark: '算 d' });
      let p;
      if (pages) { p = lg(pages); go(2, `算 p：有 ${pages} 頁，${up(pages, p)}，所以頁號 p = ${p} 位元。`, { p }, ['p'], { f: `p = log₂ ${pages} = <b>${p}</b>`, mark: '算 p' }); go(4, `邏輯位址 = p + d = ${p} + ${d} = ${p + d} 位元。`, { lb: p + d }, ['lb'], { f: `${p} + ${d} = <b>${p + d}</b> 位元` }); } else {
        p = lbits - d; pages = 2 ** p;
        go(3, `算 p：邏輯位址 ${lbits} 位元，扣掉 d 的 ${d} 位元，剩下 p = ${p} 位元。`, { p }, ['p'], { f: `p = ${lbits} − ${d} = <b>${p}</b>`, mark: '算 p' });
        go(3, `算頁數：p 有 ${p} 位元，可以編 2 的 ${p} 次方 = ${pages} 頁。`, { pages }, ['pages'], { f: `頁數 = 2^${p} = <b>${pages}</b>`, mark: '算頁數' });
      }
      go(5, `邏輯記憶體大小 = 頁數 × 頁面大小 = ${pages} × ${size(z)} = ${size(pages * z)}。`, { ls: size(pages * z) }, ['ls'], { f: `${pages} × ${size(z)} = <b>${size(pages * z)}</b>`, mark: '邏輯大小' });
      if (!frames && !phys) go(6, '題目沒有給框數，就算不出實體記憶體大小。頁數是程式的，框數才是實體記憶體的，兩個不一定一樣。', {}, ['frames', 'ps'], { mark: '結果' });
      else {
        if (frames) go(6, `實體記憶體大小 = 框數 × 頁面大小 = ${frames} × ${size(z)} = ${size(frames * z)}。要用框數，不是頁數。框和頁一樣大。`, { ps: size(frames * z) }, ['ps'], { f: `${frames} × ${size(z)} = <b>${size(frames * z)}</b>`, mark: '實體大小' });
        else { frames = phys / z; go(7, `框數 = 實體記憶體 ÷ 頁面大小 = ${size(phys)} ÷ ${size(z)} = ${frames} 個框。`, { frames }, ['frames'], { f: `${size(phys)} ÷ ${size(z)} = <b>${frames}</b>`, mark: '算框數' }); }
        const f = lg(frames);
        go(8, `框號 f：${up(frames, f)}，要 ${f} 位元。實體位址 = f + d = ${f} + ${d} = ${f + d} 位元。`, { f, pb: f + d }, ['f', 'pb'], { f: `f = log₂ ${frames} = <b>${f}</b>，${f} + ${d} = <b>${f + d}</b> 位元`, mark: addr ? '實體位址' : '結果' });
      }
      if (addr) {
        const w = p + d, a = addr.padStart(w, '0'), pb = a.slice(0, p), db = a.slice(p), pn = parseInt(pb || '0', 2), dn = parseInt(db || '0', 2);
        const row = { a: [pb, db] };
        go(9, `邏輯位址 ${addr}${a !== addr ? `，前面補 0 變成 ${w} 位元` : ''}：從右邊數 ${d} 位元是偏移，左邊 ${p} 位元是頁號。`, {}, '', { ...row, mark: '切位址' });
        go(9, `換成十進位：頁號 ${pb || 0} = ${pn}，偏移 ${db || 0} = ${dn}。所以在第 ${pn} 頁，編號從 0 開始。`, {}, '', { ...row, f: `p = <b>${pn}</b>，d = <b>${dn}</b>` });
        if (fr != null) {
          const fb = fr.toString(2).padStart(frames ? lg(frames) : 1, '0');
          go(10, `查頁表：第 ${pn} 頁在第 ${fr} 框。把頁號換成框號 ${fb}，偏移照抄，實體位址 = ${fb + db} = ${fr * z + dn}。`, {}, '', { ...row, b: [fb, db], out: fr * z + dn, f: `${fr} × ${z} + ${dn} = <b>${fr * z + dn}</b>`, mark: '結果' });
        }
      }
      return st;
    },
    view(s) {
      const v = s.v, q = x => x ?? '?', on = k => (s.cur.includes(k) ? 'cur' : '');
      const L = [['頁數', 'pages', '框數', 'frames'], ['頁號 p 位元', 'p', '框號 f 位元', 'f'], ['偏移 d 位元', 'd', '偏移 d 位元', 'd2'], ['位址總位元', 'lb', '位址總位元', 'pb'], ['記憶體大小', 'ls', '記憶體大小', 'ps']];
      const val = k => (k === 'd2' ? v.d : v[k]);
      const bar = (cap, [x, y], nm) => `<div class="ls-cap">${cap}</div><div class="ls-addr"><span class="hi"><b>${x || '–'}</b><small>${nm}</small></span><span><b>${y || '–'}</b><small>偏移 d</small></span></div>`;
      return `<div class="ls-now">頁面大小 = 框大小 <span class="ls-chip">${v.z}</span></div>${grid(['邏輯（程式）', '', '實體（記憶體）', ''], L.map(([a, k, b, m]) => [a, q(val(k)), b, q(val(m))]), (i, j) => (j === 0 ? on(L[i][1]) : j === 2 ? on(L[i][3]) : 'lab'))}${s.a ? bar('邏輯位址', s.a, '頁號 p') : ''}${s.b ? bar('實體位址', s.b, '框號 f') : ''}${formula(s.f)}`;
    },
  };
  DEMOS['os-segment'] = {
    title: '分段：先檢查長度，再加基底',
    presets: [{ label: '課本段表', T: [[1000, 1400], [400, 6300], [400, 4300], [1100, 3200], [1000, 4700]], L: [[2, 53], [3, 852], [0, 1222]] }],
    code: ['邏輯位址 =（段號 s, 偏移 d）', '查段表：limit 和 base', 'd < limit？ 不是 → trap', '實體位址 ← base + d'],
    run({ T, L }) {
      const st = [];
      for (const [s, d] of L) {
        S(st, 2, `(${s}, ${d})：查第 ${s} 段，limit = ${T[s][0]}，base = ${T[s][1]}。`, { cur: s, mark: `(${s}, ${d})` });
        const ok = d < T[s][0];
        S(st, 3, ok ? `${d} < ${T[s][0]}，合法。` : `${d} ≥ ${T[s][0]}，超出這一段，觸發中斷（trap）。`, { cur: s, bad: !ok, out: ok ? undefined : 'trap' });
        if (ok) S(st, 4, `實體位址 = ${T[s][1] + d}。`, { cur: s, f: `${T[s][1]} + ${d} = <b>${T[s][1] + d}</b>`, out: T[s][1] + d });
      }
      return st;
    },
    view: (s, c) => formula(s.f) + grid(['段號', 'limit', 'base'], c.T.map((r, i) => [i, ...r]), i => (i === s.cur ? (s.bad ? 'no' : 'cur') : '')),
  };
  const r4 = x => +x.toFixed(4);
  DEMOS['os-tlb'] = {
    title: '有 TLB 的有效存取時間',
    presets: [{ label: '命中率 80%', m: 10, t: 0, h: 80 }, { label: '命中率 99%', m: 10, t: 0, h: 99 }, { label: 'TLB 20 ns、記憶體 100 ns', m: 100, t: 20, h: 80 }],
    custom: { fields: [['m', '記憶體存取時間（ns）', '100'], ['t', 'TLB 查詢時間（ns，忽略填 0）', '20'], ['h', '命中率（%）', '90']], parse: v => { const h = Number(v.h), t = Number(v.t); if (!(h >= 0 && h <= 100)) throw new Error('命中率要在 0 到 100 之間'); if (!(t >= 0)) throw new Error('TLB 時間不能是負的'); return { m: pos(v.m, '記憶體時間'), t, h }; } },
    code: ['命中：TLB + 1 次記憶體', '沒命中：TLB + 2 次記憶體（先查頁表，再拿資料）', 'EAT = 命中率 × 命中時間 + 沒命中率 × 沒命中時間'],
    run({ m, t, h }) {
      const st = [], a = t + m, b = t + 2 * m, e = r4(h / 100 * a + (100 - h) / 100 * b);
      S(st, 1, `命中時框號直接在 TLB 裡，只要存取記憶體一次，共 ${a} ns。`, { f: `${t} + ${m} = <b>${a}</b> ns` });
      S(st, 2, `沒命中要先到記憶體查頁表，再存取資料，共 ${b} ns。`, { f: `${t} + ${m} + ${m} = <b>${b}</b> ns` });
      S(st, 3, `有效存取時間 ${e} ns，比單純存取記憶體慢 ${r4((e / m - 1) * 100)}%。`, { f: `${h}% × ${a} + ${r4(100 - h)}% × ${b} = <b>${e}</b> ns`, out: e });
      return st;
    },
    view: s => formula(s.f),
  };

  /* ================= 第 10 章：虛擬記憶體 ================= */
  const RA = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1], RB = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  const PAGE = (alg, title, code, presets) => ({
    title, code, wide: true,
    presets: presets.map(([label, refs, n]) => ({ label, refs, n })),
    custom: { fields: [['refs', '參考字串', '7,0,1,2,0,3,0,4,2,3'], ['n', '框架數', '3']], parse: v => { const n = Math.round(pos(v.n, '框架數')), refs = nums(v.refs); if (n > 8 || refs.length > 60) throw new Error('框架最多 8 個，參考字串最多 60 個'); return { refs, n }; } },
    run({ refs, n }) {
      const st = [], F = Array(n).fill(null), at = Array(n).fill(-1), used = Array(n).fill(-1), bit = Array(n).fill(0), cols = [];
      let faults = 0, hand = 0;
      S(st, 1, `參考字串共 ${refs.length} 個，${n} 個框架，一開始全部是空的。`, { cols, faults });
      refs.forEach((p, i) => {
        let k = F.indexOf(p), text;
        const hit = k >= 0;
        if (hit) {
          used[k] = i; bit[k] = 1;
          text = `${p} 已經在記憶體裡，命中，表格不用動${alg === 'lru' ? `，但是 ${p} 變成最近用過的` : alg === 'clock' ? '，參考位元設成 1' : ''}。`;
        } else {
          faults++;
          const e = F.indexOf(null);
          if (e >= 0) { k = e; text = `${p} 不在記憶體，缺頁！還有空框架，直接放進去。`; if (alg === 'clock') hand = (e + 1) % n; } else {
            if (alg === 'fifo') { k = at.indexOf(Math.min(...at)); text = `${p} 缺頁！最早進來的是 ${F[k]}，換掉它。`; }
            if (alg === 'lru') { k = used.indexOf(Math.min(...used)); text = `${p} 缺頁！往前看，最久沒用到的是 ${F[k]}，換掉它。`; }
            if (alg === 'opt') {
              const nx = F.map(q => { const j = refs.indexOf(q, i + 1); return j < 0 ? Infinity : j; }), far = Math.max(...nx), c = F.map((_, j) => j).filter(j => nx[j] === far);
              k = c.reduce((a, b) => (at[b] < at[a] ? b : a));
              text = `${p} 缺頁！往後看，${far === Infinity ? `${c.map(j => F[j]).join('、')} 之後不會再用到${c.length > 1 ? '，選最早進來的' : ''}` : `${F[k]} 最晚才會用到`}，換掉 ${F[k]}。`;
            }
            if (alg === 'clock') { const gave = []; while (bit[hand]) { bit[hand] = 0; gave.push(F[hand]); hand = (hand + 1) % n; } k = hand; text = `${p} 缺頁！${gave.length ? `${gave.join('、')} 的參考位元是 1，改成 0 並給第二次機會，` : ''}換掉參考位元是 0 的 ${F[k]}。`; hand = (k + 1) % n; }
          }
          F[k] = p; at[k] = used[k] = i; bit[k] = 1;
        }
        cols.push({ F: F.slice(), hit, k, bit: bit.slice() });
        S(st, hit ? 2 : 3, `${text}${hit ? '' : `（第 ${faults} 次缺頁）`}`, { cols, faults, i, hand, mark: hit ? '' : `缺 ${faults}` });
      });
      S(st, 1, `完成，一共 ${faults} 次缺頁，缺頁率 ${faults}/${refs.length} = ${(faults / refs.length * 100).toFixed(1)}%。`, { cols, faults, hand, mark: '結果', end: true });
      return st;
    },
    view(s, c) {
      const rows = Array.from({ length: c.n }, (_, r) => [`框 ${r + 1}`, ...c.refs.map((_, j) => { const x = s.cols[j]; return x && x.F[r] != null ? `${x.F[r]}${alg === 'clock' ? `<sup>${x.bit[r]}</sup>` : ''}` : ''; })]);
      rows.push(['缺頁', ...c.refs.map((_, j) => (s.cols[j] ? (s.cols[j].hit ? '' : '✗') : ''))]);
      return grid(['參考', ...c.refs], rows, (r, j) => { const x = s.cols[j]; if (!x) return ''; if (r === c.n) return x.hit ? '' : 'miss'; return x.hit ? (x.k === r && j === s.i ? 'ok' : 'dimc') : x.k === r ? 'cur' : ''; }) + `<div class="ls-now">缺頁次數 <span class="ls-chip">${s.faults}</span>${alg === 'clock' ? `　指針在框 ${(s.hand || 0) + 1}　右上角小字是參考位元` : ''}</div>`;
    },
  });
  DEMOS['os-fifo'] = PAGE('fifo', '先進先出：換掉最早進來的', ['依序看每一個頁面', '已經在框架裡 → 命中，不動', '不在 → 缺頁，換掉最早進來的'], [['投影片 3 框', RA, 3], ['投影片 4 框', RA, 4], ['異常示範 3 框', RB, 3], ['異常示範 4 框', RB, 4]]);
  DEMOS['os-opt'] = PAGE('opt', '最佳置換：換掉未來最久不會用的', ['依序看每一個頁面', '已經在框架裡 → 命中，不動', '不在 → 缺頁，往後看，換掉最晚才用到的'], [['投影片 3 框', RA, 3], ['試算表 3 框', RB, 3], ['試算表 4 框', RB, 4]]);
  DEMOS['os-lru'] = PAGE('lru', 'LRU：換掉過去最久沒用的', ['依序看每一個頁面', '已經在框架裡 → 命中，更新使用時間', '不在 → 缺頁，往前看，換掉最久沒用的'], [['投影片 3 框', RA, 3], ['1,2,3,4… 3 框', RB, 3], ['1,2,3,4… 4 框', RB, 4]]);
  DEMOS['os-clock'] = PAGE('clock', '二次機會：先進先出，加一個參考位元', ['依序看每一個頁面', '已經在框架裡 → 命中，參考位元設 1', '不在 → 缺頁，指針找參考位元 0 的換掉，遇到 1 就改成 0'], [['投影片 3 框', RA, 3], ['1,2,3,4… 3 框', RB, 3]]);

  DEMOS['os-eat'] = {
    title: '需求分頁的有效存取時間',
    presets: [{ label: '投影片：1000 次缺 1 次', m: 200, s: 8, n: 1000 }, { label: '40 萬次缺 1 次', m: 200, s: 8, n: 400000 }],
    custom: { fields: [['m', '記憶體存取時間（ns）', '200'], ['s', '缺頁處理時間（ms）', '8'], ['n', '平均幾次存取缺頁一次', '1000']], parse: v => { const n = pos(v.n, '次數'); if (n < 1) throw new Error('次數至少是 1'); return { m: pos(v.m, '記憶體時間'), s: pos(v.s, '缺頁時間'), n }; } },
    code: ['單位先統一：1 ms = 1,000,000 ns', 'EAT = (1 − p) × 記憶體時間 + p × 缺頁處理時間', '變慢幾倍 = EAT ÷ 記憶體時間'],
    run({ m, s, n }) {
      const st = [], S1 = s * 1e6, e = (1 - 1 / n) * m + S1 / n, L = x => x.toLocaleString('en-US', { maximumFractionDigits: 2 });
      S(st, 1, `缺頁處理 ${s} ms = ${L(S1)} ns，和記憶體時間用同一個單位。`, { f: `${s} × 1,000,000 = <b>${L(S1)}</b> ns` });
      S(st, 2, `p = 1/${L(n)}。整理後就是「記憶體時間 + p ×（缺頁時間 − 記憶體時間）」。`, { f: `(1 − 1/${L(n)}) × ${L(m)} + (1/${L(n)}) × ${L(S1)}<br>= ${L(m)} + ${L(S1 - m)} / ${L(n)} = <b>${L(e)}</b> ns${e >= 1000 ? `（約 ${L(e / 1000)} μs）` : ''}` });
      S(st, 3, `比沒有缺頁時慢約 ${L(e / m)} 倍。缺頁率要非常低，效能才不會變差。`, { f: `${L(e)} ÷ ${L(m)} = <b>${L(e / m)}</b>`, out: e });
      return st;
    },
    view: s => formula(s.f),
  };
  DEMOS['os-buddy'] = {
    title: '夥伴系統：一直對半切',
    presets: [{ label: '256 KB 要 21 KB', t: 256, r: 21 }, { label: '256 KB 要 70 KB', t: 256, r: 70 }],
    custom: { fields: [['t', '總大小（KB，2 的次方）', '1024'], ['r', '要求大小（KB）', '100']], parse: v => { const t = pos(v.t, '總大小'), r = pos(v.r, '要求'); if (!Number.isInteger(Math.log2(t))) throw new Error('總大小要是 2 的次方'); if (r > t) throw new Error('要求不能超過總大小'); return { t, r }; } },
    code: ['對半切成兩個一樣大的夥伴', '切一半還放得下 → 繼續切左邊', '再切就放不下 → 用這一塊', '剩下沒用到的是內部碎片'],
    run({ t, r }) {
      const st = [], B = [];
      let z = t;
      S(st, 1, `一整塊 ${t} KB，要 ${r} KB。`, { L: [t], cur: 0 });
      while (z / 2 >= r) { z /= 2; B.unshift(z); S(st, 2, `切成兩塊 ${z} KB。${r} ≤ ${z}，${z / 2 >= r ? '再切一半還放得下，繼續切。' : `再切成 ${z / 2} 就放不下了，停。`}`, { L: [z, ...B], cur: 0 }); }
      S(st, 3, `分配 ${z} KB 這一塊。`, { L: [z, ...B], cur: 0, use: true });
      S(st, 4, `要 ${r} 給 ${z}，浪費 ${z - r} KB，這是內部碎片。釋放時，相鄰的夥伴可以很快合併回大塊。`, { L: [z, ...B], cur: 0, use: true, out: z, f: `${z} − ${r} = <b>${z - r}</b> KB` });
      return st;
    },
    view: (s, c) => `<div class="ls-bag">${s.L.map((z, i) => `<span class="${i === s.cur ? (s.use ? 'use' : 'on') : 'free'}" style="width:${z / c.t * 100}%">${z}</span>`).join('')}</div>${formula(s.f)}`,
  };
  DEMOS['os-ws'] = {
    title: '工作集：最近 Δ 次用過哪些頁面',
    presets: [{ label: 'Δ = 10', d: 10, refs: [2, 6, 1, 5, 7, 7, 7, 7, 5, 1, 6, 2, 3, 4, 1, 2, 3, 4, 4, 4, 3, 4, 3, 4, 4, 4] }],
    custom: { fields: [['refs', '參考字串', '2,6,1,5,7,7,7,7,5,1,6,2,3,4'], ['d', '視窗 Δ', '5']], parse: v => { const refs = nums(v.refs), d = Math.round(pos(v.d, 'Δ')); if (refs.length > 60) throw new Error('參考字串最多 60 個'); return { refs, d }; } },
    wide: true,
    code: ['只看最近 Δ 次參考', '不重複的頁面就是工作集，個數是 WSS', '所有程序的 WSS 相加 D > 框架數 m → 抖動'],
    run({ refs, d }) { const st = []; for (let i = Math.min(d, refs.length) - 1; i < refs.length; i++) { const w = [...new Set(refs.slice(Math.max(0, i - d + 1), i + 1))].sort((a, b) => a - b); S(st, 2, `最近 ${Math.min(d, i + 1)} 次用過 {${w.join(', ')}}，工作集大小 WSS = ${w.length}。`, { i, w }); } return st; },
    view: (s, c) => cells(c.refs, k => (k > s.i - c.d && k <= s.i ? 'hit' : '')).replace('ls-row', 'ls-row ls-wrap') + `<div class="ls-now">工作集 ${s.w.map(p => `<span class="ls-chip">${p}</span>`).join(' ')}</div>`,
  };
  /* 第 10 章其他計算題 */
  const num = (x, d = 2) => x.toLocaleString('en-US', { maximumFractionDigits: d });
  const ints = (s, n) => { const a = nums(s); if (a.some(v => !Number.isInteger(v) || v <= 0)) throw new Error(`${n}要是大於 0 的整數`); return a; };
  DEMOS['os-maxp'] = {
    title: '反過來算：最多可以缺頁幾次',
    ms: 3500,
    presets: [{ label: '投影片：變慢不超過 10%', m: 200, s: 8, pct: 10 }, { label: '變慢不超過 50%', m: 100, s: 5, pct: 50 }],
    custom: { fields: [['m', '記憶體存取時間（ns）', '200'], ['s', '缺頁處理時間（ms）', '8'], ['pct', '最多變慢（%）', '10']], parse: v => { const c = { m: pos(v.m, '記憶體時間'), s: pos(v.s, '缺頁時間'), pct: pos(v.pct, '百分比') }; if (c.s * 1e6 <= c.m * (1 + c.pct / 100)) throw new Error('缺頁時間要比記憶體時間長很多'); return c; } },
    code: ['EAT 上限 ← 記憶體時間 × (1 + 變慢%)', '記憶體時間 + p × (缺頁時間 − 記憶體時間) < 上限', 'p < 多出來的時間 ÷ (缺頁時間 − 記憶體時間)', '1 ÷ p ＝ 至少要幾次存取才能缺頁一次'],
    run({ m, s, pct }) {
      const st = [], T = s * 1e6, lim = m * (1 + pct / 100), x = r4(lim - m), p = x / (T - m), n = Math.ceil((T - m) / x);
      S(st, 1, `原本 ${m} ns，最多慢 ${pct}%，所以 EAT 不能超過 ${num(lim)} ns。`, { f: `${m} × ${r4(1 + pct / 100)} = <b>${num(lim)}</b> ns`, mark: '上限' });
      S(st, 2, `把 EAT 公式整理成「記憶體時間 + p ×（缺頁時間 − 記憶體時間）」。缺頁 ${s} ms = ${num(T)} ns，單位要一樣。`, { f: `${m} + p × ${num(T - m)} &lt; ${num(lim)}`, mark: '列式' });
      S(st, 3, `兩邊減掉 ${m}，再除以 ${num(T - m)}，得到 p < ${p.toFixed(9).replace(/0+$/, '')}。`, { f: `p &lt; ${num(x)} ÷ ${num(T - m)} = <b>${p.toFixed(9).replace(/0+$/, '')}</b>`, mark: '算 p' });
      S(st, 4, `取倒數，大約每 ${num(n, 0)} 次存取最多只能缺頁一次。`, { f: `${num(T - m)} ÷ ${num(x)} ≈ <b>${num(n, 0)}</b> 次`, out: n, mark: '結果' });
      return st;
    },
    view: s => formula(s.f),
  };
  DEMOS['os-alloc'] = {
    title: '框架分配：平均分或依大小分',
    ms: 3000,
    presets: [{ label: '投影片：100 框平均分給 5 個', m: 100, z: [1, 1, 1, 1, 1], eq: true }, { label: '比例分配：62 框，10 頁和 127 頁', m: 62, z: [10, 127] }],
    custom: { fields: [['m', '可用框數', '62'], ['z', '每個程序的頁數', '10, 127'], ['eq', '方法（1 平均、2 比例）', '2']], parse: v => { if (!/^[12]$/.test(v.eq.trim())) throw new Error('方法請填 1 或 2'); const z = ints(v.z, '頁數'); if (z.length > 10) throw new Error('程序最多 10 個'); return { m: ints(v.m, '框數')[0], z, eq: v.eq.trim() === '1' }; } },
    code: ['平均分配：每個 = 框數 ÷ 程序數', '比例分配：S ← 所有程序的頁數相加', '      每個 aᵢ = sᵢ ÷ S × 框數', '      小數捨去，剩下的框留著備用'],
    run({ m, z, eq }) {
      const st = [], a = z.map(() => ''), T = z.reduce((x, y) => x + y, 0);
      if (eq) {
        const q = Math.floor(m / z.length);
        S(st, 1, `${m} 個框分給 ${z.length} 個程序，不管程序大小，每個都一樣。`, { a });
        S(st, 1, `每個程序 ${q} 個框${m % z.length ? `，剩 ${m % z.length} 個備用` : ''}。`, { a: a.map(() => q), f: `${m} ÷ ${z.length} = <b>${q}</b>${m % z.length ? ` 餘 ${m % z.length}` : ''}`, mark: '結果' });
        return st;
      }
      S(st, 2, `先把所有程序的頁數加起來，S = ${T}。`, { a, f: `S = ${z.join(' + ')} = <b>${T}</b>`, mark: '算 S' });
      z.forEach((s, i) => { a[i] = Math.floor(s * m / T); S(st, 3, `P${i} 有 ${s} 頁，占 ${s}/${T}，乘上 ${m} 個框是 ${r4(s * m / T)}，捨去小數得到 ${a[i]} 個框。`, { a, cur: i, f: `${s} ÷ ${T} × ${m} = ${r4(s * m / T)} → <b>${a[i]}</b>`, mark: `P${i}` }); });
      const u = a.reduce((x, y) => x + y, 0);
      S(st, 4, `一共分出 ${u} 個框，剩 ${m - u} 個備用。大的程序分得多，小的分得少。`, { a, f: `${m} − ${u} = <b>${m - u}</b>`, mark: '結果' });
      return st;
    },
    view: (s, c) => grid(['程序', ...(c.eq ? [] : ['頁數']), '分到的框'], c.z.map((z, i) => ['P' + i, ...(c.eq ? [] : [z]), s.a[i]]), i => (s.cur === i ? 'cur' : s.a[i] !== '' ? 'path' : '')) + formula(s.f),
  };
  DEMOS['os-thrash'] = {
    title: '會不會抖動：工作集相加和框數比',
    ms: 3000,
    presets: [{ label: '框夠用', W: [5, 8, 4], m: 20 }, { label: '框不夠', W: [5, 8, 4, 6], m: 20 }],
    custom: { fields: [['W', '每個程序的 WSS', '5, 8, 4, 6'], ['m', '總框數 m', '20']], parse: v => { const W = ints(v.W, 'WSS'); if (W.length > 10) throw new Error('程序最多 10 個'); return { W, m: ints(v.m, '框數')[0] }; } },
    code: ['D ← 所有程序的 WSS 相加', 'D ≤ m → 框夠用', 'D > m → 抖動', '      暫停一個程序，直到 D ≤ m'],
    run({ W, m }) {
      const st = [], off = []; let d = 0;
      W.forEach((w, i) => { d += w; S(st, 1, `加上 P${i} 的工作集 ${w}，目前 D = ${d}。`, { d, cur: i, off, f: `D = ${W.slice(0, i + 1).join(' + ')} = <b>${d}</b>` }); });
      if (d <= m) { S(st, 2, `D = ${d}，不超過 m = ${m}，不會抖動，還剩 ${m - d} 個框。`, { d, off, f: `${d} ≤ ${m}`, bad: false, mark: '結果' }); return st; }
      S(st, 3, `D = ${d} 大於 m = ${m}，少 ${d - m} 個框，會發生抖動。`, { d, off, f: `${d} &gt; ${m}`, bad: true, mark: '抖動' });
      for (let i = W.length - 1; i >= 0 && d > m; i--) { d -= W[i]; off.push(i); S(st, 4, `暫停 P${i}，把它的框讓出來，D = ${d}${d <= m ? `，已經不超過 ${m}，不再抖動` : '，還是太多，繼續暫停'}。這裡示範從最後一個開始停，實際上由作業系統挑選。`, { d, off, f: `D = <b>${d}</b>，m = ${m}`, bad: true, mark: `停 P${i}` }); }
      return st;
    },
    view: (s, c) => grid(['程序', ...c.W.map((_, i) => 'P' + i)], [['WSS', ...c.W]], (_, j) => (s.off.includes(j) ? 'void' : j === s.cur ? 'cur' : '')) + `<div class="ls-now">D <span class="ls-chip${s.d > c.m ? ' hot' : ''}">${s.d}</span>　m <span class="ls-chip">${c.m}</span>${s.off.length ? `　暫停：${s.off.map(i => 'P' + i).join('、')}` : ''}</div>` + formula(s.f),
  };
  DEMOS['os-reach'] = {
    title: 'TLB 涵蓋範圍',
    ms: 3000,
    presets: [{ label: '64 項、頁面 4 KB', n: 64, z: 4096 }, { label: '頁面改成 2 MB', n: 64, z: 2097152 }],
    custom: { fields: [['n', 'TLB 項目數', '64'], ['z', '頁面大小', '4 KB']], parse: v => ({ n: ints(v.n, '項目數')[0], z: bytes(v.z, '頁面大小') }) },
    code: ['TLB 每一項對應一頁', '涵蓋範圍 ← 項目數 × 頁面大小', '頁面變大 → 範圍變大，但內部碎片也變多'],
    run({ n, z }) {
      const st = [];
      S(st, 1, `TLB 有 ${n} 項，每一項記一頁，一頁 ${size(z)}。`, { f: `${n} 項，每項 ${size(z)}` });
      S(st, 2, `涵蓋範圍 = ${n} × ${size(z)} = ${size(n * z)}。程式只用這個範圍內的記憶體，就幾乎不會 TLB 沒命中。`, { f: `${n} × ${size(z)} = <b>${size(n * z)}</b>`, out: n * z, mark: '結果' });
      S(st, 3, '想讓範圍變大，可以增加項目，或把頁面變大。頁面變大的缺點是內部碎片變多。', { f: `<b>${size(n * z)}</b>`, out: n * z });
      return st;
    },
    view: s => formula(s.f),
  };
  DEMOS['os-array'] = {
    title: '陣列走訪順序和缺頁次數',
    presets: [{ label: '一列一列走', n: 4, row: true }, { label: '一欄一欄走', n: 4, row: false }],
    custom: { fields: [['n', '縮小示範的邊長（2～6）', '5'], ['r', '走法（1 一列一列、2 一欄一欄）', '2']], parse: v => { const n = Number(v.n); if (![2, 3, 4, 5, 6].includes(n)) throw new Error('邊長請填 2 到 6'); if (!/^[12]$/.test(v.r.trim())) throw new Error('走法請填 1 或 2'); return { n, row: v.r.trim() === '1' }; } },
    code: ['一列剛好放一頁，只有一個框', '要的那一列在框裡 → 命中', '不在 → 缺頁，換進那一列', '一列一列走：缺頁 ＝ 列數', '一欄一欄走：缺頁 ＝ 列數 × 欄數'],
    run({ n, row }) {
      const st = [], done = []; let fr = null, faults = 0;
      S(st, 1, `陣列 ${n} × ${n}，每一列是一頁，記憶體只有一個框。這次${row ? '一列走完再走下一列' : '一欄走完再走下一欄'}。`, { fr, faults, done });
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const [i, j] = row ? [a, b] : [b, a], hit = fr === i;
        if (!hit) { fr = i; faults++; }
        done.push([i, j, hit]);
        S(st, hit ? 2 : 3, `讀 data[${i}][${j}]：${hit ? `第 ${i} 頁已經在框裡，命中` : `第 ${i} 頁不在框裡，缺頁，換進來（第 ${faults} 次）`}。`, { fr, faults, done, cur: [i, j] });
      }
      S(st, row ? 4 : 5, `一共缺頁 ${faults} 次。換成投影片的 128 × 128，${row ? '缺頁 128 次' : '缺頁 128 × 128 = 16,384 次'}。`, { fr, faults, done, mark: '結果', f: row ? `${n} 列 → <b>${n}</b> 次 ； 128 列 → <b>128</b> 次` : `${n} × ${n} = <b>${n * n}</b> 次 ； 128 × 128 = <b>16,384</b> 次` });
      return st;
    },
    view: (s, c) => { const at = (i, j) => s.done.find(d => d[0] === i && d[1] === j); return grid(['', ...Array.from({ length: c.n }, (_, j) => `欄 ${j}`)], Array.from({ length: c.n }, (_, i) => [`頁 ${i}`, ...Array.from({ length: c.n }, (_, j) => { const d = at(i, j); return d ? (d[2] ? '✓' : '✗') : ''; })]), (i, j) => (s.cur && s.cur[0] === i && s.cur[1] === j ? 'cur' : s.fr === i ? 'path' : '')) + `<div class="ls-now">框裡是 <span class="ls-chip">${s.fr == null ? '空' : '頁 ' + s.fr}</span>　缺頁 <span class="ls-chip">${s.faults}</span>　（✗ 缺頁、✓ 命中）</div>` + formula(s.f); },
  };
}

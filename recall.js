'use strict';
/* ========== 速記：把一章的所有題目依觀念分到各小節，先遮答案、點了才看 ==========
 * 筆記裡寫「> 速記：標題 | 關鍵字, 關鍵字」。題目分給關鍵字最吻合的小節，「!」開頭加重，「*」收剩下的，所以每一題都會出現一次。
 * 中英文同一題、以及同一小節裡答案相同的題目，會併成一列。
 */
(() => {
  const RC = 'qb_recall_v1', RS = 'qb_recall_set_v1';
  let mem = lsGet(RC, {}), set = { show: false, todo: false, ...lsGet(RS, {}) };
  const isZh = s => /[\u4e00-\u9fff]{2}/.test(String(s).replace(/（[^）]*）|\([^)]*\)/g, ''));
  const clean = s => blanksToLine(String(s)).replace(/\s*[（(]\s*(please|請|用英文|用小寫|數字請)[^）)]*[）)]?\s*/gi, '').replace(/\s+/g, ' ').trim();
  const parts = q => (q.type === 'recall' ? (q.answer || []).flatMap(a => String(a).split('\n')).map(s => s.trim()).filter(Boolean) : q.type === 'fill' ? (q.answer || []).map(a => String(a).split('|')[0].trim().replace(/\n+/g, '、')) : (q.answer || []).map(k => (q.options || {})[k]).filter(Boolean));
  const low = s => String(s).normalize('NFKC').toLowerCase();

  // 傳回每個小節的列：[{ key, ans, stems:[題目], en:[英文問法], ids }]
  function assign(pool, blocks) {
    const byBase = new Map();
    for (const q of pool) {
      if (!hasAnswer(q)) continue;
      // 只存了代號、沒有選項的紀錄看不出內容，不列
      if (q.type === 'recall' && /^[A-H](\s*[,、]\s*[A-H])*$/.test(String(q.answer[0]).trim())) continue;
      const b = String(q.id).split('~')[0];
      if (!byBase.has(b)) byBase.set(b, []);
      byBase.get(b).push(q);
    }
    const out = blocks.map(() => new Map()), rest = blocks.findIndex(b => b.kws.includes('*'));
    for (const qs of byBase.values()) {
      const q = qs.find(x => isZh(x.text)) || qs[0], t = low(qs.map(x => x.text).join(' ')), a = low(qs.map(x => parts(x).join(' ')).join(' '));
      let best = rest, top = 0;
      blocks.forEach((b, i) => {
        const sc = b.kws.reduce((s, raw) => {
          const k = raw.replace(/^!/, ''), w = (raw === k ? 1 : 5) * (/[\u4e00-\u9fff]/.test(k) ? 2 : 1);
          return s + (k === '*' ? 0 : (t.includes(k) ? 3 * k.length : 0) + (a.includes(k) ? k.length : 0)) * w;
        }, 0);
        if (sc > top) { top = sc; best = i; }
      });
      if (best < 0) continue;
      const ans = parts(q), key = ans.map(x => low(x).replace(/[\s\-_'’();；、.]/g, '')).sort().join('|');
      const m = out[best];
      if (!m.has(key)) m.set(key, { ans, zh: [], en: [], ids: [] });
      const g = m.get(key);
      g.ids.push(...qs.map(x => x.id));
      const s = clean(q.text);
      (isZh(q.text) ? g.zh : g.en).push(s);
    }
    return out.map(m => [...m.values()].map(g => {
      const uniq = L => [...new Set(L)];
      return { ...g, key: [...g.ids].sort()[0], stems: uniq(g.zh.length ? g.zh : g.en), en: g.zh.length ? uniq(g.en) : [] };
    }).sort((x, y) => y.ids.length - x.ids.length));
  }

  const rowHTML = r => `<li class="rc-row ${mem[r.key] === 1 ? 'good' : mem[r.key] === 0 ? 'weak' : ''}" data-key="${esc(r.key)}">
      <div class="rc-q">${r.stems.map(s => `<p>${esc(s)}</p>`).join('')}${r.en.length ? `<details><summary>英文問法</summary>${r.en.map(s => `<p>${esc(s)}</p>`).join('')}</details>` : ''}</div>
      <button class="rc-a" data-rc="show" aria-label="顯示答案"><span>${r.ans.map(x => `<i>${esc(x)}</i>`).join('')}</span></button>
      <div class="rc-m"><button data-rc="good" title="記得">✓</button><button data-rc="weak" title="不熟">✗</button></div></li>`;

  window.mountRecall = (box, subject, chapter) => {
    const els = [...box.querySelectorAll('.recall')];
    if (!els.length) return;
    const blocks = els.map(el => { const [title, k = ''] = el.dataset.rc.split('|'); return { title: title.trim(), kws: k.split(/[,，]/).map(s => low(s.trim())).filter(Boolean) }; });
    const rows = assign(chapterQuestions(subject, chapter), blocks), all = rows.flat();
    els.forEach((el, i) => {
      const ids = rows[i].flatMap(r => r.ids);
      el.innerHTML = `<div class="rc-head"><b>📌 速記：${esc(blocks[i].title)}</b><span class="muted">${rows[i].length} 個答案，包含 ${ids.length} 題</span><button data-rc="practice" data-i="${i}">刷這 ${ids.length} 題</button></div><ol>${rows[i].map(rowHTML).join('')}</ol><p class="rc-none muted">這一節都記得了 🎉</p>`;
    });
    const bar = document.createElement('div');
    bar.className = 'rc-bar';
    box.querySelector('.note-body').before(bar);
    const paint = () => {
      const good = all.filter(r => mem[r.key] === 1).length, weak = all.filter(r => mem[r.key] === 0);
      box.classList.toggle('rc-open', set.show); box.classList.toggle('rc-todo', set.todo);
      els.forEach((el, i) => el.classList.toggle('empty', set.todo && rows[i].every(r => mem[r.key] === 1)));
      bar.innerHTML = `<div class="rc-pg"><i style="width:${all.length ? good / all.length * 100 : 0}%"></i></div><span>記得 <b>${good}</b> / ${all.length}</span>
        <button data-rc="all" class="${set.show ? 'on' : ''}">${set.show ? '遮住答案' : '顯示全部答案'}</button><button data-rc="todo" class="${set.todo ? 'on' : ''}">只看還沒記得的</button>${weak.length ? `<button data-rc="weakpr">刷不熟的 ${weak.length} 個</button>` : ''}`;
    };
    paint();
    box.onclick = e => {
      const b = e.target.closest('[data-rc]');
      if (!b || b.classList.contains('recall')) return;
      const a = b.dataset.rc, li = b.closest('.rc-row');
      if (a === 'show') li.classList.toggle('open');
      if (a === 'good' || a === 'weak') {
        const v = a === 'good' ? 1 : 0, k = li.dataset.key;
        if (mem[k] === v) delete mem[k]; else mem[k] = v;
        lsSet(RC, mem);
        li.classList.toggle('good', mem[k] === 1); li.classList.toggle('weak', mem[k] === 0);
        paint();
      }
      if (a === 'all') { set.show = !set.show; lsSet(RS, set); box.querySelectorAll('.rc-row.open').forEach(x => x.classList.remove('open')); paint(); }
      if (a === 'todo') { set.todo = !set.todo; lsSet(RS, set); paint(); }
      if (a === 'practice') startPracticeWith(rows[+b.dataset.i].flatMap(r => r.ids));
      if (a === 'weakpr') startPracticeWith(all.filter(r => mem[r.key] === 0).flatMap(r => r.ids));
    };
  };
  window.recallAssign = assign; // 檢查分類用
})();

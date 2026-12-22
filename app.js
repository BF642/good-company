'use strict';
const J = Journal,
  $ = (s) => document.querySelector(s),
  page = $('#page'),
  modal = $('#modal');
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (a) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[a],
  );
const num = J.number,
  prefix = 'good-company:v1:';
let book = 'demo',
  tab,
  filter = '全部',
  depth = '',
  query = '',
  searchOpen = false,
  timer,
  unavailable = false;
const data = {},
  snapshots = {},
  blocked = new Set();
const list = () => data[book].map(J.view);
const live = () => list().filter((f) => !f.archived);
const byId = (id) => data[book].find((x) => x.id === id);
const noteDate = (t) =>
  new Date(t).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
const btn = (act, label, cls = '', id = '') =>
  `<button type="button" data-go="${act}" data-id="${id}" class="${cls}">${label}</button>`;
const iconBtn = (act, icon, label, id = '') =>
  `<button type="button" class="icon" data-go="${act}" data-id="${id}" title="${label}" aria-label="${label}">${svg(icon, 21)}</button>`;
const valueTag = `<span class="gold">${svg('star', 13)}价值投资</span>`;
function notice(msg) {
  const toast = $('#toast');
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (toast.hidden = true), 3400);
}
function warning(msg) {
  $('#warning').hidden = false;
  $('#warning').textContent = msg;
}
function load() {
  for (const which of ['demo', 'mine']) {
    data[which] = which === 'demo' ? sampleBook(J) : [];
    try {
      snapshots[which] = localStorage.getItem(prefix + which);
    } catch {
      unavailable = true;
      continue;
    }
    if (snapshots[which] !== null) {
      try {
        data[which] = J.read(snapshots[which], which);
      } catch {
        blocked.add(which);
        warning('本机有无法读取的记录，已保护原数据。请从更多选项下载原始备份。');
      }
    }
  }
  try {
    if (localStorage.getItem(prefix + 'book') === 'mine') book = 'mine';
  } catch {
    unavailable = true;
  }
  if (unavailable) warning('当前浏览器禁用了本机存储，关闭页面会丢失更改。请及时导出备份。');
}
function switchBook(which) {
  book = which;
  try {
    localStorage.setItem(prefix + 'book', book);
  } catch {
    /* session only */
  }
  clearFilters();
}
function save(next, which = book) {
  if (blocked.has(which)) throw Error('记录读取异常，已阻止覆盖本机原始数据');
  const raw = J.backup(next, which);
  if (!unavailable) {
    if (localStorage.getItem(prefix + which) !== snapshots[which])
      throw Error('另一个窗口更新了记录，请刷新页面再试');
    try {
      localStorage.setItem(prefix + which, raw);
    } catch {
      throw Error('本机空间不足或禁止保存，本次未写入。请先备份并检查浏览器设置。');
    }
  }
  snapshots[which] = raw;
  data[which] = next;
}
window.addEventListener('storage', (e) => {
  if (!e.key || ['mine', 'demo'].some((k) => e.key === prefix + k))
    warning('其他页面修改了朋友簿，请刷新后查看。');
});
function clearFilters() {
  filter = '全部';
  depth = '';
  query = '';
  searchOpen = false;
}
function go(to, reset = true) {
  if (reset) clearFilters();
  if (location.hash !== '#' + to) location.hash = to;
  else {
    render();
    window.scrollTo(0, 0);
  }
}
window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
function hero(count, waiting) {
  return `<section class="hero">
    <img src="assets/friends.svg" alt="" class="scene">
    <div class="copy"><div class="kicker">GOOD COMPANY <span></span> ${book === 'demo' ? '虚构示例' : '本机记录'}</div>
    <h1>投资朋友簿</h1>
    <div class="summary">共 <b>${count}</b> 位朋友 <i></i> ${btn('waiting', `<b>${waiting}</b> 位待复盘 ${svg('arrow', 17)}`, 'text')}</div></div>
  </section>`;
}
function options(words, picked) {
  return words.map((w) => `<option ${picked === w ? 'selected' : ''}>${w}</option>`).join('');
}
function toolbar(all) {
  const filters = ['全部', '好朋友', '坏朋友', '待判断', '价值投资'];
  if (!filters.includes(filter)) filters.push(filter);
  return `<div class="toolbar">
    <div class="filters">${filters.map((w) => `<button data-go="filter" data-id="${w}" aria-pressed="${filter === w}">${w === '价值投资' ? svg('star', 14) : ''}${w}<span>${all.filter((f) => J.matches(f, w, depth, query)).length}</span></button>`).join('')}</div>
    <div class="operations">
    <label class="select">${depth || '了解程度'}${svg('down', 15)}<select id="depth" aria-label="按了解程度筛选"><option value="">全部程度</option>${options(J.levels, depth)}</select></label>
    ${iconBtn('search', 'search', '搜索朋友')}
    ${btn('add', svg('plus', 19) + '认识新朋友', 'primary')}
    </div></div>
    ${searchOpen ? `<div class="search">${svg('search')}<input id="search" aria-label="搜索名称或代码" maxlength="60" value="${esc(query)}" placeholder="搜索名称或代码">${iconBtn('search', 'close', '关闭搜索')}</div>` : ''}
    <div id="grid" class="grid"></div>`;
}
function header(f, full = false) {
  return `<div class="identity">${portrait(f.icon)}<div><div class="friendname">${esc(f.name)}</div><small>${esc(f.code || '未填代码')}</small></div>
  ${full ? '' : svg('right', 17)}</div>`;
}
function tags(f) {
  return `<div class="tags"><span class="tone${J.kinds.indexOf(f.kind)}">${f.kind}</span><span>${f.level}</span>${f.value ? valueTag : ''}</div>`;
}
function ruler(f) {
  const side = J.hit(f),
    ratio = J.distance(f) * 100;
  return `<div class="price">
    <strong>${num(f.last)}</strong><span class="delta ${f.last > f.base ? 'rise' : f.last < f.base ? 'fall' : ''}" title="相对参考价 ${num(f.base)}">${J.change(f)}</span>
    <small class="state ${side}">${side ? '已触' + J.names[side] + '线' : '约定内'}</small></div>
    <div class="track" aria-hidden="true"><i style="left:${ratio}%"></i></div>
    <div class="ends"><span>止损 <b>${num(f.low)}</b></span><span>止盈 <b>${num(f.high)}</b></span></div>`;
}
function card(f) {
  const waiting = f.pending.length && !f.archived;
  return `<article class="card">
    <button data-go="detail" data-id="${f.id}" class="maincard" aria-label="查看${esc(f.name)}的档案">
    ${header(f)}${tags(f)}<div class="reason">${esc(f.why || '还没写下认识它的理由')}</div>
    ${ruler(f)}</button>
    <div class="actions">${f.archived ? btn('restore', '重新关注', '', f.id) : btn('quote', svg('pen', 15) + '更新价格', '', f.id) + btn('review', waiting ? '<em></em>去复盘' + svg('arrow', 15) : svg('book', 15) + '写复盘', waiting ? 'alert' : '', f.id)}</div>
  </article>`;
}
function empty(title, content) {
  return `<div class="empty"><img src="assets/mark.svg" width="62" alt=""><h3>${title}</h3>${content}</div>`;
}
function cards() {
  const all = list(),
    matches = all.filter((f) => J.matches(f, filter, depth, query));
  document
    .querySelectorAll('[data-go="filter"]')
    .forEach(
      (b) =>
        (b.querySelector('span').textContent = all.filter((f) =>
          J.matches(f, b.dataset.id, depth, query),
        ).length),
    );
  $('#grid').innerHTML = matches.length
    ? matches.map(card).join('')
    : !live().length && filter === '全部' && !depth && !query
      ? empty('写下你想了解的第一家公司', btn('add', '认识新朋友', 'primary'))
      : empty('这里暂时没有朋友', btn('all', '查看全部', 'secondary'));
}
function mapPage(all) {
  return `<div class="title"><div><h1>关系图</h1><p>纵向看了解程度，横向看你对它的评价。</p></div>${btn('add', svg('plus') + '认识新朋友', 'primary')}</div>
    <section class="matrix"><div></div>${[1, 0, 2].map((i) => `<b class="tone${i}">${J.kinds[i]}</b>`).join('')}
    ${[...J.levels]
      .reverse()
      .map(
        (level) =>
          `<b>${level}</b>${[1, 0, 2]
            .map((i) => {
              const people = all.filter((f) => f.kind === J.kinds[i] && f.level === level);
              return `<div class="cell c${i}">${people.map((f) => btn('detail', portrait(f.icon) + esc(f.name) + (f.value ? svg('star', 14) : ''), 'person', f.id)).join('') || '<span>—</span>'}</div>`;
            })
            .join('')}`,
      )
      .join('')}</section>
    <div class="legend">${valueTag}<span>点朋友打开档案</span>${btn('archiveList', '查看旧友 ' + svg('right', 15), 'text')}</div>`;
}
function eventLine(e, prev) {
  const d = e.data;
  const changed = [];
  if (prev && e.action === 'edit') {
    const labels = {
      name: '名称',
      code: '代码',
      kind: '评价',
      level: '了解程度',
      value: '价值投资',
      base: '参考价',
      low: '止损',
      high: '止盈',
      why: '理由',
      risk: '失效条件',
      worth: '估值依据',
      icon: '头像',
    };
    const format = (k, v) =>
      k === 'icon'
        ? plates[v][0]
        : typeof v === 'boolean'
          ? v
            ? '是'
            : '否'
          : typeof v === 'number'
            ? num(v)
            : esc(v || '未填');
    for (const [k, label] of Object.entries(labels))
      if (prev[k] !== d[k]) changed.push(`${label}　${format(k, prev[k])} → ${format(k, d[k])}`);
  }
  return `<div class="entry"><small>${noteDate(e.time)} · ${J.actions[e.action]}</small>
   ${e.note ? `<p>${esc(e.note)}</p>` : ''}
   ${changed.map((c) => `<div class="change">${c}</div>`).join('')}
   <small>${d.level} · ${d.kind}${d.value ? ' · 价值投资' : ''}　${e.action === 'quote' && prev ? num(prev.last) + ' → ' : ''}${num(d.last)}<br>止损 ${num(d.low)}　止盈 ${num(d.high)} ${J.hit(d) ? ' · 触及' + J.names[J.hit(d)] + '线' : ''}</small>
   ${
     e.action === 'create'
       ? ['why', 'risk', 'worth']
           .filter((k) => d[k])
           .map((k) => `<small>${esc(d[k])}</small>`)
           .join('')
       : ''
   }</div>`;
}
function pendingText(f) {
  return f.pending
    .map(
      (e) =>
        `${noteDate(e.time)}　${num(e.data.last)} 触及${J.names[J.hit(e.data)]}线 ${num(e.data[J.hit(e.data)])}`,
    )
    .join('<br>');
}
function notesPage(all) {
  const waiting = all.filter((f) => f.pending.length);
  const notes = list()
    .flatMap((f) =>
      f.events.flatMap((e, i) =>
        ['review', 'edit', 'archive', 'restore'].includes(e.action)
          ? [{ f, e, prev: f.events[i - 1]?.data }]
          : [],
      ),
    )
    .sort((a, b) => b.e.time.localeCompare(a.e.time));
  return `<div class="title"><div><h1>复盘记录</h1><p>价格回到约定范围，未复盘的触线记录仍会保留。</p></div></div>
    <div class="notes"><section><h2>待复盘 <small>${waiting.length}</small></h2>
    ${waiting.map((f) => `<div class="paper">${btn('detail', header(f), 'wide', f.id)}<p class="trigger">${pendingText(f)}</p>${btn('review', '去复盘 ' + svg('arrow', 16), 'text', f.id)}</div>`).join('') || '<p>当前没有待复盘的朋友。</p>'}</section>
    <section><h2>往来手记</h2>${notes.map(({ f, e, prev }) => `<div class="paper">${btn('detail', esc(e.data.name) + svg('right', 17), 'text', f.id)}${eventLine(e, prev)}</div>`).join('') || '<p>从朋友档案里写下第一条复盘。</p>'}</section></div>`;
}
function render() {
  tab = location.hash.slice(1);
  if (!['map', 'notes'].includes(tab)) tab = 'book';
  const all = live(),
    waiting = all.filter((f) => f.pending.length).length;
  document
    .querySelectorAll('nav a')
    .forEach((a) => a.setAttribute('aria-current', a.hash === '#' + tab ? 'page' : 'false'));
  document
    .querySelectorAll('.switch button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.go === book));
  $('#dot').hidden = !waiting;
  page.innerHTML =
    tab === 'book'
      ? hero(all.length, waiting) + toolbar(list())
      : tab === 'map'
        ? mapPage(all)
        : notesPage(all);
  if (tab === 'book') cards();
}

modal.addEventListener('close', () => {
  if (!modal.open) modal.replaceChildren();
});
function popup(title, body, handler, submit = '保存') {
  modal.innerHTML = `<div class="modalhead"><h2 id="modalTitle">${title}</h2>${iconBtn('close', 'close', '关闭')}</div>
    <form id="editor"><div class="content">${body}<p role="alert" id="error" hidden></p></div>
    ${handler ? `<div class="bottom">${btn('close', '取消', 'secondary')}<button class="primary" type="submit">${submit}</button></div>` : ''}</form>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('#editor').onsubmit = async (e) => {
    e.preventDefault();
    if (!handler) return;
    const submitter = e.target.querySelector('[type="submit"]');
    submitter.disabled = true;
    try {
      await handler(Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      showError(err);
    } finally {
      submitter.disabled = false;
    }
  };
}
function showError(err) {
  if (!modal.open) return notice(err.message);
  const el = $('#error');
  el.hidden = false;
  el.textContent = err.message || '操作失败，数据未变更';
  el.scrollIntoView({ block: 'nearest' });
}
function detail(id) {
  const f = J.view(byId(id));
  const lastEntry = [...f.events].reverse().find((e) => e.action === 'quote' || e.action === 'create');
  const row = (k, v) => `<h4>${k}</h4><p>${esc(v || '尚未填写')}</p>`;
  popup(
    '朋友档案',
    `${header(f, true)}${tags(f)}
   <div class="pricepanel">${ruler(f)}<small>${noteDate(lastEntry.time)} 记价 · 涨跌相对参考价 ${num(f.base)}</small></div>
   ${f.pending.length ? `<p class="trigger">${pendingText(f)}</p>` : ''}
   <div class="buttons">${f.archived ? btn('restore', '重新关注', 'primary', id) : btn('quote', '更新价格', 'secondary', id) + btn('review', f.pending.length ? '去复盘' : '写复盘', 'primary', id)}</div>
   ${row('我为什么这样评价它', f.why)}${row('什么会改变我的判断', f.risk)}${f.worth ? row(f.value ? '长期估值依据' : '留存的估值笔记', f.worth) : ''}
   ${f.archived ? '' : `<div class="line">${btn('edit', svg('pen', 16) + '编辑档案', 'text', id)}${btn('archive', svg('archive', 15) + '移入旧友', 'subtle', id)}</div>`}
   <details><summary>完整记录 · ${f.events.length} 条</summary>${f.events
     .map((e, i) => eventLine(e, f.events[i - 1]?.data))
     .reverse()
     .join('')}</details>`,
  );
}
function field(key, label, value = '', hint = '', max = 32, req = false) {
  return `<label class="field">${label}<input name="${key}" value="${esc(value)}" placeholder="${esc(hint)}" maxlength="${max}" ${req ? 'required' : ''}></label>`;
}
function money(key, label, value = '', hint = '', required = true) {
  return `<label class="field">${label}<input name="${key}" value="${value === '' ? '' : num(value)}" inputmode="decimal" maxlength="13" placeholder="${hint || '0.00'}" ${required ? 'required' : ''}></label>`;
}
function memo(key, label, hint, value = '', req = false) {
  return `<label class="field">${label}<textarea name="${key}" rows="2" maxlength="${key === 'note' ? 1000 : 500}" placeholder="${hint}" ${req ? 'required' : ''}>${esc(value)}</textarea></label>`;
}
function complete(msg) {
  modal.close();
  render();
  notice(msg);
}
function update(id, action, changes, note) {
  const next = data[book].map((f) =>
    f.id === id ? J.append(f, action, { ...J.stateOf(f), ...changes }, note) : f,
  );
  save(next);
}
function edit(id) {
  const old = id ? J.stateOf(byId(id)) : null;
  const d = old || { icon: 0, level: '初识', kind: '待判断' };
  const choose = (key, label, choices) =>
    `<label class="field">${label}<select name="${key}">${options(choices, d[key])}</select></label>`;
  popup(
    old ? '编辑档案' : '认识新朋友',
    `
    ${book === 'demo' ? `<div class="hint">${old ? '正在修改虚构示例，不影响你的记录。' : '新朋友将存入「我的」，与示例分开。'}</div>` : ''}
    <div class="portraits">${plates.map(([label], i) => `<label><input type="radio" name="icon" value="${i}" aria-label="${label}" ${d.icon === i ? 'checked' : ''}>${portrait(i)}</label>`).join('')}</div>
    <div class="pair">${field('name', '标的名称', d.name, '朋友的名字', 32, true)}${field('code', '代码（选填）', d.code, '股票或基金代码', 20)}</div>
    <div class="pair">${choose('level', '了解程度', J.levels)}${choose('kind', '我的评价', J.kinds)}</div>
    <label class="check" id="valueRow"><input name="value" type="checkbox" ${d.value ? 'checked' : ''}>特别好的朋友 · 价值投资</label>
    <div class="pair">${old ? `<div class="field">当前记录价<div class="readonly">${num(d.last)}</div></div>` : money('last', '当前记录价')}${money('base', '参考价', d.base, '默认同记录价', false)}</div>
    <div class="pair">${money('low', '止损线', d.low)}${money('high', '止盈线', d.high)}</div>
    ${memo('why', '我为什么这样评价它', '哪件事让你信任它，或对它有保留？', d.why)}
    ${memo('risk', '什么会改变我的判断', '出现什么证据，你会重估这段关系？', d.risk)}
    ${memo('worth', '估值依据', '写下现金流、估值假设和可以接受的价格。', d.worth)}
    ${old ? memo('note', '这次为什么改？', '写下新证据，原来的约定会保留。', '', true) : ''}`,
    (values) => {
      const last = old ? d.last : J.price(values.last, '记录价');
      const next = J.normalize({
        ...values,
        archived: false,
        icon: Number(values.icon),
        last,
        base: values.base.trim() || last,
        value: values.value === 'on',
      });
      if (!old) {
        const friend = J.append(
          { id: crypto.randomUUID?.() || 'f' + Date.now(), events: [] },
          'create',
          next,
        );
        save([friend, ...data.mine], 'mine');
        switchBook('mine');
        modal.close();
        go('book');
        notice(J.hit(next) ? '已保存到「我的」，价格触线，待复盘' : '已保存到「我的」');
      } else {
        update(id, 'edit', next, values.note);
        complete('档案已更新，原来的约定已保留');
        detail(id);
      }
    },
    old ? '保存修改' : '存入我的朋友簿',
  );
  const form = $('#editor').elements;
  function showValue() {
    const good = form.kind.value === '好朋友';
    if (!good) form.value.checked = false;
    $('#valueRow').hidden = !good;
    form.worth.closest('label').hidden = !form.value.checked;
    for (const k of ['why', 'risk', 'worth']) form[k].required = form.value.checked;
  }
  form.kind.onchange = showValue;
  form.value.onchange = showValue;
  showValue();
}
function journal(id, action) {
  const f = J.view(byId(id));
  const isReview = action === 'review',
    isQuote = action === 'quote';
  const title = isReview ? '写复盘' : isQuote ? '更新价格' : J.actions[action];
  let content;
  if (isQuote)
    content =
      money('last', '新的记录价', '', num(f.last)) +
      `<div id="prediction" class="hint">手动记价，不自动交易。</div>` +
      memo('note', '备注（选填）', '这次价格变化，伴随什么新信息？');
  else if (isReview)
    content = `${f.pending.length ? `<p class="trigger">${pendingText(f)}</p>` : ''}
    ${f.why ? `<h4>原来的判断</h4><p>${esc(f.why)}</p>` : ''}
    ${f.risk ? `<h4>改变判断的条件</h4><p>${esc(f.risk)}</p>` : ''}
    ${f.value ? `<h4>估值依据</h4><p>${esc(f.worth)}</p>` : ''}
    ${memo('note', '我的复盘', '发生了什么？原判断还成立吗？下一次要核实什么？', '', true)}
    <small>只记录这次复盘，保留原来的分类和价格线。</small>`;
  else
    content =
      `<p>${action === 'archive' ? '旧友将退出当前列表和待复盘队列。全部记录会保留，可随时恢复。' : '将回到朋友簿，保留以往的判断和触线记录。'}</p>` +
      memo('note', '原因（选填）', '记下这次决定的理由');
  popup(
    title,
    header(f, true) + ruler(f) + content,
    (v) => {
      update(
        id,
        action,
        isQuote ? { last: J.price(v.last, '记录价') } : { archived: action === 'archive' },
        v.note,
      );
      const pending = J.crossings(byId(id)).length;
      complete(
        isReview
          ? '已写入复盘记录'
          : isQuote
            ? pending
              ? '已记价，仍有待复盘的记录'
              : '价格已更新'
            : action === 'archive'
              ? '已移入旧友'
              : '已重新关注',
      );
      if (isReview) detail(id);
    },
    isReview ? '保存复盘' : isQuote ? '保存价格' : title,
  );
  if (isQuote)
    $('#editor').elements.last.oninput = (e) => {
      try {
        const side = J.hit({ ...f, last: J.price(e.target.value) });
        $('#prediction').textContent = side
          ? '已触及' + J.names[side] + '线，保存后可复盘。'
          : '价格在两条线之间。';
      } catch {
        $('#prediction').textContent = '请输入正数，最多保留四位小数。';
      }
    };
}

function menu() {
  const item = (act, icon, label) => btn(act, svg(icon) + label + svg('right', 16), 'item');
  popup(
    '朋友簿选项',
    `<div class="hint">${book === 'demo' ? '正在查看虚构示例。新建朋友会自动存入「我的」。' : '正在查看你的本机记录。换设备、换浏览器或清理缓存前，请先导出备份。'}</div>
  ${item('guide', 'help', '关于持有关系')}
  ${item('archiveList', 'archive', '旧友 · ' + list().filter((f) => f.archived).length)}
  ${item('export', 'export', blocked.has(book) ? '下载原始数据' : '导出本簿备份')}
  ${item('import', 'import', '导入到「我的」')}
  ${book === 'demo' ? item('reset', 'reset', '重置虚构示例') : ''}
  <p class="hint">备份含明文记录，请自行妥善保管。页面不向服务器提交朋友档案。</p>`,
  );
}
function guide() {
  popup(
    '关于持有关系',
    `<h4>我有多了解它？</h4><p>初识、熟悉、知根知底，按自己能解释多少业务细节来选。持有时间不会自动改变分类。</p>
   <h4>它是怎样的朋友？</h4><p>待判断、好朋友、坏朋友，按你掌握的证据评价。一位知根知底的老朋友也可能反复失信。涨跌不会改变评价。</p>
   <h4>特别好的朋友</h4><p>选中好朋友后，可手动勾选价值投资，写下长期理由、失效条件与估值依据。两条线始终保留。</p>
   <h4>价格怎么读？</h4><p>每张卡用同一种计价单位。百分比是记录价相对参考价的变化，未计算费用、分红或持仓收益。止损线低于止盈线，达到或越过价格线会记作触线。手动更新时才判断，无实时行情、推送或下单功能。</p>
   <h4>记录存在哪里？</h4><p>数据只保存在当前浏览器，不跨设备同步。微信与系统浏览器的记录可能分开。请定期导出备份，尤其在清理浏览器数据之前。</p>`,
  );
}
function download() {
  const raw = blocked.has(book) ? snapshots[book] : J.backup(data[book], book);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  a.download = 'good-company-' + book + '-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
function restoreBackup() {
  popup(
    '导入到「我的」',
    `<p>只追加新朋友。相同记录会跳过，发生冲突时保留本机版本，并将另一份记录另存为副本。</p><label class="field">个人备份文件<input type="file" id="file" accept=".json,application/json" required></label>`,
    async () => {
      const file = $('#file').files[0];
      if (!file || file.size > 16 * 1024 * 1024) throw Error('请选择小于 16 MB 的备份文件');
      const incoming = J.read(await file.text(), 'mine');
      if (!modal.open || !$('#file') || $('#file').files[0] !== file) return;
      const next = [...data.mine];
      let count = 0,
        copies = 0;
      for (const f of incoming) {
        const duplicates = next.filter((x) => x.id === f.id || x.id.startsWith(f.id + '-copy'));
        if (duplicates.some((d) => JSON.stringify(d.events) === JSON.stringify(f.events))) continue;
        if (duplicates.length) {
          f.id = crypto.randomUUID?.() || 'import' + Date.now() + '-' + count;
          const original = duplicates[0].id;
          if (original.length < 65) f.id = original + '-copy' + f.id.slice(-10);
          copies++;
        }
        next.push(f);
        count++;
      }
      save(next, 'mine');
      switchBook('mine');
      modal.close();
      go('book');
      notice(`已导入 ${count} 位朋友，其中副本 ${copies} 份`);
    },
    '确认导入',
  );
}
function perform(action, id) {
  switch (action) {
    case 'demo':
    case 'mine':
      switchBook(action);
      go('book');
      break;
    case 'all':
      go('book');
      break;
    case 'waiting':
      go('notes');
      break;
    case 'filter':
      filter = id;
      render();
      break;
    case 'search':
      searchOpen = !searchOpen;
      query = '';
      render();
      $('#search')?.focus();
      break;
    case 'add':
      edit();
      break;
    case 'edit':
      edit(id);
      break;
    case 'detail':
      detail(id);
      break;
    case 'quote':
    case 'review':
    case 'archive':
    case 'restore':
      journal(id, action);
      break;
    case 'close':
      modal.close();
      break;
    case 'tools':
      menu();
      break;
    case 'guide':
      guide();
      break;
    case 'archiveList':
      modal.close();
      clearFilters();
      filter = '旧友';
      go('book', false);
      break;
    case 'export':
      download();
      break;
    case 'import':
      restoreBackup();
      break;
    case 'reset':
      popup(
        '重置虚构示例',
        '<p>将恢复最初的六个示例，放弃对示例的修改。「我的」记录不受影响。</p>',
        () => {
          save(sampleBook(J), 'demo');
          clearFilters();
          complete('示例已恢复');
        },
        '重置示例',
      );
      break;
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]');
  if (b)
    try {
      perform(b.dataset.go, b.dataset.id);
    } catch (err) {
      showError(err);
    }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') {
    query = e.target.value;
    cards();
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'depth') {
    depth = e.target.value;
    render();
  }
});
load();
render();

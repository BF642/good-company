/* A journal is an append-only list of snapshots per friend. No market feed. */
(function (root) {
  'use strict';
  const levels = ['初识', '熟悉', '知根知底'];
  const kinds = ['待判断', '好朋友', '坏朋友'];
  const actions = {
    create: '初次记录',
    edit: '修改约定',
    quote: '更新价格',
    review: '写下复盘',
    archive: '移入旧友',
    restore: '重新关注',
  };
  const names = { high: '止盈', low: '止损' };
  const invalid = (msg) => {
    throw new Error(msg);
  };
  function price(value, label = '价格') {
    const s = String(value).trim();
    if (!/^(?:\d{1,8}(?:\.\d{1,4})?|\.\d{1,4})$/.test(s) || Number(s) <= 0)
      invalid(label + '应为正数，整数最多 8 位，小数最多 4 位');
    return Number(s);
  }
  function field(value, length, required = false) {
    if (typeof value !== 'string' || value.length > length || (required && !value.trim()))
      invalid('请检查必填内容或文字长度');
    return value.trim();
  }
  function normalize(s) {
    const f = {
      name: field(s.name, 32, true),
      code: field(s.code, 20),
      level: s.level,
      kind: s.kind,
      value: s.value,
      base: price(s.base, '参考价'),
      last: price(s.last, '记录价'),
      low: price(s.low, '止损线'),
      high: price(s.high, '止盈线'),
      why: field(s.why, 500),
      risk: field(s.risk, 500),
      worth: field(s.worth, 500),
      icon: s.icon,
      archived: s.archived,
    };
    if (
      !levels.includes(f.level) ||
      !kinds.includes(f.kind) ||
      typeof f.value !== 'boolean' ||
      typeof f.archived !== 'boolean' ||
      !Number.isInteger(f.icon) ||
      f.icon < 0 ||
      f.icon > 5
    )
      invalid('分类或图标无效');
    if (f.low >= f.high) invalid('止损线要低于止盈线，请检查两条线');
    if (f.value && f.kind !== '好朋友') invalid('只有好朋友可以标为价值投资');
    if (f.value && (!f.worth || !f.why || !f.risk)) invalid('请写下长期看好的理由、失效条件和估值依据');
    return f;
  }
  function stateOf(friend) {
    return friend.events[friend.events.length - 1].data;
  }
  function hit(s) {
    return s.last >= s.high ? 'high' : s.last <= s.low ? 'low' : '';
  }
  function distance(s) {
    return Math.min(1, Math.max(0, (s.last - s.low) / (s.high - s.low)));
  }
  function number(n) {
    return n
      .toFixed(4)
      .replace(/(\.\d{2})0{1,2}$/, '$1')
      .replace(/(\.\d{3})0$/, '$1');
  }
  function change(s) {
    const ratio = ((s.last - s.base) / s.base) * 100;
    return (ratio > 0 ? '+' : '') + ratio.toFixed(2) + '%';
  }
  function append(friend, action, data, note = '', time = new Date().toISOString()) {
    if (!Object.hasOwn(actions, action) || !friend.events.length !== (action === 'create'))
      invalid('记录顺序有误');
    const prev = friend.events.length ? stateOf(friend) : null;
    const s = normalize(data);
    if (action === 'create' && s.archived) invalid('新朋友不能直接归档');
    if (prev) {
      if (prev.archived !== (action === 'restore') || s.archived !== (action === 'archive'))
        invalid('旧友状态有误');
      if (action !== 'edit') {
        for (const key of Object.keys(s)) {
          if (key === 'archived' || (action === 'quote' && key === 'last')) continue;
          if (s[key] !== prev[key]) invalid('操作与实际变化不符');
        }
      }
    }
    if (typeof time !== 'string' || !Number.isFinite(Date.parse(time))) invalid('记录时间无效');
    note = field(note, 1000);
    if ((action === 'review' || action === 'edit') && !note) invalid('请记录这次判断的依据');
    const event = { action, time: new Date(time).toISOString(), data: s, note };
    return { id: friend.id, events: [...friend.events, event] };
  }
  // Every crossed line stays in the review queue until an explicit review.
  // An acknowledged breach does not repeat while the price stays on that side.
  function crossings(friend) {
    let side = '',
      limit,
      pending = [];
    for (const e of friend.events) {
      const next = hit(e.data);
      if (e.action === 'review') pending = [];
      if (next && (side !== next || limit !== e.data[next]) && !e.data.archived) pending.push(e);
      side = next;
      limit = e.data[next];
    }
    return pending;
  }
  function view(friend) {
    const s = stateOf(friend);
    return { ...s, id: friend.id, pending: crossings(friend), events: friend.events };
  }
  function matches(s, kind = '全部', level = '', search = '') {
    return (
      (kind === '旧友' ? s.archived : !s.archived) &&
      (kind === '全部' ||
        kind === '旧友' ||
        kind === s.kind ||
        (kind === '价值投资' && s.value) ||
        (kind === '待复盘' && s.pending.length)) &&
      (!level || s.level === level) &&
      (s.name + ' ' + s.code).toLowerCase().includes(search.trim().toLowerCase())
    );
  }
  function backup(list, book) {
    return JSON.stringify({ app: 'good-company', version: 1, book, friends: list });
  }
  function read(raw, book) {
    let source;
    try {
      source = JSON.parse(raw);
    } catch {
      invalid('文件不是有效的 JSON');
    }
    if (
      !source ||
      source.app !== 'good-company' ||
      source.version !== 1 ||
      source.book !== book ||
      !Array.isArray(source.friends)
    )
      invalid(book === 'mine' ? '请选择「我的」中的持有关系备份，示例簿不能导入' : '文件格式不符');
    const ids = new Set();
    return source.friends.map((item) => {
      if (
        !item ||
        typeof item.id !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(item.id) ||
        ids.has(item.id) ||
        !Array.isArray(item.events) ||
        !item.events.length
      )
        invalid('朋友记录无效或重复');
      ids.add(item.id);
      const result = { id: item.id, events: [] };
      for (const e of item.events) {
        if (!e || !e.data) invalid('记录内容不完整');
        const recent = { id: item.id, events: result.events.slice(-1) };
        const next = append(recent, e.action, e.data, e.note, e.time);
        result.events.push(next.events.at(-1));
      }
      return result;
    });
  }
  const api = {
    levels,
    kinds,
    actions,
    names,
    price,
    normalize,
    stateOf,
    hit,
    distance,
    number,
    change,
    append,
    crossings,
    view,
    matches,
    backup,
    read,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Journal = api;
})(globalThis);

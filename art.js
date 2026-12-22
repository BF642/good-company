// Six small woodcut-style bookplates. The portraits can be changed independently of the classification.
const plates = [
  [
    '青山',
    '#e2ecdf',
    '<circle cx="40" cy="20" r="7" fill="#ec9957"/><path fill="#83a285" d="m4 43 16-26 17 25 9-11 17 18H5"/><path fill="#245b50" d="M0 51 31 20l11 14 5-4 15 20-18 15-32-4Z"/><path fill="#fff9df" d="m21 30 10-10 8 10-7-4-3 4-1-3Z"/><path d="m11 49 19-17m-15 20 15-15m-8 17 9-11" stroke="#90b195" stroke-width="1.8"/>',
  ],
  [
    '帆船',
    '#dcecf2',
    '<path fill="#f6fcfa" d="m30 10-17 27 17-2Z"/><path fill="#e28445" d="m34 16 15 20-14-2Z"/><path fill="#2d556c" d="m10 38 43 1-11 9H21Z"/><path d="M32 10v28" stroke="#2d556c" stroke-width="1.6"/><path d="M9 47q6 4 12 0 6 4 12 0 6 4 12 0 6 4 12 0m-43 6q6 4 12 0 6 4 12 0 6 4 12 0" fill="none" stroke="#78a9bb" stroke-width="2.3"/>',
  ],
  [
    '香橙',
    '#faead1',
    '<circle cx="32" cy="36" r="18" fill="#ec8939"/><path fill="#ffc250" d="M20 43q-10-22 13-24-14 4-13 24"/><path d="M31 21Q16 21 16 9q13 0 15 12" fill="#4a7444"/><path d="M30 22Q33 6 50 10q-5 13-20 12" fill="#2c6041"/><path d="m39 39 1 1m-6 3 1 1m6 0 1 1m-5 2 1 1" stroke="#af5123" stroke-width="2" stroke-linecap="round"/>',
  ],
  [
    '树木',
    '#e8ebda',
    '<path stroke="#785c43" stroke-width="3" d="M22 38v16m19-12v13"/><path fill="#839953" d="M5 46 15 32H9l9-11h-5l9-11 9 11h-5l9 11h-6l10 14Z"/><path fill="#285d48" d="m23 48 11-14h-5l8-11h-5l9-13 10 13h-5l8 11h-5l10 14Z"/><path stroke="#a7b798" d="M41 23v23m0-9-5-4m5 9 8-5" stroke-width="1.6"/>',
  ],
  [
    '面包',
    '#f6e4d6',
    '<path fill="#a85937" d="M12 33c3-17 31-24 41-4 8 15-8 20-21 20-12 0-23-4-20-16"/><path fill="#e5a057" d="M11 33c2-16 30-24 41-5 8 13-10 17-20 17S8 43 11 33"/><path d="M22 21q7 1 10 9m-1-13q7 1 11 10M15 28q5 1 8 8" stroke="#ffdc95" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  ],
  [
    '风车',
    '#e0ecec',
    '<path fill="#6a9fa8" d="m29 26 1-20q7 1 4 20l20 12q-6 6-22-8L12 42q-4-5 17-16"/><path fill="#334e52" d="m29 51 2-21h2l2 21"/><circle cx="32" cy="27" r="4" fill="#e89b4f"/><path fill="#81a889" d="M5 51q17-10 33-3l18 5-19 14H18Z"/><path fill="#417a65" d="M13 61q22-14 47-15l-5 19H12Z"/>',
  ],
];
function portrait(i) {
  const [name, bg, art] = plates[i];
  return (
    '<svg class="portrait" aria-hidden="true" viewBox="0 0 64 64" style="background:' +
    bg +
    '"><title>' +
    name +
    '</title>' +
    art +
    '</svg>'
  );
}
const shapes = {
  plus: 'M12 5v14M5 12h14',
  search: 'M21 21l-6-6M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  right: 'm9 6 6 6-6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  down: 'm6 9 6 6 6-6',
  close: 'm6 6 12 12M6 18 18 6',
  pen: 'm14 5 5 5M4 20l5-1L21 7l-4-4L5 15Z',
  book: 'M5 4h14v16H5zM9 4v16',
  star: 'm12 2 3 6.5 7 1-5 5 1 7-6-3.4-6 3.4 1-7-5-5 7-1Z',
  calendar: 'M3 5h18v16H3ZM7 3v5m10-5v5M3 11h18m-13 5h4',
  back: 'm15 5-7 7 7 7',
  chart: 'M4 20h16M4 19V4m3 10 4-4 4 2 5-7',
  help: 'M9 9a3 3 0 1 1 4 3l-1 2m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  export: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  import: 'M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5',
  archive: 'M3 4h18v4H3zM5 8v12h14V8m-9 4h4',
  reset: 'M4 11a8 8 0 1 1 1 6M4 4v7h6',
};
function svg(key, n = 18) {
  return (
    '<svg aria-hidden="true" width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="' +
    (key === 'star' ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    shapes[key] +
    '"/></svg>'
  );
}

// Invented companies, identifiers, prices and notes. No user portfolio is included.
function sampleBook(J) {
  const rows = [
    [
      '山岚茶业',
      '知根知底',
      '好朋友',
      true,
      20,
      23.6,
      17,
      26,
      '老店不靠打折也留得住回头客。',
      '如果连续两个季度老店客流和毛利率一起下降，就重新看这门生意。',
      '假设每年能稳定留下 1.2 元现金，以 5% 的回报要求作粗估，不计增长约为 24 元。还要核对维持茶园的投入。',
    ],
    [
      '远汐航运',
      '熟悉',
      '好朋友',
      false,
      32,
      38.8,
      28,
      38,
      '新签的长约能覆盖今年的固定成本。',
      '若大客户取消长约或两艘新船不能按期交付，重新核对成本。',
      '',
    ],
    [
      '橙屿果园',
      '初识',
      '待判断',
      false,
      14,
      13.46,
      12,
      18,
      '想弄清楚丰收时每箱水果能留下多少钱。',
      '如果渠道返利吃掉了增量利润，就要改写判断。',
      '',
    ],
    [
      '林间纸品',
      '知根知底',
      '坏朋友',
      false,
      10,
      11.4,
      8.5,
      13,
      '两次答应缩短账期，欠款却越积越多。',
      '若老欠款收回，且两个季度没有靠延长账期换订单，重看这页。',
      '',
    ],
    [
      '麦野烘焙',
      '熟悉',
      '坏朋友',
      false,
      18,
      15.8,
      16,
      22,
      '客单价靠优惠券维持，撤掉补贴就掉单。',
      '若停止补贴后老店仍有正现金流，再核算每家门店的回报。',
      '',
    ],
    [
      '青禾风电',
      '初识',
      '待判断',
      false,
      25,
      26.25,
      21,
      31,
      '先分清在手订单和真正收到的货款。',
      '如果验收延期超过两个季度，重看交付和收款。',
      '',
    ],
  ];
  return rows.map(([name, level, kind, value, base, last, low, high, why, risk, worth], icon) => {
    const code = 'DEMO 0' + (icon + 1);
    const first = {
      name,
      level,
      kind,
      value,
      base,
      last: base,
      low,
      high,
      why,
      risk,
      worth,
      icon,
      code,
      archived: false,
    };
    let f = J.append(
      { id: 'sample-' + icon, events: [] },
      'create',
      first,
      '',
      new Date(Date.UTC(2026, 0, 3 + icon, 7)).toISOString(),
    );
    if (icon === 0)
      f = J.append(
        f,
        'review',
        first,
        '走访三家老店，排队的人少了一些。等同店客流数据出来再判断。',
        '2026-02-02T07:00:00Z',
      );
    if (icon === 3)
      f = J.append(
        f,
        'review',
        first,
        '同样是卖出 100 箱纸，月底收到的货款从 90 箱降到了 70 箱。股价涨了，我对它的评价没变。',
        '2026-02-05T07:00:00Z',
      );
    return J.append(
      f,
      'quote',
      { ...first, last },
      '',
      new Date(Date.UTC(2026, 1, 10 + icon, 7)).toISOString(),
    );
  });
}
if (typeof module === 'object' && module.exports) module.exports = sampleBook;

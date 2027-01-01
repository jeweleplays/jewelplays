'use strict';
// All stored dates are calendar days on the athlete's device. UTC is used only
// for arithmetic so a change in the UTC offset cannot move a session.
const OnlineCore = (() => {
  const day = 86400000;
  const iso = date => date.toISOString().slice(0, 10);
  const today = (d = new Date()) => iso(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())));
  const validDay = s => typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) && iso(new Date(s)) === s;
  const plus = (s, n) => iso(new Date(Date.parse(s) + n * day));
  const days = (start, end) => (Date.parse(end) - Date.parse(start)) / day;

  function anniversary(anchor, index) {
    const [y, m, d] = anchor.split('-').map(Number);
    const lastDay = new Date(Date.UTC(y, m + index, 0)).getUTCDate();
    return iso(new Date(Date.UTC(y, m - 1 + index, Math.min(d, lastDay))));
  }
  function cycle(anchor, index) {
    const start = anniversary(anchor, index);
    const next = anniversary(anchor, index + 1);
    return {start, next, end:plus(next, -1), retest:plus(next, -3), length:days(start, next)};
  }
  function indexAt(anchor, date) {
    const month = s => Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7));
    const distance = month(date) - month(anchor);
    return distance - Number(date < anniversary(anchor, distance));
  }
  const drills = ['march','shuffle','catch','toss','serve','stretch'];
  const skills = [
    ['ready','الاستعداد والقبضة',3,[1,2,3]],
    ['control','التحكّم بالكرة على المضرب',10,[3,6,9]],
    ['fh','الأمامية نحو هدف',10,[3,6,9]],
    ['bh','الخلفية نحو هدف',10,[3,6,9]],
    ['rally','أطول تبادل متواصل',9999,[3,6,10]],
    ['volley','الطائرة نحو هدف',10,[3,6,9]],
    ['serve','الإرسال داخل المربّع المقابل',10,[2,6,8]]
  ];
  const questions = [
    ['لمست الكرة خطّ حدود الملعب الصحيح في أثناء التبادل. كيف تُحسب؟',['خارجة','داخل الملعب'],1,'الخط جزء من المساحة التي يحدّها.'],
    ['أخطأت المرسلة في محاولتَي الإرسال لنفس النقطة. من تكسبها؟',['المستقبِلة','المرسِلة'],0,'خطآن متتاليان في الإرسال يمنحان النقطة للمستقبِلة.'],
    ['من أيّ جهة تبدأ المرسلة في الشوط العادي؟',['اليسرى','اليمنى'],1,'تبدأ من الجهة اليمنى ثم تتناوب الجهتان.']
  ];
  function level(total) {
    if (!Number.isInteger(total) || total < 0 || total > 21) throw RangeError('score');
    return total < 6 ? 1 : total < 10 ? 1.5 : total < 14 ? 2 : total < 18 ? 2.5 : 3;
  }
  const bounded = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  function parseNumber(value, max) {
    if (typeof value !== 'string') return null;
    const ascii = value.trim().replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632)
      .replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776);
    return /^\d+$/.test(ascii) && bounded(Number(ascii), max) ? Number(ascii) : null;
  }
  function assess(answers) {
    if (!answers || !skills.every(([id,,max]) => bounded(answers[id], max)) ||
        !questions.every((_,i) => bounded(answers['rule'+i], 1))) return null;
    const points = skills.map(([id,,,cuts]) => cuts.filter(t => answers[id] >= t).length);
    const total = points.reduce((sum,n) => sum+n,0);
    const rules = questions.filter((q,i) => answers['rule'+i] === q[2]).length;
    return {points,total,level:level(total),rules};
  }

  const inside = (period,date) => date >= period.start && date < period.next;
  function canAssess(period, phase, date, now, tests) {
    if (!validDay(date) || !inside(period,date) || date > now) return false;
    if (phase === 'before') return !tests.after || date < tests.after.day;
    return phase === 'after' && date >= period.retest && !!tests.before && date > tests.before.day;
  }
  function summary(period, logs) {
    const entries = logs.filter(l => inside(period,l.day));
    const active = new Set(entries.map(l => l.day));
    const completed = new Set(entries.filter(l => drills.includes(l.key)).map(l => l.key));
    const weeks = Array.from({length:Math.ceil(period.length/7)}, (_, i) => {
      const start = plus(period.start, 7*i);
      const count = Math.min(7,period.length-7*i);
      const done = Array.from(active).filter(d => d >= start && d < plus(start,count)).length;
      return {start, count, done};
    });
    return {entries,active,completed,weeks,percent:Math.round(completed.size*100/drills.length),
      mood:entries.length ? entries.reduce((sum,l) => sum+l.feel,0)/entries.length : null};
  }
  const fresh = start => ({version:1,start,logs:[],tests:{}});
  function isLog(l) {
    return !!l && typeof l.id === 'string' && /^[a-z0-9-]{1,60}$/.test(l.id) &&
      validDay(l.day) && (l.key === 'other' || drills.includes(l.key)) &&
      bounded(l.feel,5) && l.feel > 0 && typeof l.done === 'string' && !!l.done.trim() &&
      l.done.length <= 180 && typeof l.note === 'string' && l.note.length <= 320;
  }
  function read(raw) {
    const value = JSON.parse(raw);
    if (!value || value.version !== 1 || !validDay(value.start) ||
      !Array.isArray(value.logs) || !value.logs.every(l => isLog(l) && l.day >= value.start) ||
      new Set(value.logs.map(l => l.id)).size !== value.logs.length ||
      !value.tests || typeof value.tests !== 'object' || Array.isArray(value.tests)) throw Error('data');
    for (const [date,pair] of Object.entries(value.tests)) {
      if (!validDay(date) || date < value.start || !pair || !pair.before) throw Error('period');
      const p = cycle(value.start, indexAt(value.start,date));
      if (p.start !== date || !Object.entries(pair).every(([phase,t]) => t && assess(t.answers) &&
        canAssess(p, phase, t.day, p.end, pair))) throw Error('test');
    }
    return value;
  }
  return {today, validDay, plus, days, anniversary, cycle, indexAt, drills, skills, questions,
    parseNumber, level, assess, canAssess, summary, fresh, isLog, read};
})();
if (typeof module !== 'undefined') module.exports = OnlineCore;

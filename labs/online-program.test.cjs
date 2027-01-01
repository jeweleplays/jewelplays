// Run with node --test labs/online-program.test.cjs. No server or dependencies.
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./online-core.js');

const start = '2027-01-31';
const month = C.cycle(start,0);
const answers = {ready:0,control:0,fh:0,bh:0,rally:0,volley:0,serve:0,rule0:1,rule1:0,rule2:1};
const log = {id:'one',day:start,key:'march',feel:4,done:'تمرين',note:''};

test('all totals map to the requested bands, including zero and 21', () => {
  const bands = [1,1,1,1,1,1, 1.5,1.5,1.5,1.5, 2,2,2,2, 2.5,2.5,2.5,2.5, 3,3,3,3];
  bands.forEach((expected,total) => assert.equal(C.level(total),expected));
  for (const invalid of [-1,22,2.5,NaN]) assert.throws(()=>C.level(invalid));
});
test('seven skills score separately, the rules do not change the level', () => {
  assert.deepEqual(C.assess(answers),{total:0,points:[0,0,0,0,0,0,0],rules:3,level:1});
  const best = {...answers,ready:3,control:10,fh:10,bh:10,rally:12,volley:10,serve:10,rule0:0,rule1:1,rule2:0};
  assert.deepEqual(C.assess(best),{total:21,points:[3,3,3,3,3,3,3],rules:0,level:3});
  const mid = {...answers,ready:2,control:9,fh:3,bh:5,rally:6,volley:8,serve:2};
  assert.deepEqual(C.assess(mid).points,[2,3,1,1,2,2,1]);
  for (const bad of [{ready:4},{fh:11},{rally:-1},{bh:2.1},{serve:null},{rule0:undefined},{rule1:2}]) {
    assert.equal(C.assess({...mid,...bad}),null);
  }
});
test('Arabic, Persian and Western numerals work, blanks and decimals never become attempts', () => {
  for (const s of [' ١٠ ','۱۰','10']) assert.equal(C.parseNumber(s,10),10);
  assert.equal(C.parseNumber('٠',10),0);
  for (const s of [null,' ','-1','1e1','٢٫٥','1.5','١١']) assert.equal(C.parseNumber(s,10),null);
});
test('calendar stays anchored across shorter months, leap years and year-end', () => {
  assert.deepEqual(month,{start,next:'2027-02-28',end:'2027-02-27',retest:'2027-02-25',length:28});
  assert.equal(C.cycle(start,1).next,'2027-03-31');
  assert.equal(C.cycle('2028-01-31',0).next,'2028-02-29');
  assert.equal(C.validDay('2027-02-29'),false);
  for (const anchor of [start,'2028-02-29','2027-12-03','2027-04-30']) {
    for (let i=0; i<25; i++) {
      const p=C.cycle(anchor,i);
      assert.equal(C.indexAt(anchor,p.start),i);
      assert.equal(C.indexAt(anchor,p.end),i);
      assert.equal(C.indexAt(anchor,p.next),i+1);
      assert.equal(C.summary(p,[]).weeks.reduce((n,w)=>n+w.count,0),p.length);
    }
  }
});
test('a retest needs an earlier baseline and a date in the last three days', () => {
  const tests={before:{day:start,answers}};
  const ok=(day,now=month.end,pair=tests)=>C.canAssess(month,'after',day,now,pair);
  assert.ok(ok(month.retest) && ok(month.end));
  assert.ok(!ok(month.next) && !ok(C.plus(month.retest,-1)) && !ok(month.end,month.retest));
  assert.ok(!ok(month.end,month.end,{}) && !ok(month.end,month.end,{before:{day:month.end}}));
  assert.ok(!C.canAssess(month,'before',month.end,month.end,{after:{day:month.end}}));
});
test('repeat sessions count once per day and distinct sample, with separate personal training', () => {
  const p = C.cycle('2027-03-01',0);
  const entries = [0,0,7,28,30,31].map((n,i)=>({...log,id:String(i),day:C.plus(p.start,n),
    key:i<2?'march':i===2?'shuffle':'other'}));
  const s=C.summary(p,entries);
  assert.equal(s.entries.length,5);
  assert.equal(s.mood,4);
  assert.equal(s.active.size,4);
  assert.equal(s.percent,33);
  assert.deepEqual(s.weeks.map(w=>w.done),[1,1,0,0,2]);
  assert.equal(C.summary(month,[]).mood,null);
  assert.equal(C.summary(month,C.drills.map(key=>({...log,key}))).percent,100);
});
test('saved months survive a reload, malformed or inconsistent records are rejected', () => {
  const pair={before:{day:start,answers},after:{day:month.end,answers}};
  const state={...C.fresh(start),logs:[log],tests:{[start]:pair}};
  const load=x=>C.read(JSON.stringify(x));
  assert.deepEqual(load(state),state);
  assert.throws(()=>C.read('{'));
  for (const bad of [{version:0},{logs:[log,log]},{tests:{[start]:{after:pair.after}}},
    {tests:{[month.end]:pair}},{logs:[{...log,feel:6}]},{logs:[{...log,done:'  '}]},
    {logs:[{...log,key:'unknown'}]},{logs:[{...log,day:C.plus(start,-1)}]}]) {
    assert.throws(()=>load({...state,...bad}));
  }
});

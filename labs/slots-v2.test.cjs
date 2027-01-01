const assert = require('node:assert/strict');
const test = require('node:test');
const cfg = require('./slots-v2.js');
const engine = require('./booking-time.js');
const now = Date.parse('2027-01-01T00:00:00+03:00');
const days = engine.calendar(cfg,now);
test('two Riyadh weeks, including the current local day',()=>{
  assert.equal(days.length,14);
  assert.equal(days[0].date,'2027-01-01');
  assert.equal(days[13].date,'2027-01-14');
  assert.equal(engine.calendar(cfg,now-1)[0].date,'2026-12-31');
});
test('Friday overrides the everyday slot and has no duplicate 9pm',()=>{
  for(const day of days.filter(d=>d.weekday===5)){
    assert.deepEqual(day.slots.map(t=>t.hour),[18,19,20,21]);
    assert.ok(day.slots.every(t=>t.status==='booked'&&!engine.valid(cfg,t.id,now)));
  }
});
test('Saturday afternoon and evening, seven available sessions a week',()=>{
  assert.deepEqual(days[1].slots.map(t=>t.hour),[16,21]);
  assert.equal(days.flatMap(d=>d.slots).filter(t=>t.status==='available').length,14);
});
test('three hour receipt window, no past or arbitrary slots',()=>{
  const t=days[1].slots[0];
  assert.ok(engine.valid(cfg,t.id,t.startMs-10800000));
  assert.ok(!engine.valid(cfg,t.id,t.startMs-10799999));
  assert.ok(!engine.valid(cfg,t.id,t.startMs));
  assert.ok(!engine.valid(cfg,'not-a-slot',now));
});
test('extra closures',()=>{
  const changed={...cfg,exceptions:{'2027-01-02':[16]}};
  assert.ok(!engine.valid(changed,days[1].slots[0].id,now));
});
test('WhatsApp destination and Arabic text round trip',()=>{
  const msg='حصة\nموعد + وقت';
  const u=new URL(engine.whatsapp(cfg,msg));
  assert.equal(u.hostname,'wa.me');
  assert.equal(u.pathname,'/966'+cfg.contact.slice(1));
  assert.equal(u.searchParams.get('text'),msg);
});

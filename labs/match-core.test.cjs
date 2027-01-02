const {test}=require('node:test'),a=require('node:assert/strict'),M=require('./match-core.js');
const names=n=>Array.from({length:n},(_,i)=>'T'+i);
function seed(n=8,count=2){
  let s=M.create({name:'Cup',date:'2027-01-02',courts:4,refs:names(5),sport:'badminton',format:'single',
    divisions:[{name:'A',count,lines:names(n)}],rules:Object.fromEntries(Object.keys(M.stages).map(k=>[k,{two:false,to:3}]))});
  s.entries.forEach((_,i)=>M.apply(s,['check',i,true]));return s;
}
function validate(s){
 const set=new Set();
 for(const m of s.matches){
   for(const k of ['c'+m.court,'r'+m.ref,'p'+m.a,'p'+m.b]){
     const key=m.wave+'/'+k;a.ok(!set.has(key),key);set.add(key);
   }
   a.ok(![1,2].every(i=>set.has(m.wave-i+'/r'+m.ref)));
 }
}
function play(s){
 if(M.restDue(s))M.apply(s,['rest']);
 const m=s.matches.find(t=>M.ready(s,t));
 for(let i=0;i<3;i++)M.apply(s,['point',m.id,m.court,0]);
 a.throws(()=>M.apply(s,['point',m.id,m.court,1]));
 M.apply(s,['confirm',m.id,m.court]);
}
test('Every pairing exactly once including odd draws',()=>{
 for(let i=2;i<=10;i++)a.equal(new Set(M.roundRobin(names(i)).map(x=>[x.a,x.b].sort().join('/'))).size,i*(i-1)/2)
});
test('Collision-free waves and 2+1 rotation through five draw sizes',()=>{
 for(const count of [1,2,4,8,16]){
  let s=seed(3*count,count);
  while(s.matches.some(t=>!t.done))play(s);
  validate(s);
  a.equal(s.matches.filter(m=>m.stage==='final').length,1);
  a.equal(s.matches.filter(m=>m.stage==='third').length,Number(count>1));
  a.deepEqual(M.restore(JSON.parse(JSON.stringify(M.pack(s)))),s);
 }
});
test('No spare referee means a real pause',()=>{
 const c=seed().config;c.refs=['A'];
 const s=M.create(c);s.entries.forEach((_,i)=>M.apply(s,['check',i,true]));
 play(s);play(s);a.ok(M.restDue(s));a.ok(!s.matches.some(m=>M.ready(s,m)));
});
test('Group winners cross to the other pool. Corrections invalidate dependent scores only with consent',()=>{
 let s=seed();
 while(!s.matches.some(m=>m.stage==='semi'))play(s);
 let semis=s.matches.filter(m=>m.stage==='semi');
 for(const [i,g] of s.groups.entries()){
   a.equal(semis[i].a,M.table(s,g)[0].id);
   a.equal(semis[i].b,M.table(s,s.groups[1-i])[1].id);
 }
 play(s);
 a.throws(()=>M.apply(s,['fix',1,0,3]));M.apply(s,['fix',1,0,3,true]);
 a.ok(s.matches.filter(m=>m.stage!=='group').every(t=>!t.done));
});
test('Legal finishing score, sudden death and two clear',()=>{
 const r={to:11,two:true};
 a.ok(!M.finished([11,10],r));a.ok(M.legal([10,12],r));a.ok(!M.legal([13,10],r));
 r.two=false;a.ok(M.legal([11,10],r));a.ok(!M.legal([12,10],r));
});
test('Server, undo, transfer, stale court and deferral',()=>{
 let s=seed(),m=s.matches[0];
 M.apply(s,['point',m.id,1,1]);a.equal(M.server(s,m),1);M.apply(s,['undo',m.id,1]);a.equal(M.server(s,m),0);
 M.apply(s,['move',m.id,2]);a.throws(()=>M.apply(s,['point',m.id,1,1]));M.apply(s,['later',m.id]);validate(s);
 s=seed();s.config.sport='tennis';m=s.matches[0];
 for(const n of [0,1,1,0]){a.equal(M.server(s,m),n);M.apply(s,['point',1,1,n])}
});
test('Reject invalid import or duplicate player in two pairs',()=>{
 a.throws(()=>M.restore({v:1,config:seed().config,events:[['point',1,1,0]]}));
 const c=seed().config;c.format='pair';c.divisions[0].lines=names(8).map(x=>x+' / B');
 a.throws(()=>M.create(c));
});

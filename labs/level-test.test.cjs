const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const page=fs.readFileSync(path.join(__dirname,"level-test.html"),"utf8");
const core=page.match(/<script id="core">([\s\S]*?)<\/script>/);
assert(core,"Core script missing");
const C=vm.runInNewContext(core[1]+"\nLevelCore");
const equal=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b);
const score=(overrides={})=>({...C.blank(),right:"3",left:"3",return:"6",forehand:"4",backhand:"4",live:"6",rally:"8",...overrides});
equal(C.parseScore("",5),{value:null,error:null});
equal(C.parseScore("٠",5),{value:0,error:null});
equal(C.parseScore("۵",5),{value:5,error:null});
equal(C.parseScore("١٠",10),{value:10,error:null});
equal(C.parseScore("  ٣  ",5),{value:3,error:null});
for(const v of ["-1","2.5","1e2","abc","١٢٫٥"])assert.equal(C.parseScore(v,10).error,"integer");
for(const v of ["6","9999"])assert.equal(C.parseScore(v,5).error,"range");
assert.equal(C.parseScore("999",999).value,999);
assert.equal(C.evaluate(C.blank()).rating,null);
const zero=Object.fromEntries(C.FIELDS.map(f=>[f.id,"0"]));
assert.equal(C.evaluate(zero).count,7);assert.equal(C.evaluate(zero).rating,"2.0");assert.equal(C.evaluate(zero).gap,0);
let r=C.evaluate(score());assert.equal(r.rating,"2.5");assert.equal(r.gap,2);assert.equal(r.serve,6);assert.equal(r.focus,"ready");assert.equal(r.closed,8);
assert.equal(C.evaluate(score({live:"5"})).rating,"2.0");assert.equal(C.evaluate(score({live:"5"})).focus,"live");
assert.equal(C.evaluate(score({right:"5",left:"1",live:"8"})).rating,"2.0");assert.equal(C.evaluate(score({right:"5",left:"1",live:"8"})).focus,"serve");
assert.equal(C.evaluate(score({right:"2",live:"5"})).focus,"both");
assert.equal(C.evaluate(score({return:""})).rating,null);assert.equal(C.evaluate(score({right:"6"})).rating,null);
assert.equal(C.evaluate(score({return:"0",rally:"0",forehand:"0",backhand:"0"})).rating,"2.5"); // ancillary metrics are recorded, not independent gates
assert.equal(C.evaluate(score({forehand:"1",backhand:"2",live:"8"})).gap,-5);
let partial=C.compare({right:"2",left:"",forehand:"4",backhand:"3",live:"5"},score());assert(partial.hasMonday);assert.equal(partial.mon.rating,null);assert.equal(partial.rows.find(x=>x.id==="right").delta,1);assert.equal(partial.rows.find(x=>x.id==="left").delta,null);assert.equal(partial.gapDelta,0);
const improved=C.compare(score({right:"2",live:"4",rally:"3"}),score());assert.equal(improved.mon.rating,"2.0");assert.equal(improved.wed.rating,"2.5");assert.equal(improved.rows.find(x=>x.id==="rally").delta,5);assert.equal(improved.gapDelta,-2);
assert.equal(C.compare(C.blank(),score()).hasMonday,false);
assert.equal(C.compare(score({left:"0"}),score({left:"0"})).rows.find(x=>x.id==="left").delta,0);
const s=C.fresh();assert.equal(s.players.length,1);assert.equal(C.removeLast(s),null);const p=C.add(s);p.wed.right="4";assert.equal(s.players[0].wed.right,"");assert.equal(p.mon.right,"");assert.equal(C.removeLast(s).id,2);assert.equal(C.add(s).id,3);while(s.players.length<C.MAX_PLAYERS)assert(C.add(s));assert.equal(C.add(s),null);
console.log("PASS: numeric validation, zero vs blank, inclusive threshold, both sides independently, incomplete data, signed gap, partial/full Monday comparisons, isolated anonymous players");
// Regression for Coach Tools: the large clock uses Western digits in Arabic and English.
const coach=fs.readFileSync(path.join(__dirname,"coach-tools.html"),"utf8");
const fmt=coach.match(/function fmt\(ms,forceWestern=false\)\{[^\n]+\}/);
assert(fmt,"Clock formatter missing");
for(const lang of ["ar","en"]){const x=vm.runInNewContext(fmt[0]+"\nfmt(30000,true)",{lang});assert.equal(x,"00:30")}
assert.equal(vm.runInNewContext(fmt[0]+"\nfmt(30000,false)",{lang:"ar"}),"٠٠:٣٠");
assert(coach.includes('setText("clock",fmt(t.remaining,true))'));
console.log("PASS: large timer Western digits in both languages");

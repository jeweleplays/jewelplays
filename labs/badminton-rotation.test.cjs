const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const R=require('./badminton-rotation-core.js');
const config={players:15,courts:1,minutes:4,rounds:15};
test('default 15-player one-court session gives everyone 4 rounds / 16 minutes',()=>{
 const s=R.generate(config);assert.equal(s.length,15);
 assert.deepEqual(R.appearances(s,15),Array(15).fill(4));
 assert.equal(s[0].rest.length,11);
 assert.equal(s.flatMap(r=>r.courts).length,15);
});
test('all supported group/court combinations and prefix fairness',()=>{
 let checked=0;
 for(let players=4;players<=40;players++)for(let courts=1;courts<=Math.min(4,Math.floor(players/4));courts++){
  for(const rounds of [1,2,7,15,60]){
   const s=R.generate({players,courts,minutes:4,rounds});assert.equal(s.length,rounds);
   for(let i=0;i<s.length;i++){
    const r=s[i],active=r.courts.flatMap(g=>[...g.a,...g.b]);assert.equal(r.courts.length,courts);
    r.courts.forEach(g=>{assert.equal(g.a.length,2);assert.equal(g.b.length,2);});
    assert.equal(new Set(active).size,courts*4);
    assert.equal(r.rest.length,players-courts*4);
    assert.deepEqual([...active,...r.rest].sort((a,b)=>a-b),Array.from({length:players},(_,j)=>j+1));
    const counts=R.appearances(s,players,i+1);assert.equal(counts.reduce((a,b)=>a+b,0),(i+1)*courts*4);
    assert.ok(Math.max(...counts)-Math.min(...counts)<=1);
    checked++;
   }
  }
 }
 assert.equal(checked,10540);
});
test('deterministic output and varied partners with four players in first three rounds',()=>{
 const c={players:4,courts:1,minutes:3,rounds:3},s=R.generate(c);
 assert.deepEqual(s,R.generate(c));
 const partners=s.map(r=>{const g=r.courts[0];return (g.a.includes(1)?g.a:g.b).find(x=>x!==1);});
 assert.equal(new Set(partners).size,3);
});
test('reject invalid capacity/noninteger/range and parse Arabic or Persian numerals',()=>{
 for(const [key,value] of Object.entries({players:3,courts:5,minutes:0,rounds:61})){
  const bad={...config,[key]:value};assert.equal(R.validate(bad),key);assert.throws(()=>R.generate(bad),RangeError);
 }
 assert.equal(R.validate({...config,courts:4}),'capacity');
 assert.equal(R.validate({...config,players:4.5}),'players');
 assert.equal(R.parseNumber(' ١٥ '),15);assert.equal(R.parseNumber('۴۰'),40);assert.equal(R.parseNumber('15'),15);
 for(const x of ['', '1e2','4.5','-1','2a'])assert.ok(Number.isNaN(R.parseNumber(x)));
});
test('timer pauses, resumes, catches up and never counts negative time',()=>{
 let c=R.freshClock(60);assert.equal(R.formatTime(c.remaining),'01:00');
 c=R.start(c,1000);c=R.tick(c,26000);assert.equal(c.remaining,35000);
 c=R.pause(c,26000);assert.equal(c.phase,'paused');assert.equal(R.tick(c,90000).remaining,35000);
 c=R.start(c,100000);assert.equal(R.tick(c,115001).remaining,19999);
 c=R.tick(c,200000);assert.equal(c.phase,'elapsed');assert.equal(c.remaining,0);
 assert.equal(R.formatTime(c.remaining),'00:00');assert.equal(R.start(c,200001),c);
 assert.equal(R.formatTime(150001),'02:31');assert.equal(R.formatTime(1),'00:01');
});
const html=fs.readFileSync(path.join(__dirname,'badminton-rotation.html'),'utf8');
function mock(){
 const elements={},translations=[],dialogs=[],clipboard=[],focus=[];let now=1000,interval;
 class E{constructor(id){this.id=id;this.value='';this.textContent='';this.innerHTML='';this.hidden=false;this.disabled=false;this.dataset={};this.style={};this.attrs={};this.handlers={};}
 setAttribute(k,v){this.attrs[k]=String(v);}removeAttribute(k){delete this.attrs[k];}addEventListener(k,fn){this.handlers[k]=fn;}focus(){focus.push(this.id);}select(){this.selected=true;}fire(k='click'){return this.handlers[k]({preventDefault(){}});}}
 for(const m of html.matchAll(/\bid="([^"]+)"/g)){assert.ok(!elements[m[1]],'duplicate id '+m[1]);elements[m[1]]=new E(m[1]);}
 for(const m of html.matchAll(/\bdata-t="([^"]+)"/g)){const e=new E();e.dataset.t=m[1];translations.push(e);}
 const document={documentElement:{},getElementById:id=>{assert.ok(elements[id],id);return elements[id];},querySelectorAll:q=>translations,addEventListener(){}};
 const date=class extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}};
 const navigator={clipboard:{async writeText(x){clipboard.push(x);}}};
 const context=vm.createContext({JewelRotation:R,document,Intl,navigator,Date:date,window:{},confirm:()=>dialogs.length?dialogs.shift():true,setInterval(fn){interval=fn;},console});
 const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(script,context);
 return {elements,dialogs,clipboard,focus,document,translations,navigator,time(x){now=x;interval();}};
}
test('DOM simulation: Arabic/English, validation, timer, completion, undo, new session, copy',async()=>{
 const {elements:e,dialogs,clipboard,focus,document,translations,navigator,time}=mock();
 assert.equal(document.documentElement.dir,'rtl');assert.equal(e.clock.textContent,'04:00');assert.equal(e.plannedTime.textContent,'١٦ د');
 assert.ok(translations.every(x=>x.textContent&&x.textContent!=='undefined'));
 assert.match(e.restPlayers.innerHTML,/١١/);
 e.language.fire();assert.equal(document.documentElement.dir,'ltr');assert.equal(e.roundLabel.textContent,'Round 1 of 15');assert.equal(e.plannedTime.textContent,'16 min');
 assert.ok(translations.every(x=>x.textContent&&x.textContent!=='undefined'));
 e.players.value='4';e.courts.value='2';e.configForm.fire('submit');assert.equal(e.error.hidden,false);assert.equal(e.courts.attrs['aria-invalid'],'true');assert.equal(e.roundLabel.textContent,'Round 1 of 15');
 e.players.value='٨';e.courts.value='٢';e.minutes.value='١';e.rounds.value='٢';e.configForm.fire('submit');assert.equal(e.error.hidden,true);assert.equal(e.roundLabel.textContent,'Round 1 of 2');assert.match(e.restPlayers.innerHTML,/Everyone/);
 e.start.fire();time(31000);assert.equal(e.clock.textContent,'00:30');e.start.fire();time(91000);assert.equal(e.clock.textContent,'00:30');e.start.fire();time(121000);assert.equal(e.phase.textContent,'Time up');assert.equal(e.start.disabled,true);assert.equal(e.roundLabel.textContent,'Round 1 of 2');
 e.complete.fire();assert.equal(e.roundLabel.textContent,'Round 2 of 2');assert.equal(e.completedRounds.textContent,'1 / 2');
 e.undo.fire();assert.equal(e.roundLabel.textContent,'Round 1 of 2');assert.equal(e.completedRounds.textContent,'0 / 2');
 dialogs.push(false);e.complete.fire();assert.equal(e.completedRounds.textContent,'0 / 2');
 e.complete.fire();e.complete.fire();assert.equal(e.finished.hidden,false);assert.equal(e.arena.hidden,true);assert.equal(e.completedRounds.textContent,'2 / 2');
 await e.copy.fire();assert.match(clipboard[0],/Confirmed rounds: 2/);assert.match(clipboard[0],/Player 8: 2 \/ 2/);
 navigator.clipboard.writeText=async()=>{throw Error('denied');};await e.copy.fire();assert.equal(e.copyFallback.hidden,false);assert.equal(e.copyFallback.selected,true);assert.match(e.copyFallback.value,/Player 8/);
 e.undoFinished.fire();assert.equal(e.finished.hidden,true);assert.equal(e.completedRounds.textContent,'1 / 2');
 e.start.fire();e.resetTimer.fire();assert.equal(e.clock.textContent,'01:00');assert.equal(e.phase.textContent,'Ready');
 dialogs.push(false);e.clear.fire();assert.equal(e.completedRounds.textContent,'1 / 2');
 e.clear.fire();assert.equal(e.completedRounds.textContent,'0 / 2');assert.equal(e.settings.open,true);assert.equal(focus.at(-1),'players');
 e.language.fire();assert.equal(document.documentElement.dir,'rtl');assert.equal(e.clock.textContent,'01:00');assert.equal(e.completedRounds.textContent,'٠ / ٢');
});
test('privacy and responsive CSS structural checks (not visual rendering)',()=>{
 assert.doesNotMatch(html,/localStorage|sessionStorage|indexedDB|fetch\(|sendBeacon|supabase/i);
 assert.match(html,/@media\(max-width:640px\)/);assert.match(html,/@media\(min-width:641px\) and \(max-height:500px\)/);
 assert.match(html,/name="viewport"/);assert.match(html,/<html lang="ar" dir="rtl">/);
 assert.match(html,/Pinyon\+Script/);assert.match(html,/#713649/);
 assert.match(html,/<script src="badminton-rotation-core.js"><\/script>/);
});

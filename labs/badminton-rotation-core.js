/* Jewel Plays — anonymous, timed badminton training rotations. No persistence. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.JewelRotation=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  function validate({players,courts,minutes,rounds}){
    const ranges={players:[4,40],courts:[1,4],minutes:[1,30],rounds:[1,60]};
    for(const [key,[min,max]] of Object.entries(ranges)){
      const n={players,courts,minutes,rounds}[key];
      if(!Number.isInteger(n)||n<min||n>max) return key;
    }
    return courts*4>players?'capacity':null;
  }
  function generate(config){
    const error=validate(config); if(error) throw new RangeError(error);
    const {players:n,courts,rounds}=config, slots=courts*4;
    const ids=Array.from({length:n},(_,i)=>i+1), partner=new Map(), opponent=new Map();
    const key=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`;
    const count=(m,a,b)=>m.get(key(a,b))||0;
    const add=(m,a,b)=>m.set(key(a,b),count(m,a,b)+1);
    let seed=(n*101+courts*37+rounds)|0;
    function shuffle(a){const b=a.slice();for(let i=b.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)|0;const j=(seed>>>0)%(i+1);[b[i],b[j]]=[b[j],b[i]];}return b;}
    const schedule=[];
    for(let r=0;r<rounds;r++){
      // Circular slot allocation guarantees total appearances differ by at most one.
      const active=Array.from({length:slots},(_,i)=>ids[(r*slots+i)%n]);
      const rest=ids.filter(id=>!active.includes(id));
      // Choose among deterministic candidate permutations to reduce repeated pairing.
      // No promise of optimal partner diversity or opponent diversity.
      let best=active,bestCost=Infinity;
      for(let k=0;k<128;k++){
        const order=k===0?active:shuffle(active);let cost=0;
        for(let i=0;i<slots;i+=4){const [a,b,c,d]=order.slice(i,i+4);
          cost+=5*(count(partner,a,b)+count(partner,c,d));
          for(const x of [a,b]) for(const y of [c,d]) cost+=count(opponent,x,y);
        }
        if(cost<bestCost){best=order;bestCost=cost;if(cost===0)break;}
      }
      const games=[];
      for(let i=0;i<slots;i+=4){const [a,b,c,d]=best.slice(i,i+4);
        games.push({a:[a,b],b:[c,d]});add(partner,a,b);add(partner,c,d);
        for(const x of [a,b]) for(const y of [c,d])add(opponent,x,y);
      }
      schedule.push({courts:games,rest});
    }
    return schedule;
  }
  function appearances(schedule,players,through=schedule.length){
    const counts=Array(players).fill(0);
    for(const round of schedule.slice(0,Math.max(0,through))) for(const game of round.courts) for(const id of [...game.a,...game.b]) counts[id-1]++;
    return counts;
  }
  function freshClock(seconds){return {phase:'idle',remaining:seconds*1000,end:0};}
  function tick(clock,now){
    if(clock.phase!=='running')return clock;
    const remaining=Math.max(0,Math.min(clock.remaining,clock.end-now));
    return {...clock,remaining,phase:remaining===0?'elapsed':'running'};
  }
  function start(clock,now){return ['idle','paused'].includes(clock.phase)&&clock.remaining>0?{...clock,phase:'running',end:now+clock.remaining}:clock;}
  function pause(clock,now){const current=tick(clock,now);return current.phase==='running'?{...current,phase:'paused',end:0}:current;}
  function formatTime(ms){const s=Math.max(0,Math.ceil(ms/1000));return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
  function normalizeDigits(value){return String(value).trim().replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));}
  function parseNumber(value){const s=normalizeDigits(value);return /^\d+$/.test(s)?Number(s):NaN;}
  return {validate,generate,appearances,freshClock,tick,start,pause,formatTime,parseNumber};
});

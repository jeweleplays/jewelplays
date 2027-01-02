// Pure local tournament model. No names, credentials or data are loaded from the platform.
'use strict';
const JewelMatch = (()=>{
  const stages={group:'المجموعات',early:'دور تمهيدي',quarter:'ربع النهائي',semi:'نصف النهائي',third:'المركز الثالث',final:'النهائي'};
  const defaults={group:11,early:15,quarter:15,semi:15,third:15,final:21};
  function check(ok,message='تعذّرت قراءة بيانات البطولة'){if(!ok)throw Error(message)}
  const nat=(x,n)=>Number.isInteger(x)&&x>=1&&x<=n;
  const valid=s=>typeof s==='string'&&s===s.trim()&&s.length>0&&s.length<=70;
  const sides=m=>[m.a,m.b];
  const winner=m=>m.score[0]>m.score[1]?m.a:m.b;
  const loser=m=>winner(m)===m.a?m.b:m.a;
  const nextWave=s=>Math.min(...s.matches.filter(m=>!m.done).map(m=>m.wave));
  const stageRule=(s,m)=>s.config.rules[m.stage];
  function finished([x,y],rule){
    return Math.max(x,y)>=rule.to && Math.abs(x-y)>=(rule.two?2:1);
  }
  function legal(score,rule){
    return Array.isArray(score)&&score.length===2&&score.every(n=>Number.isSafeInteger(n)&&n>=0)
      &&finished(score,rule)&&Math.max(...score)===Math.max(rule.to,Math.min(...score)+(rule.two?2:1));
  }
  // First point and then pairs of points in the custom tennis tie-break.
  function server(s,m){
    if(!m.points.length)return m.first;
    return s.config.sport==='tennis'?(m.first+Math.ceil(m.points.length/2))%2:m.points[m.points.length-1];
  }
  function roundRobin(ids){
    let ring=ids.slice();if(ring.length%2)ring.push(null);
    const out=[];
    for(let i=0;i<ring.length-1;i++){
      for(let j=0;j<ring.length/2;j++){
        const a=ring[j],b=ring[ring.length-1-j];
        if(a!==null&&b!==null)out.push({a,b,turn:i});
      }
      ring.splice(1,0,ring.pop());
    }
    return out;
  }
  function table(s,g){
    const rows=g.entries.map(id=>({id,w:0,p:0,d:0,f:0}));
    for(const m of s.matches)if(m.group===g.id&&m.done){
      sides(m).forEach((id,i)=>{
        const r=rows.find(r=>r.id===id);
        r.p++;r.w+=Number(winner(m)===id);r.d+=m.score[i]-m.score[1-i];r.f+=m.score[i];
      });
    }
    return rows.sort((a,b)=>b.w-a.w||b.d-a.d||b.f-a.f||a.id-b.id);
  }
  // Match waves are barriers. A vacant wave is a real break requiring acknowledgement.
  function assign(s,pool){
    const refs=s.config.refs;
    const work=refs.map(()=>0),last=refs.map(()=>-2),runs=refs.map(()=>0);
    let wave=0;
    for(const m of s.matches.slice().sort((a,b)=>a.wave-b.wave)){
      const i=m.ref;work[i]++;runs[i]=last[i]===m.wave-1?runs[i]+1:1;
      last[i]=m.wave;wave=Math.max(wave,m.wave);
    }
    while(pool.length){
      wave++;
      let used=new Set(),court=0;
      const available=work.map((_,i)=>i).filter(i=>last[i]!==wave-1||runs[i]<2)
        .sort((i,j)=>work[i]-work[j]||last[i]-last[j]||i-j);
      for(let k=0;k<pool.length && court<s.config.courts && available.length;){
        const m=pool[k];
        if(used.has(m.a)||used.has(m.b)){k++;continue}
        pool.splice(k,1);
        let i=available.shift();
        last[i]===wave-1?runs[i]++:runs[i]=1;
        last[i]=wave;work[i]++;
        used.add(m.a);used.add(m.b);
        s.matches.push({...m,id:++s.seq,ref:i,court:++court,wave,points:[],first:0,score:[0,0],done:false});
      }
    }
  }
  function create(config){
    const c=config;
    check(valid(c.name)&&/^\d{4}-\d{2}-\d{2}$/.test(c.date)&&new Date(c.date).toISOString().slice(0,10)===c.date,'اسم البطولة وتاريخها مطلوبان');
    check(['tennis','badminton'].includes(c.sport)&&['single','pair'].includes(c.format));
    check(nat(c.courts,16)&&Array.isArray(c.refs)&&nat(c.refs.length,40)&&c.refs.every(valid)&&new Set(c.refs).size===c.refs.length,'نحتاج أسماء مختلفة للحكمات ومن ملعب واحد إلى ١٦ ملعبًا');
    check(Array.isArray(c.divisions)&&nat(c.divisions.length,12)&&new Set(c.divisions.map(x=>x.name)).size===c.divisions.length,'نرجو تحديد اسم مختلف لكل فئة');
    for(const k in stages)check(nat(c.rules[k].to,99)&&typeof c.rules[k].two==='boolean','هدف كل مرحلة من نقطة واحدة إلى ٩٩ نقطة');
    const s={config:c,entries:[],groups:[],matches:[],seq:0,rest:0,events:[]};
    let draw=[],names=new Set();
    for(const [d,v] of c.divisions.entries()){
      check(valid(v.name)&&[1,2,4,8,16].includes(v.count)&&Array.isArray(v.lines)&&v.lines.length>=2*v.count&&v.lines.length<=10*v.count,'لكل مجموعة من مشاركتين إلى عشر. يمكنكِ تغيير عدد المجموعات');
      let start=0;
      for(let j=0;j<v.count;j++){
        const n=Math.floor(v.lines.length/v.count)+Number(j<v.lines.length%v.count);
        const g={div:d,id:s.groups.length,name:String.fromCharCode(65+j),entries:[]};
        for(const label of v.lines.slice(start,start+n)){
          check(valid(label),'نرجو مراجعة أسماء المشاركات');
          const people=label.split('/').map(x=>x.trim());
          check(people.length===(c.format==='pair'?2:1)&&people.every(valid),'للزوجي اسم / اسم، وللفردي اسم واحد في كل سطر');
          for(const person of people){
            const key=person.normalize().toLowerCase().replace(/\s+/g,' ');
            check(!names.has(key),'مشاركة مكررة. لكل لاعبة رمز مختلف وفئة واحدة');names.add(key)
          }
          g.entries.push(s.entries.length);s.entries.push({label,here:false});
        }
        start+=n;s.groups.push(g);
        draw.push(...roundRobin(g.entries).map(pair=>({...pair,div:d,stage:'group',group:g.id})));
      }
    }
    check(s.entries.length<=160,'الحد المحلي ١٦٠ مشاركة أو زوجًا');
    assign(s,draw.sort((a,b)=>a.turn-b.turn||a.group-b.group));
    return s;
  }
  function advance(s){
    const batch=[];
    s.config.divisions.forEach((v,d)=>{
      const ms=s.matches.filter(m=>m.div===d);
      if(ms.some(m=>!m.done||m.stage==='final'))return;
      const ko=ms.filter(m=>m.stage!=='group'),level=ko.length?Math.max(...ko.map(m=>m.level))+1:1;
      let pairs=[];
      if(level===1){
        const groups=s.groups.filter(g=>g.div===d).map(g=>table(s,g));
        // Opposite halves ensure that partners from the same pool only meet again in the final.
        pairs=groups.map((rows,j)=>[rows[0].id,groups[(j+groups.length/2|0)%groups.length][1].id]);
      }else{
        const prev=ko.filter(m=>m.level===level-1).sort((a,b)=>a.slot-b.slot);
        for(let j=0;j<prev.length;j+=2)pairs.push([winner(prev[j]),winner(prev[j+1])]);
        if(prev.length===2)batch.push({div:d,level,slot:1,stage:'third',a:loser(prev[0]),b:loser(prev[1])});
      }
      const stage=({1:'final',2:'semi',4:'quarter'})[pairs.length]||'early';
      pairs.forEach(([a,b],slot)=>batch.push({div:d,level,stage,slot,a,b}));
    });
    assign(s,batch);
  }
  function restDue(s){
    const n=nextWave(s);
    return Number.isFinite(n)&&Math.max(s.rest,...s.matches.filter(m=>m.done).map(m=>m.wave),0)<n-1;
  }
  const ready=(s,m)=>!m.done&&m.wave===nextWave(s)&&!restDue(s)&&sides(m).every(i=>s.entries[i].here);
  function apply(s,e){
    check(Array.isArray(e)&&e.length<=5);
    const [op,id,x,y]=e;
    if(op==='check'){
      check(Number.isInteger(id)&&s.entries[id]&&typeof x==='boolean');s.entries[id].here=x;
    }else if(op==='rest'){
      check(restDue(s),'انتهت الاستراحة');s.rest=nextWave(s)-1;
    }else{
      const m=s.matches.find(m=>m.id===id);
      check(m,'تغيّر جدول البطولة. نرجو مراجعة الدور');
      const rule=stageRule(s,m);
      if(op==='fix'){
        check(m.done&&legal([x,y],rule),'النتيجة لا تتفق مع نهاية الشوط');
        const changed=(x>y)!==(m.score[0]>m.score[1])||m.stage==='group';
        if(changed){
          const dependent=t=>t.div===m.div&&(t.level||0)>(m.level||0);
          check(!s.matches.some(t=>dependent(t)&&(t.points.length||t.done))||e[4]===true,'يتطلب التصحيح إلغاء الأدوار التابعة');
          s.matches=s.matches.filter(t=>!dependent(t));
        }
        m.score=[x,y];m.fixed=true;advance(s);
      }else if(op==='move'){
        check(!m.done&&nat(x,s.config.courts));
        const swap=s.matches.find(t=>t.wave===m.wave&&t.court===x);
        check(!swap||(!swap.done&&!swap.points.length),'الملعب مشغول بمباراة جارية أو منتهية');
        if(swap)swap.court=m.court;
        m.court=x;
      }else if(op==='later'){
        check(!m.done&&!m.points.length,'يمكن تأجيل مباراة لم تبدأ بعد فقط');
        s.matches.splice(s.matches.indexOf(m),1);
        const old=m.id;assign(s,[m]);s.matches[s.matches.length-1].id=old;
      }else{
        check(ready(s,m)&&m.court===x,'تأكدي من حضور الطرفين وموعد الدور ورقم الملعب');
        if(op==='point'){
          check((y===0||y===1)&&!finished(m.score,rule));m.points.push(y);m.score[y]++;
        }else if(op==='undo'){
          check(m.points.length);m.score[m.points.pop()]--;
        }else if(op==='serve'){
          check(!m.points.length);m.first=1-m.first;
        }else if(op==='confirm'){
          check(legal(m.score,rule),'لم ينتهِ الشوط بعد');m.done=true;advance(s);
        }else throw Error('إجراء غير معروف');
      }
    }
    s.events.push(e);
    return s;
  }
  const pack=s=>({v:1,config:s.config,events:s.events});
  function restore(input){
    check(input.v===1&&Array.isArray(input.events)&&input.events.length<=80000);
    const s=create(input.config);
    for(const e of input.events)apply(s,e);
    return s;
  }
  return {stages,defaults,create,table,finished,legal,server,winner,ready,apply,restore,pack,restDue,nextWave,roundRobin};
})();
if(typeof module!=='undefined')module.exports=JewelMatch;

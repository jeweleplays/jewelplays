'use strict';
(()=>{
const M=JewelMatch,$=id=>document.getElementById(id),root=$('root');
const key='jewel.match.v1',channel=typeof BroadcastChannel==='function'?new BroadcastChannel(key):null;
const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const btn=(op,title,cls='',disabled=false)=>'<button type="button" data-do="'+op+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+title+'</button>';
const jump=(href,label,cls='')=>'<a class="jump '+cls+'" href="#'+href+'">'+label+'</a>';
const arr=n=>Array.from({length:n},(_,i)=>i+1);
const list=v=>v.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
let s,revision='',timer,slide=0;
const role=()=>location.hash.slice(1)||'desk';
function note(text){
  $('notice').textContent=text;clearTimeout(timer);
  timer=setTimeout(()=>$('notice').textContent='',6500);
}
function sync(){
  try{
    const data=JSON.parse(localStorage.getItem(key));
    if(!data||data.revision===revision)return;
    s=M.restore(data);revision=data.revision;
    if(role()!=='new')render();
  }catch{note('تعذّر استرجاع البطولة. يمكنكِ استيراد نسخة محفوظة.')}
}
function write(change){
  const run=()=>{
    try{
      const before=JSON.parse(localStorage.getItem(key));
      if(before&&before.revision!==revision){sync();throw Error('تحدّثت النتائج في نافذة أخرى، نرجو مراجعتها وإعادة المحاولة')}
      const updated=change(),id=Date.now()+'-'+Math.random();
      localStorage.setItem(key,JSON.stringify({...M.pack(updated),revision:id}));
      revision=id;s=updated;channel?.postMessage(id);
      if(role()==='new')location.hash='desk';
      render();
    }catch(err){sync();note(err.message||'تعذّر حفظ التغيير على هذا المتصفح')}
  };
  if(navigator.locks)navigator.locks.request(key,run).catch(()=>note('تعذّر حفظ التغيير'));else run();
}
if(channel)channel.onmessage=sync;
addEventListener('storage',e=>{if(e.key===key)sync()});
addEventListener('focus',sync);
addEventListener('hashchange',()=>{slide=0;render();window.scrollTo(0,0)});
function replace(next){
  if(s&&!confirm('سيحلّ الجدول الجديد محل البطولة المحفوظة على هذا الجهاز. هل صدّرتِ ما ترغبين في الاحتفاظ به؟'))return;
  write(()=>next);
}
function division(){
  $('divs').insertAdjacentHTML('beforeend','<fieldset><label>اسم الفئة<input required maxlength="70" placeholder="مفتوح"></label><label>عدد المجموعات<select>'+[1,2,4,8,16].map(n=>'<option>'+n+'</option>').join('')+'</select></label><label>المشاركات أو الأزواج<textarea required rows="5" placeholder="النخيل&#10;الورد&#10;الذهب&#10;الندى"></textarea></label>'+btn('remove','إزالة')+'</fieldset>');
}
function setup(){
  root.textContent='';root.appendChild($('setup').content.cloneNode(true));division();
  const form=$('create');
  form.elements.date.value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  $('rules').innerHTML=Object.keys(M.stages).map(k=>'<div><label>'+M.stages[k]+'<input name="'+k+'" type="number" min="1" max="99" value="'+M.defaults[k]+'" required></label><label><input type="checkbox" name="'+k+'Two"> فارق نقطتين</label></div>').join('');
  form.onsubmit=e=>{
    e.preventDefault();
    try{
      const d=new FormData(form),rules={};
      for(const k in M.stages)rules[k]={to:+d.get(k),two:d.has(k+'Two')};
      const divisions=Array.from(form.querySelectorAll('fieldset'),f=>{
        const lines=list(f.querySelector('textarea').value);
        if(d.get('draw')==='auto')for(let i=lines.length-1;i>0;i--){
          const j=Math.floor(Math.random()*(i+1));[lines[i],lines[j]]=[lines[j],lines[i]];
        }
        return {name:f.querySelector('input').value.trim(),count:+f.querySelector('select').value,lines};
      });
      replace(M.create({name:d.get('title').trim(),sport:d.get('sport'),date:d.get('date'),format:d.get('format'),courts:+d.get('courts'),refs:list(d.get('refs')),rules,divisions}));
    }catch(error){note(error.message)}
  };
}
function demo(){
  const rules={};for(const k in M.stages)rules[k]={to:M.defaults[k],two:false};
  const next=M.create({name:'كأس النخيل',date:$('create').elements.date.value,sport:'badminton',format:'single',courts:4,
    refs:arr(6).map(i=>'حكمة '+i),rules,divisions:[{name:'المفتوح',count:4,lines:'النخيل الندى الأفق الخزامى الرمل الغيم الصباح النور السحاب الشروق الريح الوادي الورد القمر الواحة الليل'.split(' ')}]});
  next.entries.forEach((p,i)=>M.apply(next,['check',i,true]));
  next.matches.slice(0,4).forEach((m,i)=>{
    for(let k=0;k<7+i;k++)M.apply(next,['point',m.id,m.court,(k+i)%2]);
  });
  replace(next);
}
const label=id=>esc(s.entries[id].label);
const title=m=>esc(s.config.divisions[m.div].name)+' · '+(m.stage==='group'?'المجموعة '+s.groups[m.group].name:M.stages[m.stage]);
const soon=c=>s.matches.filter(m=>!m.done&&m.court===c).sort((a,b)=>a.wave-b.wave);
const short=m=>m?label(m.a)+' × '+label(m.b):'بانتظار القرعة التالية';
const state=m=>m.done?'معتمدة':M.restDue(s)?'استراحة':m.wave>M.nextWave(s)?'لاحقًا':!M.ready(s,m)?'انتظار الحضور':M.finished(m.score,s.config.rules[m.stage])?'تنتظر الاعتماد':m.points.length?'مباشر':'جاهزة';
function banner(){
 const c=s.config;
 return '<div class="row mast"><div><small>JEWEL PLAYS &nbsp; / &nbsp; '+esc(c.date)+'</small><h1>'+esc(c.name)+'</h1></div><div class="chips"><span>'+(c.sport==='tennis'?'التنس':'الريشة الطائرة')+' · '+(c.format==='pair'?'زوجي':'فردي')+'</span><span>'+(Number.isFinite(M.nextWave(s))?'الدور '+M.nextWave(s):'اكتملت البطولة')+'</span></div></div>';
}
function card(c,admin){
 const [m,n]=soon(c),current=m&&m.wave===M.nextWave(s)&&!M.restDue(s);
 const last=s.matches.filter(x=>x.court===c&&x.done).slice(-1)[0];
 const game=current?m:last;
 return '<article class="court"><div class="row"><strong>ملعب '+c+'</strong><small>'+(current?state(m):last?'آخر نتيجة':'متاح')+'</small></div>'+
 (game?'<p>'+title(game)+'</p>'+[game.a,game.b].map((id,j)=>'<div class="team"><span>'+(current&&M.server(s,game)===j?'<i>●</i> ':'')+label(id)+'</span><b>'+game.score[j]+'</b></div>').join(''):'<p>لا مباراة الآن</p>')+
 '<div class="soon">التالي &nbsp; '+short(current?n:m)+'</div>'+
 (admin?'<div class="row">'+jump('court-'+c,'لوحة الحكمة ↙','gold')+btn('copy:'+c,'نسخ الرابط')+'</div>':'')+'</article>';
}
const grid=admin=>'<div class="courts">'+arr(s.config.courts).map(c=>card(c,admin)).join('')+'</div>';
function standings(){
 return '<h2>ترتيب المجموعات</h2><p>الفوز، ثم فارق النقاط، ثم المسجّلة، ثم ترتيب القرعة. يُعتمد التأهّل بعد اكتمال المجموعة.</p><div class="groups">'+s.groups.map(g=>{
   const done=s.matches.filter(m=>m.group===g.id).every(m=>m.done);
   return '<section><h3>'+esc(s.config.divisions[g.div].name)+' · '+g.name+'</h3><table><thead><tr><th>المشاركة</th><th>لعب</th><th>فوز</th><th>فارق</th><th>لها</th></tr></thead><tbody>'+
     M.table(s,g).map((r,i)=>'<tr><th>'+label(r.id)+(done&&i<2?' <em>تأهّل</em>':'')+'</th><td>'+r.p+'</td><td>'+r.w+'</td><td dir="ltr">'+r.d+'</td><td>'+r.f+'</td></tr>').join('')+'</tbody></table></section>';
 }).join('')+'</div>';
}
function bracket(){
 return '<h2>شجرة الإقصائيات</h2>'+s.config.divisions.map((v,d)=>{
   let html='<h3>'+esc(v.name)+'</h3><div class="tree">';
   for(let n=v.count,l=1;n>=1;n/=2,l++){
     const pairs=s.matches.filter(m=>m.div===d&&m.level===l&&m.stage!=='third');
     html+='<div><small>'+({1:'النهائي',2:'نصف النهائي',4:'ربع النهائي'}[n]||'دور '+n*2)+'</small>';
     for(let j=0;j<n;j++){
       const m=pairs.find(t=>t.slot===j);
       html+='<div class="pair">'+(m?[m.a,m.b].map((id,k)=>'<div class="row '+(m.done&&id===M.winner(m)?'win':'')+'"><span>'+label(id)+'</span><b>'+m.score[k]+'</b></div>').join(''):(l===1?'أولى '+String.fromCharCode(65+j)+' × ثانية '+String.fromCharCode(65+((j+n/2|0)%n)):'الفائزة '+(2*j+1)+' × الفائزة '+(2*j+2)))+'</div>';
     }
     html+='</div>';
   }
   const third=s.matches.find(m=>m.div===d&&m.stage==='third'),final=s.matches.find(m=>m.div===d&&m.stage==='final');
   return html+'</div>'+(third?'<p>المركز الثالث · '+short(third)+' · '+third.score.join(' – ')+(third.done?' · '+label(M.winner(third)):'')+'</p>':'')+(final?.done?'<h2>بطلة الفئة · '+label(M.winner(final))+'</h2>':'');
 }).join('');
}
function court(c){
 const [m,n]=soon(c);
 if(!m)return banner()+'<section><h2>ملعب '+c+'</h2><p>لا مباراة مجدولة حاليًا. تتحدّث اللوحة تلقائيًا عند التأهّل.</p></section>';
 const r=s.config.rules[m.stage],end=M.finished(m.score,r),ok=M.ready(s,m);
 const key=op=>op+':'+m.id+':'+c;
 return '<div class="row mast"><div><small>COURT &nbsp; / &nbsp; 0'+c+'</small><h2>ملعب '+c+' · '+title(m)+'</h2></div><div>'+esc(s.config.refs[m.ref])+' · الدور '+m.wave+' · إلى '+r.to+(r.two?' بفارق نقطتين':'')+'</div></div>'+
 (!ok?'<p class="warn">'+state(m)+' · تُفتح اللوحة عند حلول الدور وتسجيل حضور الطرفين من الحكم العام.</p>':'')+
 '<div class="board">'+[m.a,m.b].map((id,i)=>btn(key('point')+':'+i,'<span>'+(M.server(s,m)===i&&!end?'● الإرسال':'&nbsp;')+'</span><strong>'+label(id)+'</strong><b>'+m.score[i]+'</b><span>'+(end?(M.winner(m)===id?'فوز':'انتهى الشوط'):'＋ نقطة')+'</span>','score',!ok||end)).join('')+'</div>'+
 '<div class="actions">'+btn(key('undo'),'↶ تراجع','',!ok||!m.points.length)+btn(key('serve'),'تبديل أول إرسال','',!ok||m.points.length>0)+btn(key('confirm'),'اعتماد النتيجة والانتقال ←','gold',!end||!ok)+'</div><p>التالي في الملعب · '+short(n)+'</p>';
}
function desk(){
 const pending=Array.from(new Set(s.matches.filter(m=>m.wave===M.nextWave(s)&&!m.done).flatMap(m=>[m.a,m.b]))).filter(i=>!s.entries[i].here);
 const table=s.matches.slice().sort((a,b)=>Number(a.done)-Number(b.done)||a.wave-b.wave||a.court-b.court);
 return banner()+'<div class="row tools"><h2>الحكم العام</h2><div>'+jump('display','شاشة العرض ↗')+' '+jump('new','بطولة جديدة')+'</div></div>'+
 (M.restDue(s)?'<div class="warn">استراحة الحكمات بعد مباراتين. '+btn('rest','انتهت الاستراحة','gold')+'</div>':'')+
 (pending.length?'<p class="warn">لم يسجّلن الحضور للدور الحالي · '+pending.map(label).join('، ')+'</p>':'')+
 '<details '+(!s.matches.some(t=>t.points.length)?'open':'')+'><summary>تسجيل الحضور · '+s.entries.filter(p=>p.here).length+' / '+s.entries.length+'</summary><div class="actions">'+s.entries.map((p,i)=>btn('check:'+i,(p.here?'✓ ':'＋ ')+label(i),p.here?'green':'')).join('')+'</div></details>'+
 grid(true)+'<h2>جدول المباريات</h2><p>تنال الحكمة دور راحة بعد مباراتين متتاليتين. يمكن تبديل ملعبين قبل البداية، أو تأجيل مباراة إلى آخر الجدول المتاح.</p>'+
 '<div class="sheet">'+table.map(m=>'<div class="fixture"><span>دور '+m.wave+' · ملعب '+m.court+'<small>'+title(m)+' · '+esc(s.config.refs[m.ref])+'</small></span><b>'+short(m)+'</b><span>'+m.score.join(' – ')+' · '+state(m)+'</span><div>'+
 (m.done?btn('fix:'+m.id,'تصحيح'):(s.config.courts>1?btn('move:'+m.id,'نقل'):'')+' '+btn('later:'+m.id,'تأجيل','',!!m.points.length))+'</div></div>').join('')+'</div>'+
 standings()+bracket();
}
function screen(){
 const slides=[];
 const size=innerWidth>=850?4:2;
 for(let i=0;i<s.config.courts;i+=size)slides.push('<div class="courts">'+arr(s.config.courts).slice(i,i+size).map(c=>card(c,false)).join('')+'</div>');
 slides.push(standings(),bracket());
 slide=slide%slides.length;
 return banner()+'<div class="row"><small>● &nbsp; '+(M.restDue(s)?'استراحة الحكمات':'عرض محلي')+'</small><div>'+btn('prev','→')+' '+btn('rotate',rotate?'إيقاف التناوب':'تدوير الشاشات')+' '+btn('next','←')+'</div></div>'+slides[slide];
}
let rotate=false;
setInterval(()=>{if(s&&role()==='display'&&rotate){slide++;render();window.scrollTo(0,0)}},12000);
function render(){
 const r=role(),c=/^court-(\d+)$/.exec(r);
 document.body.className=!s||r==='new'?'setup':r==='display'?'display':c?'judge':'desk';
 $('save').disabled=!s;
 if(!s||r==='new')return setup();
 root.innerHTML=r==='display'?screen():c&&+c[1]>0&&+c[1]<=s.config.courts?court(+c[1]):desk();
}
function apply(event){
 const base=revision;
 write(()=>{if(base!==revision)throw Error('نرجو مراجعة آخر نقطة قبل المتابعة');return M.apply(M.restore(M.pack(s)),event)});
}
root.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]');if(!b)return;
 const [op,...args]=b.dataset.do.split(':'),[id]=args.map(Number);
 if(op==='demo')return demo();
 if(op==='remove'){if($('divs').children.length>1)b.closest('fieldset').remove();else note('تحتاج البطولة إلى فئة واحدة على الأقل');return}
 if(op==='add')return division();
 if(op==='copy'){
   const link=location.href.split('#')[0]+'#court-'+id;
   try{await navigator.clipboard.writeText(link);note('نُسخ رابط الملعب. يعمل في متصفّح هذا الجهاز فقط')}
   catch{prompt('رابط الملعب في هذا المتصفّح',link)}return;
 }
 if(op==='rotate'||op==='prev'||op==='next'){
   if(op==='rotate')rotate=!rotate;
   else if(op==='prev'&&slide===0)slide=Math.ceil(s.config.courts/(innerWidth>=850?4:2))+1;
   else slide+=op==='next'?1:-1;
   render();window.scrollTo(0,0);return;
 }
 if(op==='check')return apply([op,id,!s.entries[id].here]);
 const m=s.matches.find(x=>x.id===id);
 if(op==='move'){
   const x=prompt('رقم الملعب الجديد. إذا كان محجوزًا لمباراة لم تبدأ فستتبادل المباراتان الملعبين.',m.court);
   if(x!==null&&+x!==m.court)apply([op,id,+x]);return;
 }
 if(op==='fix'){
   const a=prompt('عدد النقاط بعد التصحيح · '+s.entries[m.a].label,m.score[0]);if(!a)return;
   const b=prompt('عدد النقاط بعد التصحيح · '+s.entries[m.b].label,m.score[1]);if(!b)return;
   if(+a===m.score[0]&&+b===m.score[1])return;
   const reset=s.matches.some(t=>t.div===m.div&&(t.level||0)>(m.level||0))&&(m.stage==='group'||(+a>+b)!==(m.score[0]>m.score[1]));
   if(confirm(reset?'سيُعاد بناء الأدوار التالية لهذه الفئة وتُلغى نتائجها. هل تعتمدين التصحيح؟':'هل تعتمدين النتيجة المصحّحة؟'))apply([op,id,+a,+b,true]);return;
 }
 if(op==='later'&&!confirm('تأجيل المباراة إلى آخر الجدول الحالي؟'))return;
 apply([op,...args.map(Number)]);
});
$('full').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{note('يمكنكِ استخدام وضع ملء الشاشة من المتصفّح')}};
$('save').onclick=()=>{
 if(!s)return;
 const a=document.createElement('a');a.download='Jewel-Match-'+s.config.date+'.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(M.pack(s))],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
$('load').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{if(f.size>4000000)throw Error();replace(M.restore(JSON.parse(await f.text())))}
 catch{note('الملف غير صالح، بقيت البطولة الحالية كما هي')}
};
sync();render();
})();

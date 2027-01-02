// One directory for public pages, including the visitor-only shadow root.
(()=>{
'use strict';
const base=new URL('.',document.currentScript.src);
const labs=/\/labs\/[^/]+\.html$/.test(location.pathname);
const page=location.pathname.split('/').pop();
const url=path=>new URL(path,base).href;
const data=[
 ['home','../index.html','الرئيسية','Home','ball-sky',1],
 ['hub','jewel-court.html','ملعب Jewel','Jewel Court'],
 ['plans','packages.html','الباقات','Packages','passes',1],
 ['book','book-v2.html','احجزي الآن','Book now','planner',1],
 ['online','online-program.html','البرنامج الأونلاين','Online training','kit',2],
 ['serve','serve-lessons.html','مختبر الإرسال','Serve Lab','palm',2],
 ['gear','gear-lab.html','مختبر الأدوات','Gear Lab','grip',2],
 ['motion','../index.html#v-motion','مختبر الحركة','Motion Lab','agility',2],
 ['fit','../index.html#v-fit','الكلاس الحركي','Movement class','rings',2],
 ['court','court-studio.html','استوديو ملعب التنس','Tennis Court Studio','tennis-top',3],
 ['bird','court-studio.html?sport=badminton','استوديو ملعب الريشة','Badminton Court Studio','bird-top',3],
 ['venues','../index.html#v-courts','دليل الملاعب','Court directory','court',3],
 ['tournament','../tournament/','البطولات','Tournaments','umpire',4],
 ['game','../index.html#v-match','مباراة ودّية','Play a match','net',4],
 ['score','scoreboard.html','لوحة الحكم','Scoreboard','strings',4],
 ['rotate','badminton-rotation.html','تناوب الريشة','Badminton rotation','shuttle',4],
 ['rules','../index.html#v-rules','القوانين','Rules','tennis-top',4],
 ['food','online-program.html#fuel','تغذية الملعب','Court nutrition','fuel',2],
 ['next','play-next.html','خطوتكِ المقبلة','Your next step','jewel',1],
 ['store','store.html','المتجر','Training shop','shop',1],
 ['level','online-program.html#test','اختبار المستوى','Level check','golden-hour',2],
 ['login','../index.html#login','دخول المشتركات','Member sign in','palm',1]
];
const menuCSS=`
:host{all:initial;display:block;font:500 15px/1.5 "DM Sans","El Messiri",Tahoma,sans-serif;color:#fbf6f1;position:relative;z-index:35;flex:none}
*{box-sizing:border-box}
nav,footer{background:#291820;padding:12px max(4%,14px);color:#fbf6f1}
.bar,.tools,.quick{display:flex;align-items:center;gap:9px}.bar{min-height:43px;justify-content:space-between;max-width:1680px;margin:auto}
a,button{color:inherit;text-decoration:none;font:inherit;padding:9px 12px;border:0;background:none;border-radius:32px;cursor:pointer;text-align:start}
a:focus-visible,button:focus-visible{outline:2px solid #eab980;outline-offset:2px}
a:hover,button:hover{background:#ffffff13}
:host([compact]) .quick{display:none}.brand{white-space:nowrap;display:flex;align-items:center;gap:9px;padding:0;font:700 28px "Cormorant Garamond",serif}
.brand img{width:34px;height:34px;border-radius:50%;margin-inline-end:4px}
.btn{color:#411929;background:#f0d3a1;font-weight:700;white-space:nowrap}
.btn:hover{background:#ffe1b2}
button{border:1px solid #ffffff43}
.links{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;max-width:1680px;margin:auto}
[hidden]{display:none}
.panel{position:absolute;top:100%;left:0;right:0;background:#291820;padding:12px 4% 22px;max-height:70vh;overflow:auto;box-shadow:0 24px 40px #21101846}
footer{padding-block:28px;background:#273f27}
footer .bar{margin:0 auto 18px;border-bottom:1px solid #ffffff40;padding-bottom:16px}
footer .links{font-size:14px}
i{font:400 29px "Pinyon Script",cursive}
@media(max-width:1060px){.quick{display:none}.links{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:660px){.brand{font-size:21px;letter-spacing:-.6px}.brand img{width:24px;height:24px}.links{grid-template-columns:1fr 1fr;font-size:14px}
nav{padding:8px 12px}.tools{font-size:13px;gap:4px}.tools a,.tools button{padding:10px 9px}.login{display:none}}
@media(max-width:400px){.brand img{display:none}.tools a,.tools button{padding:10px 7px}}
@media(max-width:342px){.brand{font-size:17px}.tools{font-size:12px}}
@media print{:host{display:none!important}}`;
const language=()=>document.documentElement.lang==='en';
const local=(ar,en)=>language()?en:ar;
function target(row){
 const p=row[1];
 return url(p+(language()&&['gear','hub'].includes(row[0])?'?lang=en':''));
}
function link(key,cls=''){
 const row=data.find(r=>r[0]===key);
 return `<a class="${cls}" href="${target(row)}">${row[language()?3:2]}</a>`;
}
function chrome(container,end,landing){
 const host=document.createElement(end?'jewel-footer':'jewel-header');
 if(!labs&&!landing)host.setAttribute("compact","");
 const box=host.attachShadow({mode:'open'});
 function draw(){
   const list=data.map(row=>link(row[0])).join('');
   const brand=`<a class="brand" href="${url('../index.html')}" dir="ltr"><img src="${url('../assets/jewel-marks/mark-2.webp')}" alt="">Jewel Plays</a>`;
   const en=language();
   const toggle=landing||!labs||page==='jewel-court.html'?`<button id="lang" aria-label="${en?'العربية':'English'}">${en?'ع':'EN'}</button>`:'';
   const nav=`<nav><div class="bar">${brand}<div class="quick">${['hub','plans','online','tournament'].map(k=>link(k)).join('')}</div>
     <div class="tools">${link('login','login')}${toggle}${link('book','btn')}
     <button id="toggle" aria-expanded="false" aria-controls="menu">☰ ${local('القائمة','Menu')}</button></div></div>
     <div id="menu" class="links panel" hidden>${list}</div></nav>`;
   const foot=`<footer><div class="bar">${brand}<i dir="ltr">Coach Jewel</i></div><div class="links">${list}</div></footer>`;
   box.innerHTML=`<style>${menuCSS}</style><div dir="${en?'ltr':'rtl'}">${end?foot:nav}</div>`;
   if(end)return;
   const open=box.getElementById('toggle'),items=box.getElementById('menu');
   function show(on){items.hidden=!on;open.setAttribute('aria-expanded',String(on))}
   open.onclick=()=>show(items.hidden);
   items.onclick=()=>show(false);
   box.onkeydown=e=>{if(e.key==='Escape'){show(false);open.focus()}};
   host.onfocusout=()=>setTimeout(()=>{if(!box.activeElement)show(false)},0);
   if(toggle)box.getElementById('lang').onclick=()=>{
     if(landing)landing.querySelector('.lang').click();
     else if(!labs)document.querySelector('#app .langb')?.click();
     else location.search=en?'?lang=ar':'?lang=en';
   };
 }
 draw();host.refresh=draw;
 if(end)container.append(host);else container.prepend(host);
}
function catalogue(){
 const root=document.getElementById('court'),en=new URLSearchParams(location.search).get('lang')==='en';
 if(en){
   document.documentElement.dir='ltr';document.documentElement.lang='en';document.title='Jewel Court | Jewel Plays';
   root.querySelector('h1').innerHTML='<i>Jewel</i> Court';
   root.querySelector('p').textContent='From a short home session to the last point of a tournament, where would you like to start?';
   root.querySelector('.vista a').textContent='Tournaments ↘';root.querySelector('h2').textContent='Explore';
   root.querySelector('#filters').setAttribute('aria-label','Filter activities');
 }
 const list=root.querySelector('#collection'),photos=url('../assets/jewel-club/photos/');
 list.innerHTML=data.filter(r=>r[4]).map((row,i)=>{
   const name=row[4],hero=name==='shuttle'?url('../assets/jewel-club/shuttle.webp'):photos+name+(name==='golden-hour'?'':'-wide')+'.webp';
   return `<a class="tile" href="${target(row)}" data-cat="${row[5]}"><picture>
     <img src="${hero}" alt="" loading="${i<3?'eager':'lazy'}" width="800" height="450"></picture><small dir="ltr">${String(i+1).padStart(2,'0')}</small>
     <div><h3>${row[en?3:2]}</h3><span>${en?'↗':'↖'}</span></div></a>`
 }).join('');
 const filters=root.querySelector('#filters');
 (en?['All','Club','Practice','Courts','Play']:['الكل','النادي','التدريب','الملاعب','المباريات']).forEach((name,i)=>{
   const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',String(!i));
   b.onclick=()=>{
     for(const other of filters.children)other.setAttribute('aria-pressed',String(b===other));
     for(const a of list.children)a.hidden=!!i&&Number(a.dataset.cat)!==i;
   };filters.append(b);
 });
}
function actionLinks(container,plan,sport='tennis'){
 if(!container||container.querySelector('.jp-lesson'))return;
 const box=document.createElement('div');box.className='jp-lesson';box.dataset.noi18n='';
 box.innerHTML=`<a href="${url('book-v2.html?plan='+plan+'&sport='+sport)}">${local('احجزي الآن','Book now')} ↗</a>
 <a href="${url('packages.html?sport='+sport+'#plan-'+plan)}">${local('الباقة المناسبة','Suggested package')}</a>`;
 container.append(box);
}
function visitorTools(container){
 if(!container.querySelector('.jp-guest')){
   const style=document.createElement('style');style.className='jp-guest';
   style.textContent=`
   #app .vz>.lx{width:100%;margin-inline:0}
   #app .vz>.lx .lx-bar,#app .vz~.langb{display:none}
   #app .vz .ml .ml-card,#app .vz .ml-card{background:#e2eedb;border-color:#c2d5b6}
   #app .vz .ml-card strong{color:#2f4a2b}
   #app .vz .ml-panel:not(.ml-zoom){color:#2e1f25;background:#fbf6f1}
   .vz .jp-lesson,.vz .jp-strip{display:flex;gap:10px;flex-wrap:wrap;margin:16px auto}
   .vz .jp-lesson a,.vz .jp-strip a{color:#fbf6f1;background:#5e2236;border-radius:24px;padding:10px 16px;font-size:15px}
   .vz .jp-lesson a+a,.vz .jp-strip a+a{background:#2f4a2b}
   .vz .ml{--ml-accent:#5e2236;--ml-dark:#2f4a2b;--ml-line:#d7c7b6;--ml-tint:#e2eedb}
   .vz .ml .ml-panel{background:#fbf6f1;border-color:#e5d5be;border-top-color:#5e2236}
   .vz .mc:not(.mc-big) .m-head{background:#2f4a2b;border-radius:20px;padding:24px}
   #app .vz #mc .m-head p,#app .vz #mc .m-head h2,#app .vz #mc .m-head .muted{color:#fbf6f1}
   #app .vz #mc .jp-strip a{color:#fbf6f1;border:1px solid #f0d3a199}
   .vz .jp-cover{display:block;width:100%;height:clamp(165px,23vw,325px);object-fit:cover;border-radius:20px;margin:18px 0}
   .vz .ml-panel.ml-zoom{background:#24161c}
   .vz jewel-header,.vz jewel-footer{display:block;margin:12px auto}
   .vz .jp-lesson a:focus-visible{outline:3px solid #b4643a}
   .vz.jp-screen jewel-header,.vz.jp-screen jewel-footer{display:none}`;
   container.append(style);
 }
 const back=container.querySelector('a.backl[href="#v"]');if(back)back.href=target(data[1]);
 const motion=container.querySelector('.ml'),match=container.querySelector('#mc');
 const live=!!container.querySelector('.mc-big,.ml-zoom');
 container.classList.toggle('jp-screen',live);
 const panel=container.querySelector('.ml-panel');
 if(panel)actionLinks(panel,'six');
 if(location.hash==='#v-fit'){
   for(const node of container.querySelectorAll('.ex>div,.wvid'))actionLinks(node,'month');
 }
 function feature(before,asset){
   if(!before||before.previousElementSibling?.classList.contains('jp-cover'))return;
   const img=new Image();img.alt='';img.className='jp-cover';
   img.src=url('../assets/jewel-club/photos/'+asset+'-wide.webp');before.before(img);
 }
 if(motion)feature(motion.querySelector('h1'),'agility');
 if(location.hash==='#v-fit')feature(container.querySelector('.wvid'),'rings');
 if(match?.querySelector('.m-head')&&!match.querySelector('.jp-strip')){
   const strip=document.createElement('div');strip.className='jp-strip';
   strip.innerHTML=link('tournament')+link('score');
   match.querySelector('.m-head')?.append(strip);
   feature(match.querySelector('.m-head'),'umpire');
 }
 if(location.hash==='#v-rules'&&!ruleOpened&&new URLSearchParams(location.search).get('lesson')==='serve'){
   const change=container.querySelector('.jr[data-jr="badminton"] [data-sport="tennis"]');
   if(change){change.click();return}
   const group=container.querySelector('.jr[data-jr="tennis"] [data-grp="الإرسال"]');
   if(group){ruleOpened=true;requestAnimationFrame(()=>group.scrollIntoView({block:'start'}))}
 }
}
function lessons(){
 if(page==='court-studio.html'&&new URLSearchParams(location.search).get('sport')==='badminton'){
   const activate=()=>document.querySelector('button[data-sport="badminton"][aria-pressed="false"]')?.click();
   if(document.readyState==='complete')activate();else addEventListener('load',activate,{once:true});
 }
 const style=document.createElement('style');
 style.textContent=`
 .jp-lesson{display:flex;flex-wrap:wrap;align-items:center;gap:9px;margin:16px 0 5px;font:700 14px/1.5 "DM Sans","El Messiri",sans-serif}
 .jp-lesson a{background:#5e2236;color:#fbf6f1;border:1px solid #faf5e655;text-decoration:none;border-radius:30px;display:inline-block;padding:10px 15px}
 .jp-lesson a+a{background:#2f4a2b}
 .jp-lesson a:hover{text-decoration:underline}
 @media print{.jp-lesson{display:none!important}}
 `;
 document.head.append(style);
 if(page==='serve-lessons.html'){
   for(const a of document.querySelectorAll('#lesson article'))actionLinks(a,'six');
   const head=document.querySelector('body>header'),box=document.createElement('div');
   box.className='jp-lesson';
   box.innerHTML=`<a href="gear-lab.html#grip">اعرفي مسكتكِ</a><a href="../index.html?lesson=serve#v-rules">قوانين الإرسال</a>`;
   head?.append(box);
 }
 if(page==='online-program.html'){
   const connect=()=>document.querySelectorAll('.drill .copy').forEach((a,i)=>actionLinks(a,i>=3&&i<=4?'six':'month'));
   connect();new MutationObserver(connect).observe(document.getElementById('content'),{childList:true});
 }
 if(page.startsWith('store-'))document.querySelectorAll('.exercise-list li, .preview-intro').forEach(a=>actionLinks(a,page.includes('fitness')?'month':'six'));
 if(page.startsWith('store-'))for(const item of document.querySelectorAll('.accordion-body')){
   if(!item.querySelector('.exercise-list'))actionLinks(item,page.includes('fitness')?'month':'six');
 }
 if(page==='trial-level.html')document.querySelectorAll('#plan .blk>div:last-child').forEach(item=>actionLinks(item,'trial'));
 if(page==='gear-lab.html')actionLinks(document.getElementById('grip'),'six');
 if(page==='badminton-rotation.html')actionLinks(document.querySelector('main'),'four','badminton');
}
let ruleOpened=false;
function enhance(doc,container,landing){
 if(!container.querySelector('jewel-header')){
   chrome(container,false,landing);chrome(container,true,landing);
 }
 if(landing){
   const nav=doc.querySelector('.lead nav');
   nav.style.display='none';
   doc.querySelectorAll('a[href$="book.html"]').forEach(a=>a.href=url('book-v2.html'));
   doc.querySelectorAll('a[href$="#v"]').forEach(a=>a.href=target(data[1]));
   const shuttle=doc.querySelector('.shuttle a.btn');
   if(shuttle)shuttle.href=url('book-v2.html?sport=badminton');
   doc.querySelectorAll('.programs details').forEach((card,i)=>{
     const plan=['four','six','six','eight'][i]||'trial';
     card.querySelector('a').href=url('book-v2.html?sport=tennis&plan='+plan);
     const a=card.querySelector('.jp-plan')||document.createElement('a');
     a.href=url('packages.html#plan-'+plan);a.className='jp-plan';
     a.textContent=local('عن الباقة','View package');
     if(!a.parentElement)card.append(a);
   });
   const tiles=doc.querySelectorAll('.programs img');
   if(tiles[3])tiles[3].src=url('../assets/jewel-club/photos/agility-wide.webp');
   const mosaic=doc.querySelectorAll('.gallery img');
   if(mosaic[0])mosaic[0].src=url('../assets/jewel-club/photos/tennis-top-wide.webp');
 }
}
function visit(){
 if(labs){
   enhance(document,document.body,page==='landing-v2.html'?document:null);
   return;
 }
 const home=document.getElementById('club-landing')?.shadowRoot;
 if(home)enhance(home,home.getElementById('top'),home);
 else if(/^#v(?:-|$)/.test(location.hash)){
   const publicView=document.querySelector('#app .vz');
   if(publicView){enhance(document,publicView,null);visitorTools(publicView)}
 }
}
if(page==='jewel-court.html')catalogue();
if(labs)lessons();
visit();
if(!labs){
 const app=document.getElementById('app');
 if(app)new MutationObserver(visit).observe(app,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 addEventListener('hashchange',visit);
}
new MutationObserver(()=>{
 const scope=document.getElementById('club-landing')?.shadowRoot||document;
 scope.querySelectorAll('jewel-header,jewel-footer').forEach(el=>el.refresh?.());
 visit();
}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();

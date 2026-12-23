/* Jewel Plays — bilingual public venue directory; no member data access. */
(function () {
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const url=v=>{try{const u=new URL(String(v));return u.protocol==='https:'?u.href:'';}catch(e){return '';}};
const norm=v=>String(v||'').toLowerCase().normalize('NFKD').replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
let lang='ar',all=[],compare=new Set();
const defaults=()=>({q:'',sport:'',region:'',kind:'',privacy:'',sort:'new'});
let state=defaults();
const t=(ar,en)=>lang==='en'?en:ar;
const words={'تنس':'Tennis','بادل':'Padel','ريشة طائرة':'Badminton','بيكلبول':'Pickleball','اسكواش':'Squash','تنس طاولة':'Table tennis','شمال الرياض':'North Riyadh','وسط الرياض':'Central Riyadh','شرق الرياض':'East Riyadh','غرب الرياض':'West Riyadh','جنوب الرياض':'South Riyadh','داخلي':'Indoor','خارجي':'Outdoor','مظلل':'Covered','غير مؤكد':'Not confirmed','تحتاج تأكيدًا':'Confirm before booking','السعر غير منشور':'Price not published','الرياض':'Riyadh'};
const word=v=>lang==='en'?(words[v]||v):v;
const title=c=>lang==='en'?(c.english||c.name):c.name;
const val=(c,k,ar='غير مؤكد',en='Not confirmed')=>((lang==='en'?(c.en?.[k]??word(c[k])):c[k])||t(ar,en));
const link=(href,label,extra='')=>url(href)?'<a class="jc-link '+extra+'" href="'+esc(url(href))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':'';
const fmt=v=>v==null?'—':Number(v).toLocaleString(t('ar-SA','en-GB'));
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?new Date(v+'T12:00:00+03:00').toLocaleDateString(t('ar-SA-u-ca-gregory','en-GB'),{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Riyadh'}):(v||t('غير محدد','Not specified'));
const women=c=>/قسم نسائي|مناطق للنساء|للنساء/.test(c.privacy||'');
function legacyRecord(c,i){
 const maps=String(c.maps||'').split('|').map(x=>{const m=x.match(/https:\/\/\S+/);return m?[x.replace(m[0],'').replace(/[:：]/g,'').trim()||'الخرائط',m[0]]:null}).filter(Boolean);
 return {id:'coach-'+i,name:c.name,english:c.english||c.nameEn,area:c.area||'الرياض',sports:c.sport?[c.sport]:[],kind:c.kind||'غير مؤكد',privacy:'تحتاج تأكيدًا',price:c.price||'السعر غير منشور',hours:c.hours||'تحتاج تأكيدًا',checked:c.checked||'',link:c.link,map:maps[0]?.[1],sources:maps,legacy:true,en:c.en||{}};
}
function merge(legacy){
 const result=(window.JEWEL_COURTS||[]).map(c=>({...c,sources:[...(c.sources||[])]}));
 (Array.isArray(legacy)?legacy:[]).forEach((c,i)=>{
  if(!c||!c.name)return;
  const key=norm(c.name),area=norm(c.area),old=legacyRecord(c,i);
  const match=result.find(x=>[x.name,x.english,...(x.aliases||[])].some(n=>norm(n)===key)||(old.map&&url(old.map)===url(x.map))||(key&&area&&norm(x.name).includes(key)&&norm(x.area).includes(area)));
  if(match){ /* Verified public records win; keep independent coach venues without modifying their data. */ return; }
  result.push(old);
 });return result;
}
function cardPhoto(c){
 const photos=c.photos|| (c.photo?[{src:c.photo,alt:c.photoAlt,altEn:c.en?.photoAlt,credit:c.photoCredit,creditEn:c.en?.photoCredit,source:c.photoSource,width:c.photoWidth,height:c.photoHeight}]:[]);
 return photos.map(p=>{
  const src=String(p.src||''),valid=/^assets\/courts\/[a-z0-9-]+\.jpg$/.test(src)||(/^https:\/\/cdn\.salla\.sa\/Vqbovj\//.test(src)&&c.id==='racket-kssc');
  if(!valid||!url(p.source)||!p.credit)return '';
  return '<figure class="jc-court-photo"><img src="'+esc(src)+'" loading="lazy" decoding="async" '+(p.width&&p.height?'width="'+Number(p.width)+'" height="'+Number(p.height)+'"':'')+' alt="'+esc(t(p.alt,p.altEn||p.alt))+'"><figcaption>'+esc(t('المصدر: ','Source: '))+'<a href="'+esc(url(p.source))+'" target="_blank" rel="noopener noreferrer">'+esc(t(p.credit,p.creditEn||p.credit))+'</a></figcaption></figure>';
 }).join('');
}
const row=(label,value,cl='jc-line')=>'<p class="'+cl+'"><b>'+esc(label)+':</b> '+esc(value)+'</p>';
function compareButton(c){const selected=compare.has(c.id);return '<button type="button" class="jc-compare-btn" data-jc-compare="'+esc(c.id)+'" aria-pressed="'+selected+'">'+esc(selected?t('✓ أزيل من المقارنة','✓ Remove from comparison'):t('+ أضيفيه للمقارنة','+ Add to comparison'))+'</button>';}
function card(c){
 const ratingSource=val(c,'ratingSource','المصدر غير محدد','Source not specified'),stars=c.rating!=null?'<span class="jc-rating" title="'+esc(ratingSource)+'"><svg class="jc-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>'+fmt(c.rating)+'</span>':'';
 const social=c.social&&(lang==='en'?c.en?.social:c.social);
 return '<article class="jc-card">'+cardPhoto(c)+'<div class="jc-inner"><div class="jc-title"><div><h3>'+esc(title(c))+'</h3>'+(lang==='ar'&&c.english?'<div dir="ltr" class="jc-en">'+esc(c.english)+'</div>':'')+'</div>'+stars+'</div>'+
 '<p class="jc-line"><svg class="jc-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>'+esc(val(c,'area','الرياض','Riyadh'))+'</p><div class="jc-chips">'+(c.sports||[]).map(s=>'<span class="jc-chip">'+esc(word(s))+'</span>').join('')+(c.kind?'<span class="jc-chip sage">'+esc(val(c,'kind'))+'</span>':'')+'</div>'+
 '<div class="jc-price">'+esc(val(c,'price','السعر غير منشور','Price not published'))+'</div>'+(c.priceNote?'<div class="jc-note">'+esc(val(c,'priceNote','',''))+'</div>':'')+
 row(t('الخصوصية','Privacy'),val(c,'privacy','تحتاج تأكيدًا','Confirm before booking'))+
 '<p class="jc-note">'+esc(t('تقييم الزوار: ','Visitor rating: ')+(c.rating!=null?fmt(c.rating)+' / '+fmt(5)+' · '+fmt(c.reviews)+t(' مراجعة · ',' reviews · ')+ratingSource:t('غير موثق','Not documented')))+'</p>'+
 '<div class="jc-actions">'+link(c.link,c.id==='al-aqiq-tennis'?t('حجز واتساب','Book on WhatsApp'):t('الحجز / الموقع','Booking / website'),'main')+link(c.map,t('الخريطة','Map'))+'</div>'+
 (c.phone?'<p class="jc-line"><b>'+t('التواصل','Contact')+':</b> <a dir="ltr" href="tel:'+esc(c.phone.replace(/[^\d+]/g,''))+'">'+esc(c.phone)+'</a></p>':'')+
 compareButton(c)+'<details class="jc-details"><summary>'+t('التفاصيل والمصادر','Details and sources')+'</summary>'+
 row(t('الأرضية','Surface'),val(c,'surface'))+row(t('الأوقات','Hours'),val(c,'hours'))+
 (c.features?row(t('المرافق','Facilities'),val(c,'features')):'')+(c.access?row(t('الدخول','Access'),val(c,'access')):'')+
 (c.training?row(t('التدريب (منفصل عن تأجير الملعب)','Coaching (separate from court rental)'),val(c,'training')):'')+
 (c.privacyNote?'<p class="jc-note">'+esc(val(c,'privacyNote'))+'</p>':'')+
 (social?'<div class="jc-social"><b>'+t('مراجعة TikTok · ','TikTok review · ')+esc(social.date)+'</b><p>'+esc(social.caption)+'</p>'+link(c.social.url,t('مشاهدة المنشور','View post'))+'</div>':'')+
 '<p class="jc-note">'+t('آخر مراجعة مكتبية: ','Last desk review: ')+esc(date(c.checked))+t(' · التقييم الفني الميداني غير متوفر.',' · On-site technical assessment unavailable.')+'</p>'+
 (c.legacy?'<p class="jc-note">'+t('بيانات المدرّبة · المحتوى الأصلي','Coach-provided record · original content')+'</p>':'')+
 (c.sources||[]).map((s,i)=>'<div class="jc-source">'+link(s[1],lang==='en'?(c.en?.sources?.[i]||(c.legacy?'Coach-provided source':s[0])):s[0])+'</div>').join('')+'</details></div></article>';
}
function filtered(){
 const q=norm(state.q),list=all.filter(c=>(!q||norm([c.name,c.english,c.area,c.en?.area,c.region,words[c.region],...(c.aliases||[]),...(c.sports||[]).flatMap(s=>[s,words[s]])].join(' ')).includes(q))&&(!state.sport||(c.sports||[]).includes(state.sport))&&(!state.region||c.region===state.region)&&(!state.kind||String(c.kind||'').includes(state.kind))&&(!state.privacy||(state.privacy==='women'?women(c):!women(c))));
 if(state.sort==='price')list.sort((a,b)=>(a.priceNum??Infinity)-(b.priceNum??Infinity));
 if(state.sort==='rating')list.sort((a,b)=>(b.ratingSource?.startsWith('Google')?b.rating||0:0)-(a.ratingSource?.startsWith('Google')?a.rating||0:0));
 if(state.sort==='new')list.sort((a,b)=>String(b.checked||'').localeCompare(String(a.checked||'')));return list;
}
function comparison(){
 const list=all.filter(c=>compare.has(c.id));if(!list.length)return '';
 return '<div class="jc-compare"><b>'+t('مقارنة ','Compare ')+fmt(list.length)+' / '+fmt(3)+t(' ملاعب',' courts')+'</b><table><thead><tr><th>'+t('المعلومة','Field')+'</th>'+list.map(c=>'<th>'+esc(title(c))+'</th>').join('')+'</tr></thead><tbody>'+
 [[t('الحي','Area'),'area'],[t('النوع','Type'),'kind'],[t('السعر','Price'),'price'],[t('الخصوصية','Privacy'),'privacy'],[t('الأوقات','Hours'),'hours']].map(([n,k])=>'<tr><th>'+n+'</th>'+list.map(c=>'<td>'+esc(val(c,k))+'</td>').join('')+'</tr>').join('')+
 '<tr><th>'+t('تقييم الزوار','Visitor rating')+'</th>'+list.map(c=>'<td>'+esc(c.rating==null?t('غير موثق','Not documented'):fmt(c.rating)+' / '+fmt(5)+' · '+val(c,'ratingSource'))+'</td>').join('')+'</tr></tbody></table><button type="button" class="jc-reset" data-jc-clear>'+t('مسح المقارنة','Clear comparison')+'</button></div>';
}
const count=list=>fmt(list.length)+t(' من ',' of ')+fmt(all.length)+t(' منشآت',' venues');
const cards=list=>list.length?list.map(card).join(''):'<div class="jc-empty">'+t('لا توجد ملاعب تطابق بحثكِ. جرّبي تغيير الفلاتر.','No matching courts. Try changing the filters.')+'</div>';
function draw(root){const list=filtered();root.querySelector('[data-jc-results]').innerHTML=cards(list);root.querySelector('[data-jc-count]').textContent=count(list);root.querySelector('[data-jc-comparison]').innerHTML=comparison();}
function select(k,label,arr){return '<label>'+label+'<select data-jc-filter="'+k+'">'+arr.map(x=>Array.isArray(x)?x:[x,word(x)]).map(([v,l])=>'<option value="'+esc(v)+'"'+(state[k]===v?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';}
function render(legacy,language){
 lang=language==='en'?'en':'ar';all=merge(legacy);compare=new Set([...compare].filter(id=>all.some(c=>c.id===id)));
 const sports=[...new Set(all.flatMap(c=>c.sports||[]))].sort(),regions=[...new Set(all.map(c=>c.region).filter(Boolean))].sort(),total=(window.JEWEL_COURTS||[]).length,list=filtered();
 const a=t('الكل','All');
 return '<section class="jc" data-noi18n dir="'+t('rtl','ltr')+'" aria-label="'+t('دليل ملاعب الرياض','Riyadh courts directory')+'"><div class="jc-hero"><div class="jc-kicker">'+t('دليل Jewel Plays · ','Jewel Plays directory · ')+fmt(total)+t(' منشآت ببيانات بحثية',' researched venues')+'</div><h2>'+t('ملاعب الرياض','Riyadh courts')+'</h2><p>'+t('اختاري ملعبكِ بحسب الحي والرياضة والسعر والخصوصية. قارني حتى ثلاثة ملاعب قبل الحجز.','Find a court by area, sport, price and privacy. Compare up to three courts before booking.')+'</p></div>'+
 '<div class="jc-filters"><label>'+t('ابحثي باسم الملعب أو الحي','Search court name or district')+'<input data-jc-filter="q" type="search" value="'+esc(state.q)+'" placeholder="'+t('مثلاً: الملك فهد، رائد، تنس','E.g. King Fahd, Raed, tennis')+'"></label>'+
 select('sport',t('الرياضة','Sport'),[['',a],...sports])+select('region',t('المنطقة','Area'),[['',t('كل الرياض','All Riyadh')],...regions])+select('kind',t('نوع الملعب','Court type'),[['',a],'داخلي','خارجي','مظلل'])+
 select('privacy',t('الخصوصية','Privacy'),[['',a],['women',t('مناطق نسائية مذكورة','Women’s areas mentioned')],['unknown',t('يجب التأكد','Confirm before booking')]])+
 select('sort',t('الترتيب','Sort'),[['new',t('آخر تحديث','Last updated')],['price',t('أقل سعر منشور','Lowest published price')],['rating',t('تقييم Google','Google rating')]])+'</div>'+
 '<div class="jc-meta-row"><span data-jc-count aria-live="polite">'+count(list)+'</span><button class="jc-reset" type="button" data-jc-reset>'+t('إعادة ضبط','Reset filters')+'</button></div><p class="jc-status" data-jc-status role="status" aria-live="polite"></p><div data-jc-comparison aria-live="polite">'+comparison()+'</div><div class="jc-grid" data-jc-results>'+cards(list)+'</div><p class="jc-footer">'+t('الأسعار والأوقات والتقييمات قد تتغير. استفسري عن الخصوصية النسائية قبل الحجز. تقييم الزوار ليس تقييمًا فنيًا لجودة الملعب، وتاريخ المراجعة المكتبية لا يعني تاريخ افتتاح أو تجديد المنشأة.','Prices, hours and ratings may change. Confirm women’s privacy before booking. Visitor ratings are not technical court assessments; the desk review date is not a venue opening or renovation date.')+'</p></section>';
}
const status=(root,message='')=>{root.querySelector('[data-jc-status]').textContent=message;};
function updateCompare(root){root.querySelector('[data-jc-comparison]').innerHTML=comparison();root.querySelectorAll('[data-jc-compare]').forEach(b=>{const c=all.find(x=>x.id===b.dataset.jcCompare),selected=compare.has(c.id);b.setAttribute('aria-pressed',String(selected));b.textContent=selected?t('✓ أزيل من المقارنة','✓ Remove from comparison'):t('+ أضيفيه للمقارنة','+ Add to comparison');});}
document.addEventListener('input',e=>{const el=e.target,root=el.closest?.('.jc');if(root&&el.dataset.jcFilter==='q'){state.q=el.value;draw(root);}});
document.addEventListener('change',e=>{const el=e.target,root=el.closest?.('.jc');if(root&&el.dataset.jcFilter&&el.dataset.jcFilter!=='q'){state[el.dataset.jcFilter]=el.value;draw(root);}});
document.addEventListener('click',e=>{
 const root=e.target.closest?.('.jc');if(!root)return;
 const btn=e.target.closest('[data-jc-compare]');
 if(btn){const id=btn.dataset.jcCompare;if(compare.has(id)){compare.delete(id);status(root,t('أُزيل الملعب من المقارنة.','Court removed from comparison.'));}else if(compare.size>=3){status(root,t('يمكنكِ مقارنة ثلاثة ملاعب فقط. أزيلي ملعبًا أولًا.','You can compare up to three courts. Remove a court first.'));return;}else{compare.add(id);status(root,t('أُضيف الملعب للمقارنة.','Court added to comparison.'));}updateCompare(root);return;}
 if(e.target.closest('[data-jc-reset]')){state=defaults();root.querySelectorAll('[data-jc-filter]').forEach(n=>{n.value=state[n.dataset.jcFilter];});status(root);draw(root);}
 if(e.target.closest('[data-jc-clear]')){compare.clear();status(root,t('تم مسح المقارنة.','Comparison cleared.'));updateCompare(root);}
});
window.JewelCourts={render};
})();

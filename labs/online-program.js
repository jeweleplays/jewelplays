'use strict';
(() => {
  const C = OnlineCore;
  const $ = id => document.getElementById(id);
  const main = $('content'), editor = $('editor');
  const KEY = 'jewel.online.tennis.v1';
  const names = ['الأول','الثاني','الثالث','الرابع','الختام'];
  const digits = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫');
  const format = (s,year=false) => new Date(s).toLocaleDateString('ar-EG-u-ca-gregory',
    {day:'numeric', month:'long', year:year ? 'numeric' : undefined, timeZone:'UTC'});
  const escape = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const coach = '<bdi dir="ltr">Coach Jewel</bdi>';
  const photos = '../assets/jewel-club/photos/';
  const art = '../assets/jewel-online/';
  const lessons = '../assets/jewel-teaching/';
  // Free sample only. No paid lesson text, URLs, files or client-side unlock.
  const drills = [
    {name:'المشي في المكان', type:'إحماء', dose:'٣ دقائق', image:art+'march.webp',
      how:'تبدئين بمشي هادئ، وتتحرّك ذراعاكِ مع الخطوات. يزداد الإيقاع تدريجيًا ما دام مريحًا لكِ.',
      tip:'كتفان مرتاحان وخطوات خفيفة بداية جميلة للحصّة.'},
    {name:'خطوات جانبيّة', type:'لياقة التنس', dose:'٣ جولات × ٢٠ ثانية', image:art+'shuffle.webp',
      how:'بين علامتين على أرض مستوية، تتحرّكين بخطوات جانبيّة قصيرة ذهابًا وإيابًا. بين الجولات استراحة قصيرة.',
      tip:'تبقى قدماكِ متباعدتين، من دون تقاطع، لتسهُل العودة.'},
    {name:'التقاط الكرة للأماميّة', type:'في البيت', dose:'جولتان × ٦ محاولات', image:art+'catch.webp',
      how:'من وقفة جانبيّة، ترمين كرة ليّنة بيدكِ المساندة إلى الأمام قليلًا، وتلتقطينها بيد الضرب مع دوران الكتفين.',
      tip:'حين تلتقطين الكرة أمام الورك، تشعرين بمساحة أوسع للحركة.'},
    {name:'رمية الإرسال', type:'في البيت', dose:'جولتان × ٥ رميات', image:lessons+'step-7.webp',
      how:'في مساحة مفتوحة بلا مضرب، ترتفع الذراع من أمام الورك وتخرج الكرة من يد مفتوحة. تلاحظين أين تهبط كلّ مرّة.',
      tip:'كلّما هدأت الأصابع عند الإفلات، قلّ دوران الكرة.'},
    {name:'إرسال نحو هدف', type:'في الملعب', dose:'٥ محاولات من كلّ جهة', image:lessons+'step-4.webp',
      how:'بعد الإحماء، تختارين مساحة واسعة في مربّع الإرسال القطري، وترسلين بإيقاع مريح من خلف خط القاعدة.',
      tip:'تمنحكِ الرمية الثابتة وقتًا لمدّ الذراع والالتقاء بالكرة عاليًا.'},
    {name:'إطالة الجانب', type:'مرونة', dose:'مرّتان × ١٥ ثانية لكلّ جهة', image:art+'stretch.webp',
      how:'بعد أن يهدأ نَفَسكِ، تمتدّ ذراعكِ فوق الرأس مع ميل لطيف للجهة الأخرى. تعودين للوسط وتبدّلين الجهة.',
      tip:'يكفي مدى مريح بلا ألم، مع تنفّس هادئ ومنتظم.'}
  ].map((d,i) => ({...d,key:C.drills[i]}));
  const nameOf = key => (drills.find(d => d.key === key) || {name:'تدريب شخصي'}).name;
  const titles = {plan:'تدريبي', journal:'سجلّي', test:'مستواي', fuel:'تغذيتي', report:'تقريري'};
  let state = C.fresh(C.today()), lastSaved = null, temporary = false, damaged = false;
  let renderedDay, page, period, stats, tests, selected = null, dayFilter = '', timer;

  function warn(message) {
    $('notice').textContent = message;
    $('notice').hidden = !message;
  }
  function load() {
    let raw;
    try { raw = localStorage.getItem(KEY); }
    catch (_) { temporary=true; warn('الحفظ المحلي غير متاح. تبقى التغييرات مؤقتة حتى إغلاق الصفحة.'); return; }
    if (raw === null) return;
    try { state=C.read(raw); lastSaved=raw; }
    catch (_) {
      damaged=true; lastSaved=raw;
      warn('تعذّرت قراءة السجلّ السابق، فتركناه كما هو. الإدخالات الجديدة مؤقتة. يمكنكِ مسح بيانات البرنامج للبدء من جديد.');
    }
  }
  function commit(next) {
    const raw=JSON.stringify(next);
    C.read(raw);
    if (!damaged) {
      try {
        if (localStorage.getItem(KEY)!==lastSaved) {
          warn('تغيّر السجلّ في نافذة أخرى. نرجو إعادة تحميل الصفحة قبل الحفظ لتفادي ضياع التغييرات.');
          return false;
        }
        localStorage.setItem(KEY, raw);
        lastSaved=raw; temporary=false; warn('');
      } catch (_) {
        temporary=true;
        warn('لم يتم الحفظ على الجهاز. تبقى التغييرات في هذه الصفحة فقط حتى إعادة تحميلها.');
      }
    }
    state=next;
    return true;
  }
  function toast(msg) {
    clearTimeout(timer);
    $('toast').hidden=false; $('toast').textContent=msg;
    timer=setTimeout(()=>{ $('toast').hidden=true; },3200);
  }
  function action(code,label,cls='button',key='') {
    return '<button type="button" class="'+cls+'" data-action="'+code+'" data-key="'+key+'">'+label+'</button>';
  }
  function currentIndex() { return Math.max(0,C.indexAt(state.start,C.today())); }
  function refresh() {
    const current=currentIndex();
    if (selected!==null && selected>=current) selected=null;
    period=C.cycle(state.start,selected===null?current:selected);
    stats=C.summary(period,state.logs);
    tests=state.tests[period.start] || {};
  }
  function periodLabel(p) {
    return format(p.start,p.start.slice(0,4)!==p.end.slice(0,4))+' – '+format(p.end,true);
  }
  function periodBar() {
    const current=currentIndex();
    const index=selected===null?current:selected;
    return '<div class="period"><span>'+periodLabel(period)+'</span><div>'+
      (index>0?action('older','الشهر السابق','text'):'')+
      (index<current?action('newer','الشهر التالي','text'):'')+
      (!state.logs.length && !Object.keys(state.tests).length?action('start','تحديد البداية','text'):'')+
      '</div></div>';
  }
  function clickableLog(key, label) {
    return action('log',label,'button',key);
  }
  function headline(kicker,title,desc) {
    return '<div class="heading"><span class="kicker" dir="ltr">'+kicker+'</span><h1>'+title+'</h1><p>'+desc+'</p></div>';
  }
  function plan() {
    const total=stats.completed.size;
    const tiles=names.slice(0,4).map((name,i)=>{
      const start=C.plus(period.start,i*7);
      return '<div class="week '+(i?'locked':'active')+'"><span>الأسبوع '+name+'</span><small>'+
        format(start)+' · '+(i?'مقفل':'متاح')+'</small></div>';
    }).join('');
    const trainingDays=['اليوم الأول','اليوم الثالث','اليوم الخامس'];
    const cards=drills.map((d,i)=>{
      const complete=stats.completed.has(d.key);
      return '<article class="drill"><div class="art"><img src="'+d.image+'" alt="'+d.name+'، رسم توضيحي من الخلف">'+
        '<b dir="ltr">0'+(i+1)+'</b>'+(complete?'<span class="tag">أُنجز</span>':'')+'</div>'+
        '<div class="copy"><div class="meta">'+trainingDays[Math.floor(i/2)]+' · '+d.type+' <span>'+d.dose+'</span></div><h3>'+d.name+'</h3>'+
        '<p>'+d.how+'</p><p class="tip"><strong>نصيحة '+coach+'</strong>'+d.tip+'</p>'+
        clickableLog(d.key,complete?'تسجيل محاولة أخرى':'تسجيل إنجازي')+'</div></article>';
    }).join('');
    return '<section class="hero"><div class="pitch"><span class="kicker" dir="ltr">TENNIS &nbsp; / &nbsp; ONLINE</span>'+
      '<h1>البرنامج الأونلاين</h1><p>شهر من التنس مع '+coach+'. من أوّل خطوة في البيت إلى إرسالٍ أدقّ في الملعب.</p>'+
      '<div class="row">'+action('training','تمارين الأسبوع ↓','button light')+
      '<a href="#test" class="subtle">اختبار المستوى</a></div>'+
      '<small>اشتراك شهري عن بُعد &nbsp; · &nbsp; السعر: يُعتمد من الكوتش</small></div>'+
      '<img src="'+photos+'kit-wide.webp" alt="حقيبة الملعب مع زجاجة ماء وموزة ومنشفة ومضرب"></section>'+
      '<section id="week" tabindex="-1">'+periodBar()+
      '<p class="print-week">'+periodLabel({start:period.start,end:C.plus(period.start,6)})+'</p><div class="weeks">'+tiles+'</div>'+
      '<p class="caption">الأسبوع الأول نموذج مجاني. في الاشتراك تفتح الملفات أسبوعًا بأسبوع. تبقى الأسابيع التالية مقفلة في هذه المعاينة.</p>'+
      '<div class="section-title"><div><span class="kicker" dir="ltr">01 &nbsp; / &nbsp; TRAINING</span><h2>أسبوعكِ الأول</h2></div>'+
      '<div class="meter"><span>'+digits(total)+' من ٦ تمارين</span><progress max="6" value="'+total+'" aria-label="إنجاز الأسبوع"></progress></div></div>'+
      '<p>نقترح ثلاثة أيام متباعدة. الأوّل للإحماء واللياقة، والثالث للكرة في البيت، والخامس للإرسال والمرونة في الملعب. لكلّ حصة إحماء لطيف ومساحة آمنة، ولكِ أن تستريحي متى احتجتِ.</p>'+
      '<div class="tools">'+action('print','طباعة ملف الأسبوع أو حفظه PDF','text')+'<a href="#journal">التقويم والسجلّ ←</a></div>'+
      '<div class="cards">'+cards+'</div></section>'+
      '<section class="cta"><div><h2>كيف سار تدريبكِ؟</h2><p>كل تمرين تسجّلينه هنا يضيف لمحة إلى تقريركِ الشهري.</p></div><a class="button light" href="#journal">تصفّحي سجلّكِ ←</a></section>';
  }
  function calendar() {
    const offset=new Date(period.start).getUTCDay();
    let cells='<span></span>'.repeat(offset);
    for(let i=0;i<period.length;i++) {
      const day=C.plus(period.start,i), done=stats.active.has(day);
      const active=day===dayFilter;
      const label=digits(Number(day.slice(-2)));
      const cls=(done?' done':'')+(day===C.today()?' today':'');
      cells+='<button type="button" data-action="day" data-key="'+day+'" class="day'+cls+'" aria-pressed="'+active+
        '" aria-label="'+format(day)+(done?'، يوم تدريب':'')+'" '+(day>C.today()?'disabled':'')+'>'+
        label+(i===0 || day.endsWith('-01')?'<small>'+format(day).split(' ')[1]+'</small>':'')+'</button>';
    }
    return '<section class="panel"><h2>تقويم الشهر</h2><div class="calendar">'+
      ['أحد','اثن','ثلا','أرب','خمي','جمع','سبت'].map(d=>'<b>'+d+'</b>').join('')+cells+
      '</div><p class="caption">الأخضر يوم تدريب، والإطار يحدّد اليوم. بلمسة على التاريخ يمكنكِ مراجعة الإنجاز أو إضافته.</p></section>';
  }
  function chart() {
    const bars=stats.weeks.map((w,i)=>{
      const future=w.start>C.today(), label=future?'—':digits(w.done);
      return '<div class="bar"><span>'+names[i]+'</span><div class="track"><span style="width:'+
        (w.done/7*100)+'%"></span></div><b>'+label+'</b></div>';
    }).join('');
    return '<section class="panel green"><span class="kicker" dir="ltr">WEEK BY WEEK</span><h2>التزامكِ عبر الأسابيع</h2>'+
      '<p>عدد أيام التدريب المسجّلة، حتى لو جمعتِ أكثر من تمرين في اليوم.</p><div class="chart">'+bars+'</div>'+
      '<small>كل شريط يمتدّ لسبعة أيام. الشرطة لفترة لم تبدأ بعد.'+(period.length>28?' الختام يشمل الأيام المتبقية بعد الأسبوع الرابع.':'')+'</small></section>';
  }
  function journal() {
    const items=stats.entries.filter(l=>!dayFilter || l.day===dayFilter).reverse().sort((a,b)=>b.day.localeCompare(a.day));
    const rows=items.map(l=>'<article class="log"><div><span class="meta">'+format(l.day)+' · شعوري '+digits(l.feel)+' من ٥</span>'+
      '<h3>'+nameOf(l.key)+'</h3><p dir="auto">'+escape(l.done)+'</p>'+(l.note?'<p class="caption" dir="auto">'+escape(l.note)+'</p>':'')+
      '</div><div>'+action('edit','تعديل','text',l.id)+action('remove','حذف','text',l.id)+'</div></article>').join('');
    return headline('02 &nbsp; / &nbsp; JOURNAL','سجلّ تقدّمكِ','لتمارين الخطة وتدريباتكِ الشخصيّة مكان هنا طوال الشهر.')+
      periodBar()+'<div class="duo">'+calendar()+chart()+'</div>'+
      '<section id="entries" tabindex="-1"><div class="section-title"><h2>'+(dayFilter?format(dayFilter):'من يوميّاتكِ')+'</h2>'+
      clickableLog('other','إضافة تمرين +')+'</div>'+(dayFilter?action('day','عرض الشهر كاملًا','text'):'')+
      (rows || '<p class="empty">لا توجد تمارين مسجّلة هنا بعد. يكفي سطر عن إنجازكِ، حتى لو كانت تجربة قصيرة.</p>')+'</section>';
  }
  function modal(title,body,submit,callback) {
    editor.innerHTML='<form method="dialog"><div class="section-title"><h2 id="dialog-heading">'+title+'</h2>'+
      '<button class="close" type="button" aria-label="إغلاق">×</button></div>'+body+
      '<p class="error" id="problem" role="alert"></p><div class="row"><button type="submit" class="button">'+submit+'</button>'+
      '<button class="text" type="button" data-cancel>إلغاء</button></div></form>';
    const form=editor.querySelector('form');
    editor.querySelectorAll('.close,[data-cancel]').forEach(b=>b.onclick=()=>editor.close());
    form.onsubmit=e=>{
      e.preventDefault();
      const msg=callback(new FormData(form));
      if (msg) { $('problem').textContent=msg; return; }
      editor.close();
      render();
      toast(temporary || damaged?'التغييرات مؤقتة في هذه الصفحة.':'تم تحديث سجلّكِ على هذا الجهاز.');
    };
    editor.showModal();
    editor.scrollTop=0;
  }
  const save = next => commit(next)?'':'تغيّرت البيانات في نافذة أخرى. نرجو إعادة تحميل الصفحة.';
  function dateField(min,max,day,label) {
    return '<label>'+label+'<input type="date" dir="ltr" required name="day" min="'+min+'" max="'+max+'" value="'+day+'"></label>';
  }
  function setStart() {
    if (state.logs.length || Object.keys(state.tests).length) return;
    const now=C.today();
    modal('بداية شهر التدريب','<p>يمكنكِ اختيار اليوم أو تاريخ سابق. تبدأ الدورة التالية في التاريخ المناظر من الشهر التالي. يتثبّت اختياركِ بعد أول حفظ لتمرين أو اختبار.</p>'+
      dateField(C.plus(now,-31),now,state.start,'أول يوم'),'اعتماد البداية',fd=>{
      const day=fd.get('day');
      if (!C.validDay(day) || day>now || C.indexAt(day,now)!==0) return 'نرجو اختيار تاريخ يشمل شهره اليوم الحالي.';
      dayFilter=''; selected=null;
      return save(C.fresh(day));
    });
  }
  function logEditor(key,existing) {
    const limit=period.end<C.today()?period.end:C.today();
    const l=existing || {day:(page==='journal' && dayFilter) || limit,key,done:'',note:'',feel:null};
    const options=[...C.drills,'other'].map(id=>'<option value="'+id+'" '+(id===l.key?'selected':'')+'>'+nameOf(id)+'</option>').join('');
    const scale=[1,2,3,4,5].map(n=>'<label><input type="radio" name="feel" required value="'+n+'" '+(n===l.feel?'checked':'')+'><span>'+digits(n)+'</span></label>').join('');
    modal(existing?'تعديل التمرين':'لحظة بعد التمرين',
      '<div class="fields"><label>التمرين<select name="key">'+options+'</select></label>'+dateField(period.start,limit,l.day,'تاريخ التمرين')+'</div>'+
      '<label>ماذا أنجزتِ؟<textarea name="done" rows="2" maxlength="180" required placeholder="مثلاً، نجحتُ في أربع رميات متتالية.">'+escape(l.done)+'</textarea></label>'+
      '<fieldset><legend>كيف كان شعوركِ بعد التمرين؟</legend><div class="scale">'+scale+'</div><div class="ends"><small>١ · متعبة</small><small>٥ · مفعمة بالطاقة</small></div></fieldset>'+
      '<label>ملاحظة لكِ (اختياريّة)<textarea name="note" rows="2" maxlength="320" placeholder="ما الذي تودّين تجربته في المرّة المقبلة؟">'+escape(l.note)+'</textarea></label>',
      'حفظ التمرين',fd=>{
        const item={id:existing?existing.id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),
          day:fd.get('day'),key:fd.get('key'),feel:C.parseNumber(fd.get('feel'),5),done:fd.get('done').trim(),note:fd.get('note').trim()};
        if (!C.isLog(item) || item.day<period.start || item.day>limit) return 'نرجو كتابة إنجازكِ واختيار شعوركِ وتاريخ ضمن الشهر حتى اليوم.';
        const logs=existing?state.logs.map(x=>x.id===item.id?item:x):state.logs.concat(item);
        const msg=save({...state,logs});
        if (!msg && dayFilter) dayFilter=item.day;
        return msg;
      });
  }
  function changeLog(id,remove) {
    const item=state.logs.find(l=>l.id===id);
    if (!item) return;
    if (!remove) return logEditor(item.key,item);
    modal('حذف التمرين؟','<p>سيُحذف تسجيل '+nameOf(item.key)+' ليوم '+format(item.day)+' من سجلّكِ وتقريركِ.</p>',
      'تأكيد الحذف',()=>save({...state,logs:state.logs.filter(l=>l.id!==id)}));
  }
  function clearAll() {
    modal('مسح بيانات البرنامج؟','<p>يشمل ذلك كلّ شهور البرنامج وتمارينكِ واختباراتكِ في هذا المتصفّح. لا يمكن استرجاعها بعد المسح.</p>',
      'مسح كل الشهور',()=>{
        try {
          if (localStorage.getItem(KEY)!==lastSaved) return 'تغيّر السجلّ في نافذة أخرى. نرجو إعادة تحميل الصفحة قبل المسح.';
          localStorage.removeItem(KEY);
        } catch (_) {
          if (!temporary) return 'لم يسمح المتصفّح بمسح البيانات.';
          state=C.fresh(C.today()); selected=null; dayFilter='';
          warn('مُسحت المدخلات المؤقتة فقط. تعذّر الوصول إلى تخزين المتصفّح.');
          return;
        }
        state=C.fresh(C.today()); lastSaved=null; selected=null; dayFilter=''; damaged=false; temporary=false; warn('');
      });
  }
  const band = v => '<bdi dir="ltr">'+digits(v.toFixed(1))+'</bdi>';
  function comparison() {
    if (!tests.before) return '<p class="empty">عند حفظ اختبار البداية سيظهر مستواكِ هنا، ومع اختبار الختام ستظهر المقارنة.</p>';
    const a=C.assess(tests.before.answers);
    const b=tests.after && C.assess(tests.after.answers);
    const delta=b?b.total-a.total:0;
    const side=(s,t,title)=>'<div><small>'+title+(t?' · '+format(t.day):'')+'</small><strong>'+(s?band(s.level):'—')+'</strong>'+
      '<span>'+(s?digits(s.total)+' من ٢١':'بانتظار الاختبار')+'</span></div>';
    const rows=C.skills.map(([key,name],i)=>{
      const raw=t=>key==='ready'?digits(t.answers[key])+' من ٣':digits(t.answers[key])+(key==='rally'?'':' من ١٠');
      return '<tr><th scope="row">'+name+'</th><td>'+raw(tests.before)+'</td><td>'+(b?raw(tests.after):'—')+'</td></tr>';
    }).join('');
    return '<div class="scores">'+side(a,tests.before,'البداية')+side(b,tests.after,'الختام')+'</div>'+
      (b?'<p class="change">'+(delta===0?'مجموع النقاط ثابت.':(delta>0?'ارتفع':'انخفض')+' مجموع النقاط بمقدار '+digits(Math.abs(delta))+'.')+
      ' راجعي كل مهارة لتختاري هدفكِ المقبل.</p>':'')+
      '<table><caption>نتائج المحاولات</caption><thead><tr><th>المهارة</th><th>البداية</th><th>الختام</th></tr></thead><tbody>'+
      rows+'<tr><th scope="row">القوانين · منفصلة</th><td>'+digits(a.rules)+' من ٣</td><td>'+(b?digits(b.rules)+' من ٣':'—')+'</td></tr></tbody></table>';
  }
  const instructions=[
    'كيف تصفين وقفتكِ والقبضة المناسبة للضربة؟',
    'كم مرّة أبقيتِ الكرة ترتدّ على أوتار المضرب من ١٠؟',
    'من ١٠ ضربات أماميّة، كم كرة وصلت إلى هدفكِ؟',
    'من ١٠ ضربات خلفيّة، كم كرة وصلت إلى الهدف نفسه؟',
    'عدد الضربات المتتالية مع شريكة في الملعب الصغير قبل أن تنقطع السلسلة.',
    'من قرب الشبكة، كم كرة طائرة من ١٠ وصلت إلى هدفكِ؟',
    '٥ محاولات من كلّ جهة. كم إرسالًا من ١٠ دخل المربّع القطري الصحيح؟'
  ];
  function scoringGuide() {
    return '<details class="guide"><summary>كيف يُحسب مستواي؟</summary><p>لكل مهارة من ٠ إلى ٣ نقاط. في التقييم الذاتي نستخدم سلم المهارات السبع مع تكييف عدد المحاولات إلى عشر.</p>'+
      '<ul><li>الاستعداد من ٠ إلى ٣ بحسب الوصف الذي تختارينه.</li><li>التحكّم والأماميّة والخلفيّة والطائرة، نقطة عند ٣ واثنتان عند ٦ وثلاث عند ٩.</li>'+
      '<li>التبادل عند ٣ و٦ و١٠ ضربات. الإرسال عند ٢ و٦ و٨ إصابات. ما دون العتبة الأولى يساوي صفرًا.</li></ul>'+
      '<p>٠–٥ = ١٫٠ &nbsp; · &nbsp; ٦–٩ = ١٫٥ &nbsp; · &nbsp; ١٠–١٣ = ٢٫٠ &nbsp; · &nbsp; ١٤–١٧ = ٢٫٥ &nbsp; · &nbsp; ١٨–٢١ = ٣٫٠</p>'+
      '<p>النتيجة تقدير للتدريب الذاتي. لأسئلة القوانين درجة مستقلة من ٣، ولا تزيد المجموع عن ٢١.</p></details>';
  }
  function assessPage() {
    const available=C.today()>=period.retest;
    const recent=tests.after || tests.before;
    let next='يُتاح اختبار الختام من '+format(period.retest)+' إلى '+format(period.end)+'.';
    if (available) next=tests.before?'يمكنكِ تسجيل قياس الختام في يومٍ يلي قياس البداية.':'إذا قستِ مهاراتكِ سابقًا، يمكنكِ تدوينها بتاريخها قبل اختبار الختام.';
    let feedback='';
    if (recent) {
      const result=C.assess(recent.answers);
      const weak=result.points.indexOf(Math.min(...result.points));
      feedback='<section class="panel advice"><h3>من آخر اختبار لكِ</h3><p>'+
        (result.total===21?'ثبات جميل في المهارات السبع. يمكنكِ اختيار هدف أدقّ في المرة المقبلة.':'نقترح أن تخصّصي وقتًا لمهارة «'+C.skills[weak][1]+'» في تدريبكِ المقبل.')+
        '</p><details><summary>مراجعة القوانين · '+digits(result.rules)+' من ٣</summary>'+
        C.questions.map(([q,,correct,why],i)=>'<p><strong>'+(recent.answers['rule'+i]===correct?'إجابة صحيحة':'للمراجعة')+' · '+q+'</strong><br>'+why+'</p>').join('')+
        '<a target="_blank" rel="noopener noreferrer" href="https://www.itftennis.com/media/7221/2026-rules-of-tennis-english.pdf">قواعد التنس · المواد ١٢ و١٧ و٢٤ ↗</a></details></section>';
    }
    return headline('03 &nbsp; / &nbsp; SELF CHECK','اختبار المستوى','سبع مهارات ومجموع من ٢١ نقطة. للمقارنة، يُفضّل أن يبقى الهدف والمسافة وطريقة تغذية الكرة كما هي في الاختبارين.')+
      periodBar()+'<div class="duo"><section class="panel"><h2>قياسان في الشهر</h2><p>'+next+'</p><div class="row">'+
      action('assess',tests.before?'تعديل البداية':'اختبار البداية','button','before')+
      (available && tests.before && tests.before.day<period.end && tests.before.day<C.today()?
        action('assess',tests.after?'تعديل الختام':'اختبار الختام','button pine','after'):
        '<button class="button" disabled>اختبار الختام</button>')+'</div>'+scoringGuide()+'</section>'+
      '<section class="panel"><h2>بين البداية والختام</h2>'+comparison()+'</section></div>'+feedback;
  }
  function radio(name,choices,answer) {
    return '<div class="choices">'+choices.map((v,i)=>'<label><input required type="radio" name="'+name+'" value="'+i+'" '+
      (answer===i?'checked':'')+'><span>'+v+'</span></label>').join('')+'</div>';
  }
  function testEditor(phase) {
    const before=phase==='before', prev=tests[phase], values=prev?prev.answers:{};
    const min=before?period.start:(!tests.before?'':(tests.before.day>=period.retest?C.plus(tests.before.day,1):period.retest));
    const latest=before && tests.after?C.plus(tests.after.day,-1):period.end;
    const max=latest>C.today()?C.today():latest;
    if (!min || min>max) return;
    const controls=C.skills.map(([id,name],i)=>{
      const start='<strong>'+digits(i+1)+' · '+name+'</strong><small>'+instructions[i]+'</small>';
      if (id==='ready') return '<fieldset><legend>'+start+'</legend>'+radio(id,['أتعرّف عليهما','أحتاج تذكيرًا','صحيحتان غالبًا','ثابتتان'],values[id])+'</fieldset>';
      return '<label class="skill"><span>'+start+'</span><input type="text" inputmode="numeric" dir="ltr" required maxlength="4" name="'+id+
        '" placeholder="'+(id==='rally'?'عدد':'٠–١٠')+'" value="'+(values[id]===undefined?'':digits(values[id]))+'"></label>';
    }).join('');
    const quiz=C.questions.map(([q,options],i)=>'<fieldset><legend>'+q+'</legend>'+radio('rule'+i,options,values['rule'+i])+'</fieldset>').join('');
    modal(before?'اختبار البداية':'اختبار الختام',dateField(min,max,prev?prev.day:max,'يوم القياس')+
      '<p class="caption">الصفر نتيجة صحيحة. إذا لم تجرّبي مهارة بعد، يمكنكِ العودة بعد إكمالها.</p>'+controls+
      '<h3>القوانين · خارج مجموع المهارات</h3>'+quiz,'حفظ النتيجة',fd=>{
        const day=fd.get('day'),answers={};
        for (const [id,name,limit] of C.skills) {
          const n=C.parseNumber(fd.get(id),limit);
          if (n===null) {
            editor.querySelector('[name="'+id+'"]').focus();
            return 'نرجو إدخال عدد صحيح من ٠ إلى '+digits(limit)+' في «'+name+'».';
          }
          answers[id]=n;
        }
        C.questions.forEach((q,i)=>{ answers['rule'+i]=C.parseNumber(fd.get('rule'+i),1); });
        if (!C.assess(answers) || !C.canAssess(period,phase,day,C.today(),tests)) return 'نرجو مراجعة التاريخ وإكمال الإجابات.';
        return save({...state,tests:{...state.tests,[period.start]:{...tests,[phase]:{day,answers}}}});
      });
  }
  function fuel() {
    return '<section class="hero fuel"><div class="pitch"><span class="kicker" dir="ltr">04 &nbsp; / &nbsp; COURT FUEL</span>'+
      '<h1>طاقة للملعب</h1><p>اختيارات بسيطة ترافقكِ من تجهيز الحقيبة إلى آخر تبادل، بما يناسب شهيّتكِ وراحتكِ.</p></div>'+
      '<img src="'+photos+'fuel-wide.webp" alt="ماء وموز وعنب ومنشفة للملعب"></section>'+
      '<p class="disclaimer">إرشادات عامة؛ للخطة الخاصة أو أي حالة صحية راجعي أخصائية تغذية</p>'+
      '<div class="fuel-grid"><article class="panel"><span class="kicker" dir="ltr">01 &nbsp; / &nbsp; BEFORE</span>'+
      '<h2>قبل التمرين</h2><p>بعض الماء مع وجبتكِ يهيّئكِ للحركة. عندما يتّسع الوقت، قد يناسبكِ شوفان باللبن والموز، أو خبز بالبيض والخيار. إذا اقترب وقت اللعب، فثمرة فاكهة مألوفة خيار خفيف.</p></article>'+
      '<article class="panel green"><span class="kicker" dir="ltr">02 &nbsp; / &nbsp; DURING</span><h2>بين التبادلات</h2><p>وجود قارورة الماء بقربكِ يُسهّل أخذ رشفات منتظمة في الاستراحات. تختلف حاجتكِ إلى السوائل مع حرارة الجو وطول اللعب ومقدار التعرّق.</p></article>'+
      '<article class="panel"><span class="kicker" dir="ltr">03 &nbsp; / &nbsp; AFTER</span><h2>بعد التمرين</h2><p>يساعد الماء على تعويض السوائل. وجبة تجمع مصدرًا للكربوهيدرات مع البروتين والخضار تدعم استعادة الطاقة والتعافي، مثل أرز مع دجاج وسلطة، أو خبز مع حمّص وخضار.</p></article></div>'+
      '<section class="panel advice"><h2>وجبات خفيفة في حقيبتكِ</h2><p>تمر أو موز أو شرائح يوسفي خيارات سهلة في استراحة أطول. وبعد اللعب، قد تستمتعين بلبن بارد مع فاكهة أو شطيرة جبن.</p>'+
      '<a class="source" href="https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/nutrition-basics/food-as-fuel-before-during-and-after-workouts" rel="noopener noreferrer" target="_blank">للقراءة · جمعية القلب الأمريكية ↗</a></section>';
  }
  function report() {
    const final=C.today()>=period.end;
    const incoming=C.today()<period.retest;
    const metric=(title,value)=>'<div><strong>'+value+'</strong><span>'+title+'</span></div>';
    const insight=stats.completed.size===6?'أنجزتِ تمارين العيّنة الستة. أيّها تحبّين تكراره في الشهر المقبل؟':
      (stats.entries.length?'تتقدّمين بما يناسبكِ. يمكنكِ تكرار تمرين تحبّينه أو اختيار بطاقة جديدة.':'عند تدوين تمرينكِ الأوّل يظهر أثره في الرسم والتقرير.');
    return headline('05 &nbsp; / &nbsp; MONTHLY REVIEW','تقريركِ الشهري',
      final?'اكتمل شهر التدريب. هنا ملخّص ما سجّلتِه خلاله.':'هذه معاينة تتحدّث مع كلّ تسجيل. يكتمل التقرير يوم '+format(period.end)+'.')+
      periodBar()+'<section class="metrics">'+metric('أيام التدريب',digits(stats.active.size))+
      metric('تمارين مسجّلة',digits(stats.entries.length))+metric('إنجاز العيّنة',digits(stats.percent)+'٪')+
      metric('متوسّط الشعور من ٥',stats.mood===null?'—':digits(stats.mood.toFixed(1)))+'</section>'+
      '<p class="caption">إنجاز العيّنة يُحسب من التمارين الستة المختلفة في ملف الأسبوع الأول. لا تدخل الأسابيع المقفلة في النسبة.</p>'+
      '<div class="duo"><div>'+chart()+'<p class="insight">'+insight+'</p></div>'+
      '<section class="panel"><h2>تطوّر مهاراتكِ</h2>'+comparison()+
      (tests.after?'':'<a class="text" href="#test">'+(tests.before && incoming?'مراجعة الاختبار':'إلى اختبار المستوى')+' ←</a>')+'</section></div>'+
      '<div class="tools">'+action('print','طباعة التقرير أو حفظه PDF','text')+'</div>'+
      '<section class="cta"><div><h2>موعد للمتابعة</h2><p>نجهّز رسالة قصيرة إلى '+coach+' من دون إرفاق التقرير أو الملاحظات. تختارين بنفسكِ متى ترسلينها.</p></div>'+
      action('follow','طلب متابعة شهرية ↖','button light')+'</section>';
  }
  function follow() {
    const message='مرحبًا Coach Jewel، أرغب في تنسيق متابعة شهرية للبرنامج الأونلاين لمراجعة تقدّمي وتحديد هدفي المقبل. ما المواعيد المناسبة لكِ؟';
    editor.innerHTML='<h2 id="dialog-heading">معاينة رسالة المتابعة</h2><p>'+message+'</p>'+
      '<p class="caption">يفتح الرابط محادثة واتساب بالمسوّدة فقط. لا يُرسل شيء تلقائيًا.</p>'+
      '<div class="row"><a class="button" id="whatsapp" rel="noopener noreferrer" target="_blank" href="'+
      slotEngine.whatsapp(jewelSlots,message)+'">فتح واتساب ↖</a><button type="button" class="text">إغلاق</button></div>';
    editor.querySelector('button').onclick=()=>editor.close();
    editor.showModal();
  }
  function render() {
    if (renderedDay !== C.today()) dayFilter='';
    renderedDay=C.today();
    refresh();
    const id=location.hash.slice(1);
    page=Object.prototype.hasOwnProperty.call(titles,id)?id:'plan';
    document.title=titles[page]+' | البرنامج الأونلاين · Coach Jewel';
    main.dataset.page=page;
    document.querySelectorAll('nav a').forEach(link=>{
      if (link.hash==='#'+page) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    main.innerHTML=({plan,journal,test:assessPage,fuel,report})[page]();
  }
  function jump(id) {
    $(id).focus({preventScroll:true});
    $(id).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');
    if (!el) return;
    const key=el.dataset.key;
    switch(el.dataset.action) {
      case 'training': jump('week'); break;
      case 'day':
        dayFilter=dayFilter===key?'':key; render(); jump('entries'); break;
      case 'log': logEditor(key); break;
      case 'remove': changeLog(key,true); break;
      case 'edit': changeLog(key,false); break;
      case 'start': setStart(); break;
      case 'clear': clearAll(); break;
      case 'assess': testEditor(key); break;
      case 'follow': follow(); break;
      case 'older': case 'newer':
        selected=Math.max(0,(selected===null?currentIndex():selected)+(el.dataset.action==='older'?-1:1));
        dayFilter=''; render(); break;
      case 'print': window.print(); break;
    }
  });
  document.querySelector('.skip').addEventListener('click',e=>{ e.preventDefault(); jump('content'); });
  window.addEventListener('hashchange',()=>{
    if (editor.open) editor.close();
    dayFilter=''; render(); window.scrollTo(0,0); main.focus({preventScroll:true});
  });
  window.addEventListener('storage',e=>{
    if (e.key!==KEY && e.key!==null) return;
    warn('تغيّر السجلّ في نافذة أخرى. نرجو إعادة تحميل الصفحة لرؤية آخر نسخة قبل أي تعديل.');
  });
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && !editor.open && renderedDay!==C.today()) render();
  });
  load();
  if(state.start>C.today()) warn('تاريخ البداية بعد تاريخ اليوم في جهازكِ. يُرجى مراجعة تاريخ الجهاز.');
  render();
})();

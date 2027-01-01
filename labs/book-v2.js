(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!window.jewelPlans) return;
  const cfg = jewelSlots, params = new URLSearchParams(location.search);
  $("transfer").textContent=cfg.contact;
  $("scheduleDesc").textContent=cfg.description;
  const base = {id:'single', name:'حصة واحدة',label:'حضوري'};
  const rates = {1:150,2:200,3:250,4:300}; // unchanged single-lesson tariff from book.html
  const dayFormat = new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{timeZone:cfg.zone,weekday:'long',day:'numeric',month:'long'});
  const timeFormat = new Intl.DateTimeFormat('ar-SA',{timeZone:cfg.zone,hour:'numeric',minute:'2-digit',hour12:true});
  const times = t => timeFormat.format(t.startMs)+' – '+timeFormat.format(t.endMs);
  const words = {booked:'محجوز',late:'انتهت مهلة الإيصال',past:'انتهى'};
  let id = '', selectedText = '', currentPlan;
  function clearMessage(){
    $('ready').hidden = true;
    $('send').removeAttribute('href');
    $('message').textContent = $('feedback').textContent = '';
  }
  function options(preferred){
    const list = [base,...jewelPlans.filter(p=>p[$('sport').value])];
    $('plan').textContent='';
    list.forEach(p=>$('plan').add(new Option(p.name+' · '+p.label,p.id)));
    if(list.some(p=>p.id===preferred)) $('plan').value=preferred;
    configure();
  }
  function configure(){
    currentPlan=[base,...jewelPlans].find(p=>p.id===$('plan').value);
    const home=currentPlan.id==='home',family=currentPlan.id==='family';
    $('times').hidden=$('countLabel').hidden=home;
    $('policy').hidden=home;
    if(home||family) $('count').value=family?'2':'1';
    $('count').disabled=family||home;
    $('service').textContent=home?'استفسار عن منتج رقمي مدفوع مستقل، من دون موعد أو دفع هنا.':family?'حصة للأم وابنتها. تحدّد الكوتش ملاءمة الحصة قبل التأكيد.':(currentPlan.id==='single'||currentPlan.id==='trial')?'تختارين موعدًا لحصة واحدة.':'تخصّ الباقات موعد الحصة الأولى فقط، ثم تُنسَّق المواعيد المتبقية.';
    $('caption').textContent=home?'استفسار رقمي':'ملخّص الطلب';
    if(home) { id='';selectedText=''; }
    amount();
    draw();
  }
  function amount(){
    const fixed=currentPlan.id==='single';
    $('amount').readOnly=fixed;
    $('amount').value=fixed?rates[$('count').value]:'';
    $('amountHint').textContent=fixed?'· للمجموعة كاملة':'· اختياري بعد الاعتماد';
    summary();
  }
  function summary(){
    clearMessage();
    const home=currentPlan.id==='home';
    const lines=[ $('sport').selectedOptions[0].textContent+' · '+currentPlan.name+' · '+currentPlan.label ];
    if(!home){
      lines.push('عدد اللاعبات '+$('count').value);
      lines.push(id?selectedText:'بانتظار اختيار الموعد');
    }
    const price=$('amount').value;
    lines.push(price && $('amount').validity.valid?(currentPlan.id==='single'?'المبلغ ':'المبلغ المذكور للمراجعة ')+Number(price).toLocaleString('ar-SA')+' ر.س':'السعر: يُعتمد من الكوتش');
    $('summary').textContent=lines.join('\n');
  }
  function draw(){
    const box=$('days');
    if(id&&!slotEngine.valid(cfg,id)){
      id='';selectedText='';summary();
      $('feedback').textContent='انتهت إتاحة الموعد. يسعدنا اختيار وقت آخر معكِ.';
    }
    const focused=document.activeElement.dataset.slot;
    box.textContent='';
    for(const day of slotEngine.calendar(cfg)){
      const row=document.createElement('div'), group=document.createElement('div'), title=document.createElement('b');
      title.textContent=dayFormat.format(day.slots[0].startMs);
      row.className='date';row.append(title,group);
      for(const t of day.slots){
        const b=document.createElement('button');
        b.type='button';b.dataset.slot=t.id;
        b.disabled=t.status!=='available';
        b.textContent=times(t)+(b.disabled?' · '+words[t.status]:'');
        b.setAttribute('aria-label',title.textContent+' '+b.textContent);
        b.setAttribute('aria-pressed',String(t.id===id));
        b.onclick=()=>{
          if(!slotEngine.valid(cfg,t.id)){draw();return;}
          id=t.id;selectedText=title.textContent+'، '+times(t)+' بتوقيت الرياض';
          box.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(b===item)));
          summary();
        };
        group.append(b);
      }
      box.append(row);
    }
    if(focused){const back=box.querySelector('[data-slot="'+focused+'"]');if(back) back.focus({preventScroll:true});}
  }
  $('sport').value=params.get('sport')==='badminton'?'badminton':'tennis';
  options(params.get('plan'));
  $('sport').onchange=()=>options($('plan').value);
  $('plan').onchange=configure;
  $('count').onchange=amount;
  $('amount').oninput=summary;
  $('request').onsubmit=e=>{
    e.preventDefault();
    const home=currentPlan.id==='home';
    if(!home&&!slotEngine.valid(cfg,id)){
      draw();$('feedback').textContent='نحتاج موعدًا متاحًا لإعداد رسالتكِ.';
      const next=$('days').querySelector('button:enabled');if(next) next.focus();return;
    }
    summary();
    const price=$('amount').value;
    const lines=['السلام عليكم كوتش جويل،',home?'أودّ الاستفسار عن البرنامج الرقمي.':'أودّ طلب موعد مبدئي.',$('summary').textContent];
    if(!price) lines.push('ما المبلغ المعتمد لهذا الخيار؟');
    if(!home) lines.push('بعد موافقتكِ على الموعد والمبلغ سأرسل إيصال التحويل عبر STC Pay أو برق إلى '+cfg.contact+' قبل الحصة بيوم أو قبلها بثلاث ساعات على الأقل.','بانتظار تأكيدكِ للموعد.');
    $('message').textContent=lines.join('\n');
    $('send').href=slotEngine.whatsapp(cfg,lines.join('\n'));
    $('ready').hidden=false;
    $('send').focus();
  };
  $('send').onclick=e=>{
    if(currentPlan.id!=='home'&&!slotEngine.valid(cfg,id)){e.preventDefault();draw();}
  };
  $('request').hidden=false;
  setInterval(draw,60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw();});
})();

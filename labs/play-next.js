(() => {
  const $=id=>document.getElementById(id);
  const goals={trial:'أودّ معرفة مستواي',four:'أبحث عن بداية قصيرة',six:'أودّ تثبيت مهارة',eight:'أريد الاستعداد لمباراة',month:'تناسبني متابعة أسبوعية',family:'أرغب في حصة للأم وابنتها',home:'أفضّل تدريبًا منزليًا مستقلًا'};
  const tries=[];
  const arabic=n=>n.toLocaleString('ar-SA');
  function renderScore(){
    const good=tries.filter(Boolean).length,done=tries.length===5;
    $('dots').textContent='';
    for(let i=0;i<5;i++){
      const dot=document.createElement('span');
      dot.className=i>=tries.length?'':tries[i]?'yes':'no';
      dot.textContent=i>=tries.length?arabic(i+1):tries[i]?'✓':'×';
      $('dots').append(dot);
    }
    $('score').textContent=done?'نتيجتكِ '+arabic(good)+' من ٥. يمكنكِ تكرار الجولة ومقارنة النتيجتين.':'المحاولة '+arabic(tries.length+1)+' من ٥ · الناجحة حتى الآن '+arabic(good);
    $('hit').disabled=$('miss').disabled=done;
    $('undo').disabled=$('reset').disabled=!tries.length;
  }
  function selectPlan(){
    const id=$('goal').value,sport=$('sport').value;
    const plan=window.jewelPlans.find(x=>x.id===id&&x[sport]);
    if(!plan) return;
    $('title').textContent=plan.name+' · '+plan.label;
    $('reason').textContent=plan.goal;
    $('includes').textContent=plan.extras;
    $('request').href='book-v2.html?plan='+plan.id+'&sport='+sport;
    $('request').textContent=id==='home'?'الاستفسار عن البرنامج ↖':'طلب موعد ↖';
  }
  function switchSport(){
    const sport=$('sport').value, tennis=sport==='tennis';
    const before=$('goal').value;
    $('goal').textContent='';
    Object.entries(goals).forEach(([id,label])=>{
      if(window.jewelPlans.some(p=>p.id===id&&p[sport])) $('goal').add(new Option(label,id));
    });
    if(Array.from($('goal').options).some(o=>o.value===before)) $('goal').value=before;
    $('photo').src=tennis?'../assets/jewel-club/photos/golden-hour.webp':'../assets/jewel-club/shuttle.webp';
    $('challenge').textContent=tennis?'خمس رميات بلا مضرب':'خمس محاولات للإرسال القصير';
    $('how').textContent=tennis?'في مساحة خالية، هل عادت الكرة إلى كفّكِ الممدودة من دون خطوة؟ سجّلي كل محاولة.':'في ملعب الريشة، اختاري مساحة داخل مربع الإرسال القطري. هل هبطت الريشة فيها؟ سجّلي كل محاولة.';
    $('guide').hidden=!tennis;
    const base=location.protocol==='https:'?location.href:'https://jeweleplays.github.io/jewelplays/labs/play-next.html';
    const link=new URL('book-v2.html',base);
    link.searchParams.set('sport',sport);
    $('note').value='ودّك نجرّب حصة '+(tennis?'تنس':'ريشة طائرة')+' معًا؟ نختار موعدًا يناسبنا ونحدّد عدد اللاعبات في الطلب، والكوتش تؤكّد لنا الموعد.\n'+link.href;
    $('status').textContent='';
    tries.length=0;renderScore();selectPlan();
  }
  $('sport').onchange=switchSport;
  $('goal').onchange=selectPlan;
  ['hit','miss'].forEach(id=>$(id).onclick=()=>{if(tries.length<5) tries.push(id==='hit');renderScore();});
  $('undo').onclick=()=>{tries.pop();renderScore();};
  $('reset').onclick=()=>{tries.length=0;renderScore();};
  $('copy').onclick=async()=>{
    const draft=$('note').value;
    try{
      await navigator.clipboard.writeText(draft);
      if(draft===$('note').value) $('status').textContent='نُسخت الدعوة. يمكنكِ الآن مشاركتها بنفسكِ.';
    }catch{
      $('note').focus();$('note').select();
      $('status').textContent='النص محدّد وجاهز للنسخ من جهازكِ.';
    }
  };
  switchSport();
})();

'use strict';
const GearData=(()=>{
  const pair=(ar,en)=>[ar,en];
  const part=(ar,en,a,b)=>[pair(ar,en),pair(a,b)];
  const row=(ar,en,value)=>[pair(ar,en),value];
  const size=(unit,a,b,c,d)=>[
    row('أقصى طول','Max. length','≤ '+a+' '+unit),
    row('أقصى عرض','Max. width','≤ '+b+' '+unit),
    row('سطح الأوتار','String bed','≤ '+c+' × '+d+' '+unit)
  ];
  const itf='https://www.itftennis.com/media/7221/2026-rules-of-tennis-english.pdf';
  const bwf='https://badminton.dk/wp-content/uploads/2025/11/Section-4.1-Laws-of-Badminton-26-April-2025-V5.0-1-.pdf';
  const grip=part('لفافة المسك','Grip wrap','تلتفّ حلزونيًّا حول المقبض. عندما يصبح ملمسها زلقًا، قد يحين وقت استبدالها.','A spiral wrap improves traction. If the surface gets slippery, it may be time for a fresh wrap.');
  const cap=part('غطاء النهاية','Butt cap','تغلق هذه القطعة طرف المقبض، وتساعد الحافة البارزة على تثبيت اليد.','This piece closes the handle. Its flared edge helps keep your hand in place.');
  const tools=[
    {name:pair('كرة التنس','Tennis ball'),sport:'TENNIS',caption:pair('كرة مضغوطة من النوع الثاني','Type 2 · Pressurised ball'),open:.69,
      guide:pair('يمكنكِ جمع النصفين لملاحظة مسار الدرز، ثم إبعادهما لرؤية جدار النواة.','Bring the halves together to trace the seam. Pull them apart to see the wall of the core.'),
      parts:[
        part('غطاء اللباد','Felt','سطح من ألياف دقيقة يؤثّر في مقاومة الهواء ودوران الكرة. التقسيم هنا مقطع تعليمي.','Fine fibres affect drag and spin. The straight cut here is an inspection section.'),
        part('خط الدرز','Seam','يلتقي جزآ اللباد على طول هذا الخط المنحني المتصل، من دون غرز خياطة.','Two pieces of felt meet along this uninterrupted curve. The seam has no stitches.'),
        part('النواة المطاطية','Rubber core','تُظهر حافة المقطع سماكة جدار المطاط حول التجويف. ينضغط الجدار عند الارتطام ويعود لشكله.','The cut edge shows the thickness of the hollow rubber wall. It deforms on impact and springs back.'),
        part('الهواء المضغوط','Pressurised air','اللون يوضّح حيّز الهواء داخل الكرة. كلما فقدت الكرة المضغوطة ضغطها، انخفض ارتدادها عادةً.','The colour marks the air pocket. As a pressurised ball loses pressure, its bounce usually drops.')
      ],
      specs:[row('القطر','Diameter','6.54–6.86 cm'),row('الكتلة','Mass','56.0–59.4 g'),row('الارتداد','Rebound','135–147 cm')],
      note:pair('للنوع الثاني عند إسقاط الكرة من ارتفاع 254 سم على سطح الاختبار.','Type 2, dropped from 254 cm onto the test surface.'),
      refs:[['ITF · I',itf+'#page=22'],['ITF · 254 cm','https://www.itftennis.com/media/2100/balls-ball-approval-tests.pdf#page=5']]},
    {name:pair('الريشة','Shuttlecock'),sport:'BADMINTON',caption:pair('ريشة طبيعية بقاعدة فلّين','Feather shuttle · Cork base'),open:.85,
      guide:pair('تأمّلي كيف تتّسع دائرة الريش بعيدًا عن القاعدة، وكيف يحافظ الخيطان على تباعد الأعواد.','Notice how the skirt flares away from the base and how the two bindings space the shafts.'),
      parts:[
        part('الريش','Feathers','في هذا النموذج ١٦ ريشة إوز متراكبة. يُقاس طول كل ريشة من طرفها إلى أعلى القاعدة.','This model has 16 overlapping goose feathers. Each is measured from its tip to the top of the base.'),
        part('خيطا التثبيت','Bindings','يمرّ خيطان حول الأعواد لتثبيتها معًا. هذا مثال على الربط المسموح به.','Two rows of binding tie the shafts together, one example of an allowed fastening.'),
        part('الغطاء الجلدي','Leather cover','كسوة بيضاء رقيقة تحمي الفلّين عند ملامسة الأوتار.','A thin white covering protects the cork as it meets the strings.'),
        part('رأس الفلّين','Cork base','الطرف المستدير هو نقطة التلامس مع الأوتار. تتوزّع الأعواد في دائرة على الوجه المسطّح.','The rounded end meets the strings. The feather shafts form a circle on the flat end.')
      ],
      specs:[row('عدد الريش','Feathers','16'),row('الكتلة','Mass','4.74–5.50 g'),row('طول الريش','Feather length','62–70 mm'),row('قطر القاعدة','Base diameter','25–28 mm')],
      note:pair('تشكّل أطراف الريش دائرة قطرها 58–68 مم.','Feather tips form a circle 58–68 mm in diameter.'),
      refs:[['BWF · 2.2',bwf+'#page=2']]},
    {name:pair('مضرب التنس','Tennis racket'),sport:'TENNIS',caption:pair('رأس بيضاوي ونمط أوتار ١٦ × ١٩','Oval head · 16 × 19 pattern'),open:.91,
      guide:pair('عند جمع الأجزاء، ستلاحظين كيف يلتقي ذراعا العنق بالمقبض، وتبقى بينهما فتحة مثلّثة.','Close the view to see both arms meet at the handle, leaving an open triangle.'),
      parts:[
        part('إطار الرأس','Hoop','يحمل الإطار الأوتار. مساحة الفتحة في هذا المثال نحو ٦٥٠ سم².','The hoop supports the strings. This example has an opening of about 650 cm².'),
        part('واقي الإطار','Bumper','شريط على أعلى الرأس يحمي سطح الإطار من الاحتكاك بأرض الملعب.','The bumper protects the top of the frame when it brushes the court.'),
        part('الأوتار','Strings','يمتدّ ١٦ وترًا طوليًا و١٩ عرضيًا في هذا النموذج. تختلف الأنماط بين المضارب.','This pattern has 16 mains and 19 crosses. Other rackets can have different patterns.'),
        part('مخمّد الاهتزاز','Dampener','قطعة اختيارية أسفل آخر وتر عرضي، خارج نمط الأوتار المتقاطعة، تخفّف رنين الأوتار.','An optional insert below the last cross, outside the crossed string pattern, softens the ping.'),
        part('العنق المفتوح','Open throat','ذراعان تصلان جانبي الرأس بالمقبض. تظهر الفتحة المثلّثة بوضوح من الأمام.','Twin arms join the hoop to the handle. The triangular opening is easiest to see from the front.'),
        part('المقبض الثماني','Handle','يمكنكِ استخدام الأوجه الثمانية لتحديد موضع مفصل السبّابة. جرّبي لوحة المسكة أدناه.','Use the eight bevels to place your index knuckle. Try the grip guide below.'),grip,cap
      ],
      specs:size('cm','73.7','31.7','39.4','29.2'),
      note:pair('الطول ثم العرض. هذه حدود قصوى، ونمط الأوتار اختيار لهذا النموذج.','Length then width. These are maximum dimensions. The pattern is an example.'),
      refs:[['ITF · II',itf+'#page=25']]},
    {name:pair('مضرب الريشة','Badminton racket'),sport:'BADMINTON',caption:pair('وصلة T وعمود رفيع','T-joint · Slender shaft'),open:.85,
      guide:pair('تتبّعي العمود من المقبض حتى وصلة الرأس، ثم قارني شكله بالعنق المفتوح في مضرب التنس.','Follow the shaft from the grip to its joint. Compare it to the tennis racket’s open throat.'),
      parts:[
        part('إطار الرأس','Head','إطار خفيف يحيط بسطح الأوتار ويحدّد شكله.','A light frame surrounds the strings and defines the shape of the head.'),
        part('الأوتار','Strings','يتكوّن سطح الضرب من أوتار رفيعة متقاطعة. عدد الأوتار المعروض مثال توضيحي.','Fine interlaced strings form the hitting surface. The count shown is illustrative.'),
        part('وصلة T','T-joint','تلتقي قاعدة الرأس بالعمود عند هذه الوصلة التي قد تكون مدمجة داخل الإطار.','The shaft meets the bottom of the head here. This joint can be built into the frame.'),
        part('العمود','Shaft','عمود رفيع بين الرأس والمقبض، تختلف مرونته من مضرب إلى آخر.','A slim shaft links the head and handle. Its flexibility varies by racket.'),
        part('المقبض','Handle','يتيح المقبض تبديل وضع الأصابع بين الضربتين الأمامية والخلفية.','The handle lets you adjust finger placement between forehand and backhand.'),grip,cap
      ],specs:size('mm','680','230','280','220'),
      note:pair('قد تمتد الأوتار إلى العنق بعرض امتداد لا يتجاوز 35 مم، وبطول إجمالي لا يتجاوز 330 مم.','Strings may extend into the throat if the extension is ≤35 mm wide and total length is ≤330 mm.'),
      refs:[['BWF · 4.1–4.2',bwf+'#page=4']]}
  ];
  const quiz=[
    [pair('أيّ جزء يؤثّر فقدان ضغطه في ارتداد الكرة؟','Which part loses pressure as the bounce fades?'),[0,3,1],3],
    [pair('أيّ جزء تلامسينه بالأوتار عند ضرب الريشة؟','Which part should meet the racket strings?'),[3,0,1],3],
    [pair('أيّ جزء تتعرّفين إليه بثمانية أوجه؟','Which part has eight bevels?'),[2,4,5],5],
    [pair('أين يلتقي العمود برأس المضرب هنا؟','Where does the shaft meet the head here?'),[1,2,5],2]
  ];
  function gripName(n,left){
    const index=left?(9-n)%8:n-1;
    return [
      pair('الخلفية الشرقية','Eastern backhand'),pair('القارية','Continental'),
      pair('الأمامية الشرقية','Eastern forehand'),pair('شبه الغربية','Semi-western'),
      pair('الغربية','Western'),pair('بعد الغربية','Beyond western'),
      pair('نظير الشرقية لليد الأخرى','Other hand’s eastern'),
      pair('نظير القارية لليد الأخرى','Other hand’s continental')][index];
  }
  return {tools,quiz,gripName};
})();
if(typeof module!=='undefined')module.exports=GearData;

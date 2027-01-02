'use strict';
(()=>{
  const id=s=>document.getElementById(s);
  const {tools,quiz,gripName}=GearData;
  const canvas=id('model'),view=gearView(canvas),area=id('scene');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const n2=i=>String(i).padStart(2,'0');
  const lang=new URLSearchParams(location.search).get('lang');
  let en=lang==='en',index=0,tool,model,state,spin=false,labels=true;
  let raf=0,stamp=0,lastW=0,lastH=0,goal=null,pins=[];
  let low=true,left=false,bevel=2,quizId=0,choices=[],dropId=0;
  const pointers=new Map(),models=[];
  const t=(ar,eng)=>en?eng:ar, tr=x=>x[Number(en)];
  const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
  function button(parent,text,fn,cls=''){
    const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;
    b.onclick=fn;parent.appendChild(b);return b;
  }
  const icons=[
    '<circle cx="12" cy="12" r="9"/><path d="M5 6q10 1 10 14M9 4q0 12 10 14"/>',
    '<path d="M4 15 8 3l13 7-8 9-5-3-4-1ZM6 16q-3 6 3 5l3-3M7 12l9 5M12 5l-3 10M17 8l-6 9"/>',
    '<ellipse cx="14" cy="8.5" rx="6.2" ry="7.1" transform="rotate(35 14 8.5)"/><path d="m8 9-2 8 8-2M3 21l4-5M11 6l7 5M10 9l6 4"/>',
    '<ellipse cx="16" cy="7" rx="5" ry="6" transform="rotate(38 16 7)"/><path d="m12 12-9 10M3 22l4-4M13 4l7 6M11 7l6 5"/>'
  ];
  const words=Array.from(document.querySelectorAll('[data-en]')).map(el=>[el,el.textContent]);
  const aria=Array.from(document.querySelectorAll('[data-label]')).map(el=>[el,el.getAttribute('aria-label')]);
  const help=id('help').textContent;
  function translate(){
    document.documentElement.dir=t('rtl','ltr');
    document.documentElement.lang=t('ar','en');
    document.title=t('مختبر الأدوات','Gear Lab')+' | Jewel Plays';
    words.forEach(([el,s])=>el.textContent=t(s,el.dataset.en));
    aria.forEach(([el,s])=>el.setAttribute('aria-label',t(s,el.dataset.label)));
    id('lang').textContent=t('EN','ع');id('lang').lang=t('en','ar');
    id('lang').setAttribute('aria-label',t('English','العربية'));
    const nav=id('tabs');nav.textContent='';
    tools.forEach((item,i)=>{
      const b=button(nav,'',()=>select(i));
      b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+icons[i]+'</svg><span>'+tr(item.name)+'</span>';
    });
    id('labels').title=t('إظهار علامات المكوّنات أو إخفاؤها','Toggle component labels');
    id('labels').setAttribute('aria-label',id('labels').title);
    spinLabel();info();grip();tension();question();
  }
  id('lang').onclick=()=>{
    en=!en;translate();
    if(location.protocol!=='file:')history.replaceState(null,'',location.pathname+'?lang='+t('ar','en')+location.hash);
  };
  function select(i){
    index=i;tool=tools[i];model=models[i]||(models[i]=GearModels[i]());
    spin=false;goal=null;pointers.clear();
    state={yaw:model.yaw,pitch:model.pitch,zoom:1,open:tool.open,active:-1};
    id('open').value=Math.round(100*state.open);
    spinLabel();info();
  }
  function info(){
    id('name').textContent=tr(tool.name);
    id('code').textContent=n2(index+1)+'   /   '+tool.sport;
    id('caption').textContent=tr(tool.caption);
    canvas.setAttribute('aria-label',tr(tool.name)+' · 3D');
    id('count').textContent=n2(tool.parts.length)+'   /   '+t('مكوّنات','PARTS');
    Array.from(id('tabs').children).forEach((el,i)=>pressed(el,index===i));
    id('spec').innerHTML=tool.specs.map(([name,v])=>'<div><dt>'+tr(name)+'</dt><dd dir="ltr">'+v+'</dd></div>').join('');
    id('note').textContent=tr(tool.note);
    id('source').innerHTML=tool.refs.map(([label,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+' ↗</a>').join('');
    id('components').textContent=id('leaders').textContent=id('pins').textContent='';
    pins=tool.parts.map(([name],i)=>{
      const a=button(id('components'),'',()=>focus(i),'part');
      const pin=button(id('pins'),'',()=>focus(i),'pin');
      pin.tabIndex=-1;pin.title=tr(name);pin.setAttribute('aria-label',tr(name));
      pin.innerHTML=a.innerHTML='<b dir="ltr">'+n2(i+1)+'</b><span dir="auto">'+tr(name)+'</span>';
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('fill','none');id('leaders').appendChild(path);
      const dot=document.createElementNS(path.namespaceURI,'circle');
      dot.setAttribute('r','3');dot.setAttribute('stroke','#211219');id('leaders').appendChild(dot);
      return {a,pin,path,dot};
    });
    refreshFocus();schedule();
  }
  function refreshFocus(){
    const k=state.active;
    pins.forEach(({a,pin,path,dot},i)=>{
      const on=i===k;
      pressed(a,on);pressed(pin,on);
      path.setAttribute('stroke',on?'#fff0ce':'#d9b88b95');path.setAttribute('stroke-width',on?'1.6':'1');
      dot.setAttribute('fill',on?'#fff6df':'#e9bf86');
    });
    id('info').textContent=tr(k<0?tool.guide:tool.parts[k][1]);
    id('help').textContent=k<0?t(help,id('help').dataset.en):tr(tool.parts[k][0])+' · '+tr(tool.parts[k][1]);
  }
  function focus(i){
    state.active=i===state.active?-1:i;
    spin=false;spinLabel();
    if(state.active!==-1&&state.open<.48){
      goal=tool.open;id('open').value=Math.round(goal*100);
    }
    refreshFocus();schedule();
  }
  // Separate leader endpoints vertically, independent of the model orientation.
  function annotate(points,w,h){
    if(!labels)return;
    const metrics=pins.map(({pin})=>[pin.offsetWidth,pin.offsetHeight]);
    for(const side of [-1,1]){
      const indices=points.map((p,i)=>i).filter(i=>points[i].side===side).sort((i,j)=>points[i].y-points[j].y);
      const gap=Math.min(56,(h-54)/Math.max(1,indices.length-1));
      let last=10-gap;
      indices.forEach((i,j)=>{
        const {x,y}=points[i],{pin,path,dot}=pins[i];
        const [width,height]=metrics[i],pad=w<640?8:20;
        const top=clamp(y-height/2,Math.max(j===0?22:10,last+gap),h-height-12-gap*(indices.length-j-1));
        last=top;
        const left=side<0?pad:w-pad-width,end=side<0?left+width:left;
        pin.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
        path.setAttribute('d','M'+x+','+y+' L'+(end-side*16)+','+(top+height/2)+' H'+end);
        dot.setAttribute('cx',x);dot.setAttribute('cy',y);
      });
    }
  }
  function sky(w,h){
    const sky=id('sky');sky.width=w*2;sky.height=h*2;
    const ctx=sky.getContext('2d');ctx.scale(2,2);
    let seed=486;const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
    for(let i=0;i<w*h/410;i++){
      ctx.fillStyle='rgba(255,223,181,'+(.09+rand()*.4)+')';
      ctx.beginPath();ctx.arc(rand()*w,rand()*h,rand()**5*1.12+.17,0,Math.PI*2);ctx.fill();
    }
    ctx.translate(w/2,h/2);
    for(let j=0;j<3;j++){
      ctx.save();ctx.rotate([-.23,.18,-.62][j]);
      const a=w*(.43-.036*j), b=h*(.165-.018*j);
      ctx.strokeStyle=['#e0b97c55','#bdd3a64f','#d4a38344'][j];
      ctx.lineWidth=.7;if(j===2)ctx.setLineDash([2,4]);
      ctx.beginPath();ctx.ellipse(0,0,a,b,0,0,Math.PI*2);ctx.stroke();
      const p=[.52,2.46,5.88][j];
      ctx.fillStyle=j===1?'#afdf97':'#ffda9e';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;
      ctx.beginPath();ctx.arc(a*Math.cos(p),b*Math.sin(p),2,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }
  function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
  function frame(now){
    raf=0;
    const dt=clamp(now-stamp,1,64);stamp=now;
    if(spin)state.yaw+=dt*.00035;
    if(goal!==null){
      const diff=goal-state.open;
      if(reduced.matches||Math.abs(diff)<.004){state.open=goal;goal=null}
      else state.open+=diff*(1-Math.exp(-dt/82));
    }
    const w=area.clientWidth,h=area.clientHeight;
    if(!w||!h)return;
    if(w!==lastW||h!==lastH){sky(w,h);lastW=w;lastH=h}
    const moving=spin||goal!==null||pointers.size>0;
    const bounds=w<650?48:Math.min(245,w*.25);
    const pts=view.render(model,state,w,h,moving,bounds);
    annotate(pts,w,h);
    id('percent').textContent=Math.round(state.open*100)+'%';
    id('open').style.setProperty('--position',id('open').value+'%');
    if(spin||goal!==null)schedule();
  }
  function spinLabel(){
    const label=t(spin?'إيقاف الدوران':'تشغيل الدوران',spin?'Pause rotation':'Start rotation');
    id('spin').title=label;id('spin').setAttribute('aria-label',label);
    id('spin').firstChild.textContent=spin?'Ⅱ':'⟳';pressed(id('spin'),spin);
  }
  id('spin').onclick=()=>{spin=!spin;spinLabel();schedule()};
  id('labels').onclick=()=>{
    labels=!labels;pressed(id('labels'),labels);id('pins').hidden=id('leaders').hidden=!labels;
    id('leaders').style.display=labels?'':'none';schedule();
  };
  id('reset').onclick=()=>{labels=true;id('pins').hidden=false;id('leaders').style.display='';pressed(id('labels'),true);select(index)};
  id('open').oninput=e=>{goal=Number(e.target.value)/100;schedule()};
  function scale(k){state.zoom=clamp(state.zoom*k,.7,2.5);schedule()}
  id('zoomIn').onclick=()=>scale(1.15);
  id('zoomOut').onclick=()=>scale(1/1.15);
  function turn(dx,dy){
    state.yaw+=dx;state.pitch=clamp(state.pitch+dy,-1.54,1.54);schedule();
  }
  canvas.onkeydown=e=>{
    const key=e.key;
    if(key.startsWith('Arrow'))turn(key==='ArrowRight'?.17:key==='ArrowLeft'?-.17:0,key==='ArrowUp'?-.15:key==='ArrowDown'?.15:0);
    else if(key==='+'||key==='=')scale(1.15);
    else if(key==='-')scale(1/1.15);
    else if(key==='Escape')select(index);
    else return;
    e.preventDefault();
  };
  canvas.addEventListener('wheel',e=>{
    if(!e.ctrlKey && document.activeElement!==canvas)return;
    e.preventDefault();scale(Math.exp(-e.deltaY*.0015));
  },{passive:false});
  function distance(){
    const [a,b]=Array.from(pointers.values());return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  }
  canvas.onpointerdown=e=>{
    spin=false;spinLabel();
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:0});
    if(pointers.size>1)pointers.forEach(p=>p.moved=10);
  };
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const pinch=pointers.size===2?distance():0;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;p.moved+=Math.abs(dx)+Math.abs(dy);
    if(pinch)scale(distance()/pinch);else if(p.moved>4)turn(dx*.009,dy*.009);
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    pointers.delete(e.pointerId);
    if(e.type==='pointerup'&&p.moved<6){
      const r=canvas.getBoundingClientRect(),i=view.pick(e.clientX-r.left,e.clientY-r.top);
      focus(i);
    }
    schedule();
  };
  document.addEventListener('visibilitychange',schedule);
  if(window.ResizeObserver)new ResizeObserver(schedule).observe(area);
  else addEventListener('resize',schedule);
  if(document.fonts)document.fonts.ready.then(schedule);

  // Constant acceleration between contacts. Both balls start together.
  function trajectory(loss){
    let t=0,v=0,y=6,bounces=0;
    const pts=[];
    while(t<=1.95){
      pts.push([7+130*t,y]);t+=.008;y+=v*.008+380*.008*.008;v+=760*.008;
      if(y>=96){y=96;v=-Math.abs(v)*loss;bounces++}
      if(bounces>5)break;
    }
    return pts;
  }
  const tracks=[trajectory(Math.sqrt(141/254)),trajectory(.49)];
  function drawTracks(fraction){
    tracks.forEach((pts,i)=>{
      const end=Math.round((pts.length-1)*fraction);
      id(i?'lowPath':'highPath').setAttribute('d','M'+pts.slice(0,end+1).map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' '));
      const ball=id(i?'oldBall':'newBall');ball.setAttribute('cx',pts[end][0]);ball.setAttribute('cy',pts[end][1]);
    });
  }
  id('drop').onclick=()=>{
    cancelAnimationFrame(dropId);
    if(reduced.matches){drawTracks(1);return}
    const start=performance.now();
    function tick(now){
      const f=clamp((now-start)/1950,0,1);drawTracks(f);if(f<1)dropId=requestAnimationFrame(tick);
    }
    dropId=requestAnimationFrame(tick);
  };
  function tension(){
    pressed(id('lo'),low);pressed(id('hi'),!low);
    const sag=low?44:15;
    let svg='<path d="M12 44H258" stroke="#d6ddd767" stroke-dasharray="3 5"/>';
    for(let i=0;i<=7;i++){
      const y=28+4*i;
      svg+='<path d="M12 '+y+' Q135 '+(y+2*sag)+' 258 '+y+'" fill="none" stroke="'+(low?'#e9bf86':'#a0ce98')+'" opacity="'+(.35+i*.074)+'"/>';
    }
    for(let i=0;i<=22;i++){
      const x=12+246*i/22,y=28+4*sag*(i/22)*(1-i/22);
      svg+='<path d="M'+x+' '+y+'v28" stroke="#eee1c566"/>';
    }
    svg+='<circle cx="135" cy="'+(10+sag)+'" r="18" fill="#d9d97c"/><path d="M119 '+(4+sag)+' q24 0 25 21" fill="none" stroke="white" stroke-width="2"/>';
    id('bed').innerHTML=svg;
    id('tension').textContent=low?t('بالقوة نفسها وعلى المضرب نفسه، تنحني الأوتار أكثر عندما يكون الشدّ أقل.','With the same load and racket, a looser string bed deflects more.'):t('عند زيادة الشدّ تقلّ الإزاحة تحت الحمل نفسه، ويصبح سطح الأوتار أصلب.','Higher tension makes the same string bed stiffer. It moves less under the same load.');
  }
  id('hi').onclick=()=>{low=false;tension()};id('lo').onclick=()=>{low=true;tension()};
  for(let i=1;i<=8;i++){
    const b=button(id('bevels'),String(i),()=>{bevel=i;grip()});
    const a=(i-1)*Math.PI/4;
    b.style.left=48+48*Math.sin(a)+'px';b.style.top=48-48*Math.cos(a)+'px';
  }
  function grip(){
    pressed(id('left'),left);pressed(id('right'),!left);
    Array.from(id('bevels').children).forEach((b,i)=>{
      pressed(b,i+1===bevel);b.title=tr(gripName(i+1,left));b.setAttribute('aria-label',b.textContent+' · '+b.title);
    });
    id('gripName').textContent=tr(gripName(bevel,left));
    [t('قارية','Continental'),t('شرقية','Eastern'),t('شبه غربية','Semi-western')].forEach((label,i)=>{
      const j=left?8-i:2+i;
      const b=id('grips').children[i]||button(id('grips'),'',()=>{bevel=left?8-i:2+i;grip()});
      b.textContent=label;pressed(b,j===bevel);
    });
  }
  function hand(toLeft){if(toLeft!==left)bevel=(9-bevel)%8+1;left=toLeft;grip()}
  id('left').onclick=()=>hand(true);id('right').onclick=()=>hand(false);
  function question(){
    const q=id('quiz');q.textContent='';id('response').textContent='';
    const points=choices.filter((v,i)=>v===quiz[i][2]).length;
    id('score').textContent=points+' / '+quiz.length;
    const p=document.createElement('p');q.appendChild(p);
    if(quizId===quiz.length){
      p.textContent=t('اكتملت الجولة. الإجابات الصحيحة ','Round complete. Correct answers ')+points+' / 4';
      button(q,t('جولة جديدة ↻','Try again ↻'),()=>{quizId=0;choices=[];question()});return;
    }
    const [prompt,options,answer]=quiz[quizId],attempt=choices[quizId],done=attempt!==undefined;
    p.textContent=n2(quizId+1)+' · '+tr(prompt);
    for(const k of options){
      const b=button(q,tr(tools[quizId].parts[k][0]),()=>{choices[quizId]=k;question();id('next').focus()});
      if(done){b.disabled=true;if(k===answer)b.className='good';else if(k===attempt)b.className='bad'}
    }
    if(done){
      id('response').textContent=(attempt===answer?t('صحيح. ','Correct. '):t('الإجابة الصحيحة هي ','The answer is '))+tr(tools[quizId].parts[answer][0])+'.';
      const b=button(q,quizId===3?t('النتيجة','Result'):t('التالي','Next'),()=>{quizId++;question();id('quiz').querySelector('button').focus()});b.id='next';
    }
  }
  tool=tools[0];model=models[0]=GearModels[0]();
  state={yaw:model.yaw,pitch:model.pitch,zoom:1,open:tool.open,active:-1};
  id('open').value=tool.open*100;
  translate();drawTracks(1);
  if(location.hash==='#grip')id('grip').scrollIntoView();
})();

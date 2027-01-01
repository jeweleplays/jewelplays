import re
s=open('jewel-platform.html',encoding='utf8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:80],s.count(a)); s=s.replace(a,b)
SB_URL='https://ogwcqzexxvgkdoestsgc.supabase.co'
SB_KEY='sb_publishable_cNbf_h8nEpMoeppqvYBnXw_zdK64EOy'
# remove embedded state script
s=re.sub(r'<script type="application/json" id="jp-state">.*?</script>\n','',s,count=1,flags=re.S)
rep("var PUB=JSON.parse(document.getElementById('jp-state').textContent);","var PUB={v:1,wa:'',salt:'',iter:150000,gen:null,users:{}},pubLoaded=false;\nvar sb=window.supabase.createClient('"+SB_URL+"','"+SB_KEY+"');")
rep("var STYLE=document.getElementById('jp-style').textContent,JS=document.getElementById('jp-js').textContent;","")
# render coach route
rep(" if(r==='coach'&&isCoach){h=coachHTML()}"," if(r==='coach'){h=isCoach?coachHTML():coachLoginHTML()}")
rep(" if(isCoach)h+='<a class=\"btn fab\""," if(isCoach&&r!=='coach'||isCoach&&r==='coach')h+='<a class=\"btn fab\"")
# coach login html + helpers, inserted before render
rep("function render(){","""function coachLoginHTML(){
 var h=headerHTML('دخول المدرّبة','');
 h+='<div class="card tint-blush" style="max-width:460px;margin:0 auto"><form id="coachf"><label>البريد الإلكتروني<input name="email" type="email" autocomplete="username" required></label><label style="margin-top:10px">كلمة المرور<input name="pass" type="password" autocomplete="current-password" required minlength="8"></label><div class="row" style="margin-top:12px"><button type="submit" name="mode" value="in">دخول</button><button type="submit" class="ghost" name="mode" value="up">إنشاء حساب المدرّبة (أول مرة فقط)</button></div><p class="err" style="margin-top:10px">'+esc(coachMsg)+'</p></form></div><p style="text-align:center"><a href="#">العودة</a></p>';
 return h;
}
function coachSignedIn(user){
 if(!user){isCoach=false;COACH=null;render();return}
 sb.rpc('is_admin').then(function(r){
  if(r.error||!r.data){isCoach=false;coachMsg='تم الدخول، لكن هذا الحساب لم يُفعَّل بعد كحساب مدرّبة.';render();return}
  isCoach=true;coachMsg='لحظات، نجهّز بياناتكِ…';render();
  sb.from('coach_state').select('data').eq('id',1).maybeSingle().then(function(q){
   if(q.error){coachMsg='تعذّر تحميل بياناتكِ ('+q.error.message+')';render();return}
   var d=q.data&&q.data.data;var fresh=d&&Object.keys(d).length?d:JSON.parse(JSON.stringify(COACH_DEFAULT));fresh.content=fresh.content||JSON.parse(JSON.stringify(COACH_DEFAULT.content));fresh.girls=fresh.girls||[];fresh.groups=fresh.groups||[];
   COACH=fresh;coachMsg='كل شيء محفوظ ✓';render();syncPins()})})
}
function render(){""")
# save
i=s.index("function doSave(){");j=s.index("\nfunction newItem(")
s=s[:i]+"""function doSave(){if(!isCoach||!COACH)return;if(saving){saveAgain=true;return}saving=true;localDirty=false;setSaveMsg('جارٍ الحفظ…');
 sb.from('coach_state').upsert({id:1,data:clean(COACH),updated_at:new Date().toISOString()}).then(function(r){saving=false;
  if(r.error){localDirty=true;setSaveMsg('لم تُحفظ التعديلات ('+r.error.message+')، نرجو المحاولة مرة أخرى');return}
  if(saveAgain){saveAgain=false;doSave()}else setSaveMsg('كل شيء محفوظ ✓')})}"""+s[j:]
rep("if(!artifactNS){var s0=document.getElementById('pubst');if(s0)s0.textContent='النشر غير متاح في هذه الشاشة، نرجو فتح الصفحة من claude.ai أو تطبيق Claude ثم المحاولة';return}","if(!isCoach)return;")
rep("return artifactNS.publish(buildDoc(out))}).then(function(){pubBusy=false;render();var s=document.getElementById('pubst');if(s)s.textContent='انتشرت ✓'}",
    "return sb.from('published').upsert({id:1,state:out,updated_at:new Date().toISOString()}).then(function(r){if(r.error)throw r.error;PUB=out})}).then(function(){pubBusy=false;render();var s=document.getElementById('pubst');if(s)s.textContent='انتشرت ✓'}")
# remove buildDoc function
i=s.index("function buildDoc(state){");j=s.index("\n/* ---------- events",i)
s=s[:i]+s[j:]
# assets upload
rep("if(el.dataset.gymimg&&el.files&&el.files[0]&&assetsNS&&COACH){var id=el.dataset.gymimg;coachMsg='جارٍ رفع الصورة…';render();assetsNS.upload(el.files[0]).then(function(r){COACH.content.gymImg=COACH.content.gymImg||{};COACH.content.gymImg[id]=r.url;persist();render()},function(){coachMsg='تعذّر رفع الصورة، جرّبي صورة أصغر';render()})}",
    "if(el.dataset.gymimg&&el.files&&el.files[0]&&isCoach&&COACH){var id=el.dataset.gymimg,f=el.files[0],path=id+'-'+Date.now()+'.'+((f.name.split('.').pop()||'png').toLowerCase());coachMsg='جارٍ رفع الصورة…';render();sb.storage.from('gym').upload(path,f,{upsert:true,contentType:f.type}).then(function(r){if(r.error)throw r.error;var u=sb.storage.from('gym').getPublicUrl(path).data.publicUrl;COACH.content.gymImg=COACH.content.gymImg||{};COACH.content.gymImg[id]=u;persist();coachMsg='';render()}).catch(function(){coachMsg='تعذّر رفع الصورة، جرّبي صورة أصغر';render()})}")
rep("(assetsNS?'':'<p class=\"err\" style=\"margin-top:8px\">رفع الصور غير متاح الآن، حدّثي الصفحة.</p>')","''")
# coach form submit + logout
rep(" if(f.id==='loginf'){"," if(f.id==='coachf'){var fd2=new FormData(f),mode=(e.submitter&&e.submitter.value)||'in',em=String(fd2.get('email')).trim(),pw=String(fd2.get('pass'));coachMsg='لحظات…';render();\n  (mode==='up'?sb.auth.signUp({email:em,password:pw}):sb.auth.signInWithPassword({email:em,password:pw})).then(function(r){if(r.error){coachMsg=r.error.message==='Invalid login credentials'?'البريد أو كلمة المرور غير صحيحة':/fetch|network/i.test(r.error.message)?'تعذّر الاتصال الآن، وكلمة المرور ليست السبب.. نرجو التأكد من الإنترنت ثم المحاولة من جديد':r.error.message;render();return}if(mode==='up'&&!r.data.session){coachMsg='تم إنشاء الحساب. نرجو تأكيده من الرابط المرسل إلى بريدكِ، ثم الدخول.';render();return}coachSignedIn(r.data.user)});return}\n if(f.id==='loginf'){")
# start block
i=s.index("/* ---------- start ---------- */");j=s.index("})();\n</script>",i)
s=s[:i]+"""/* ---------- start ---------- */
render();
var pubTry=0;function loadPub(){sb.from('published').select('state').eq('id',1).maybeSingle().then(function(r){if(r.error&&pubTry<4){pubTry++;setTimeout(loadPub,1500*pubTry);return}if(r.error)loginErr='تعذّر الاتصال الآن.. نرجو التأكد من الإنترنت ثم تحديث الصفحة 🤍';if(r.data&&r.data.state)PUB=r.data.state;pubLoaded=true;render();var saved=ls('jp-phone');if(saved&&PUB.gen&&!ME)tryLogin(saved,true,ls('jp-pin'))},function(){if(pubTry<4){pubTry++;setTimeout(loadPub,1500*pubTry)}else{loginErr='تعذّر الاتصال الآن.. نرجو التأكد من الإنترنت ثم تحديث الصفحة 🤍';pubLoaded=true;render()}})}loadPub();
sb.auth.getSession().then(function(r){var u=r.data&&r.data.session&&r.data.session.user;if(u)coachSignedIn(u)});
"""+s[j:]
# login form message while loading
rep("var ready=PUB.users&&Object.keys(PUB.users).length;","var ready=PUB.users&&Object.keys(PUB.users).length;if(!pubLoaded)return '<p class=\"muted\" style=\"text-align:center\">لحظات…</p>';")
# coach logout button in coach panel header
rep("function coachHTML(){\n var h=headerHTML('لوحة المدرّبة','خاصةٌ بكِ وحدكِ');","function coachHTML(){\n var h=headerHTML('لوحة المدرّبة','خاصةٌ بكِ وحدكِ')+'<p style=\"text-align:center\"><button class=\"ghost sm\" data-act=\"coachout\">خروج المدرّبة</button></p>';")
rep(" else if(a==='publish')publish();"," else if(a==='coachout'){sb.auth.signOut().then(function(){isCoach=false;COACH=null;coachMsg='';location.hash='';render()})}\n else if(a==='publish')publish();")
# footer link to coach login on public login page
rep("return h+'<footer>Jewel Plays · للمشتركات فقط</footer>';","return h+'<footer>Jewel Plays · للمشتركات فقط<br><a href=\"#coach\" style=\"color:var(--muted);font-size:12px\">دخول المدرّبة</a></footer>';")
head='''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
'''
s=s.replace('<meta name="claude:viewport-fit-sides" content="cover">\n','')
s=head+s
s=s.replace('<main class="wrap" id="app"></main>','</head>\n<body>\n<main class="wrap" id="app"></main>\n<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>',1)
s=s.rstrip()+'\n</body>\n</html>\n'
s=s.replace("body{background:var(--bg)","html{background:var(--bg)}body{margin:0;background:var(--bg)",1)
# Build the guest page from the same HTML, CSS and behaviour as the lab.
# Only the font definitions escape the shadow root. Alias them to protect the app.
from pathlib import Path
repo = Path(__file__).resolve().parents[1]
labs = repo / 'labs'
club = (repo / 'assets/jewel-club/club.css').read_text(encoding='utf8')
landing = (labs / 'landing-v2.html').read_text(encoding='utf8')
styles = (labs / 'landing-v2.css').read_text(encoding='utf8')
behaviour = (labs / 'landing-v2.js').read_text(encoding='utf8')
markup = landing.split('<body id="top">', 1)[1].split('</body>', 1)[0]
markup = markup.replace('../assets/', 'assets/').replace('href="book.html"', 'href="labs/book.html"')
markup = markup.replace('href="../index.html#', 'href="#')
faces, palette = club.split(':root{', 1)
for family in re.findall(r'@font-face\{font-family:"([^"]+)"', faces):
    alias = '"JP Home ' + family + '"'
    faces = faces.replace('"' + family + '"', alias)
    palette = palette.replace('"' + family + '"', alias)
faces = faces.replace('url(type/', 'url(assets/jewel-club/type/')
styles = styles.replace('body{', '#top{').replace('html[dir=ltr]', ':host([dir=ltr])').replace('html{', ':host{')
view = ('<style>' + faces + '</style>\n<template id="club-template">\n'
        '<style>:host{' + palette + '\n' + styles + '</style>\n'
        '<div id="top">' + markup + '</div>\n</template>\n')
s = s.replace('<main class="wrap" id="app"></main>', view + '<main class="wrap" id="app"></main>', 1)
s = s.replace('<script id="jp-js">', '<script>\n' + behaviour + '</script>\n<script id="jp-js">', 1)

open('site/index.html','w',encoding='utf8').write(s)
print('ok',len(s))

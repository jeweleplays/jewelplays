// Shared by the lab document and the isolated, built-in visitor view.
function mountJewelLanding(page, language, onLanguageChange) {
  const root = document.documentElement;
  const toggle = page.querySelector('.lang');
  const title = document.title;
  const translations = [];
  for (const [key, attr] of [['en', null], ['alt', 'alt'], ['label', 'aria-label']]) {
    page.querySelectorAll('[data-' + key + ']').forEach(el => {
      const ar = attr ? el.getAttribute(attr) : el.innerHTML;
      translations.push(english => {
        if (attr) el.setAttribute(attr, english ? el.dataset[key] : ar);
        else if (english) el.textContent = el.dataset.en;
        else el.innerHTML = ar;
      });
    });
  }
  function translate(english) {
    root.lang = english ? 'en' : 'ar';
    root.dir = english ? 'ltr' : 'rtl';
    if (page.host) page.host.dir = root.dir;
    document.title = english ? 'Your court | Jewel Plays' : title;
    translations.forEach(render => render(english));
    toggle.textContent = english ? 'ع' : 'EN';
    toggle.lang = english ? 'ar' : 'en';
    toggle.setAttribute('aria-label', english ? 'العربية' : 'English');
  }
  translate(language === 'en');
  toggle.addEventListener('click', () => {
    translate(root.lang === 'ar');
    if (onLanguageChange) onLanguageChange(root.lang);
  });

  // Section links in a shadow root must not become application routes.
  if (page !== document) {
    page.querySelectorAll('a[href^="#"]').forEach(link => {
      const section = page.getElementById(link.hash.slice(1));
      if (!section) return;
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        section.tabIndex = -1;
        section.focus({preventScroll:true});
        const motion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        section.scrollIntoView({behavior:motion ? 'auto' : 'smooth'});
      });
    });
  }
  let observer;
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(entry => {
        entry.target.classList.add('arrived');
        observer.unobserve(entry.target);
      });
    });
    page.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }
  return function unmount() {
    if (observer) observer.disconnect();
    document.title = title;
  };
}

if (document.body.id === 'top') mountJewelLanding(document, document.documentElement.lang);

// The guest directory is external so private views keep their own navigation.
(function installJewelNavigation(){
  const standalone=document.body.id==='top';
  function loadDirectory(){
    if(!standalone&&!document.getElementById('club-landing')&&!document.querySelector('#app .vz'))return;
    if(document.querySelector('script[data-jewel-directory]'))return;
    const script=document.createElement('script');
    script.dataset.jewelDirectory='';
    script.src=(standalone?'':'labs/')+'jewel-nav.js';
    document.head.appendChild(script);
  }
  if(standalone)loadDirectory();
  else{
    const view=document.getElementById('app');
    if(view){
      const watch=new MutationObserver(()=>{
        loadDirectory();
        if(document.querySelector('script[data-jewel-directory]'))watch.disconnect();
      });
      watch.observe(view,{childList:true});
    }
    loadDirectory();
  }
})();

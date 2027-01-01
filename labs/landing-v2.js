(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.lang');
  const title = document.title;
  const translations = [];
  for (const [key, attr] of [['en', null], ['alt', 'alt'], ['label', 'aria-label']]) {
    document.querySelectorAll('[data-' + key + ']').forEach(el => {
      const ar = attr ? el.getAttribute(attr) : el.innerHTML;
      translations.push(english => {
        if (attr) el.setAttribute(attr, english ? el.dataset[key] : ar);
        else if (english) el.textContent = el.dataset.en;
        else el.innerHTML = ar;
      });
    });
  }
  toggle.addEventListener('click', () => {
    const english = root.lang === 'ar';
    root.lang = english ? 'en' : 'ar';
    root.dir = english ? 'ltr' : 'rtl';
    document.title = english ? 'Your court | Jewel Plays' : title;
    translations.forEach(render => render(english));
    toggle.textContent = english ? 'ع' : 'EN';
    toggle.lang = english ? 'ar' : 'en';
    toggle.setAttribute('aria-label', english ? 'العربية' : 'English');
  });
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(entry => {
        entry.target.classList.add('arrived');
        observer.unobserve(entry.target);
      });
    });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }
})();

"use strict";
(() => {
  const translated=[...document.querySelectorAll("[data-en]")];
  const alt=[...document.querySelectorAll("[data-alt-en]")];
  const links=[...document.querySelectorAll("a.local-nav")];
  const purchase=[...document.querySelectorAll("a.purchase")];
  const toggle=document.querySelector("#language");
  const labels=new Map(translated.map(el=>[el,el.textContent]));
  const altLabels=new Map(alt.map(el=>[el,el.alt]));
  const urls=new Map(links.map(el=>[el,el.getAttribute("href")]));
  const defaultTitle=document.title;
  let lang=new URLSearchParams(location.search).get("lang")==="en"?"en":"ar";
  function render(){
    document.documentElement.lang=lang;
    document.documentElement.dir=lang==="ar"?"rtl":"ltr";
    document.title=lang==="en"?(document.querySelector("h1").dataset.en+" | Jewel Plays"):defaultTitle;
    for(const el of translated)el.textContent=lang==="en"?el.dataset.en:labels.get(el);
    for(const el of alt)el.alt=lang==="en"?el.dataset.altEn:altLabels.get(el);
    for(const el of links){const base=urls.get(el);if(!base.startsWith("#"))el.setAttribute("href",base+"?lang="+lang);}
    for(const el of purchase){const url=new URL(el.href);url.searchParams.set("text",lang==="en"?el.dataset.messageEn:el.dataset.messageAr);el.href=url.href;}
    toggle.textContent=lang==="en"?"ع":"EN";
    toggle.setAttribute("aria-label",lang==="en"?"العربية":"English");
  }
  toggle.addEventListener("click",()=>{lang=lang==="ar"?"en":"ar";render()});
  render();
})();

// The catalogue and all shared product templates keep a single public navigation.
(() => {
  const root = document.querySelector('.catalog-intro');
  if (root) {
    const cover = document.createElement('picture');
    cover.className = 'boutique';
    cover.innerHTML = '<source media="(max-width:520px)" srcset="../assets/jewel-club/photos/shop-tall.webp">' +
      '<img src="../assets/jewel-club/photos/shop-wide.webp" alt="">';
    root.before(cover);
  }
  const directory = document.createElement('script');
  directory.src = 'jewel-nav.js';
  document.head.append(directory);
})();

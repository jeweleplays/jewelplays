// Isolated regression tests for Jewel Signature Entrance.
// Usage: node tests/entry-regression.cjs [path/to/index.html]
// No browser, network, authentication, subscriber data, or external packages.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(file, 'utf8');
const start = html.indexOf('function entryHTML(){');
const end = html.indexOf('\nvar LICO=', start);
assert(start >= 0 && end > start, 'Entry function must be present');
const code = html.slice(start, end);
const cssStart = html.indexOf('/* Jewel Signature Entrance');
const cssEnd = html.indexOf('</style>', cssStart);
assert(cssStart >= 0 && cssEnd > cssStart, 'Entry CSS must be present');
const css = html.slice(cssStart, cssEnd);
let count = 0;
function check(name, fn) { fn(); count++; console.log('PASS ' + name); }
function fixture(lang = 'ar', reduced = false, initialSeen = false) {
  let now = 10000, seen = initialSeen, timers = [], focused = false, finished = false;
  const links = [{addEventListener(){}}];
  const skip = { hidden:false, addEventListener(_, fn){ this.click=fn; } };
  const first = {focus(){focused=true;}};
  const root = {classList:{remove(){finished=true;}}, querySelector(q){return q === '.je-skip' ? skip : first;}, querySelectorAll(){return links;}};
  const sandbox = {
    LANG:lang, T:(ar,en)=>sandbox.LANG==='en'?en:ar,
    coachWa:()=> 'https://example.invalid/contact', lxI:()=>'<svg aria-hidden="true"></svg>',
    Date:{now:()=>now}, sessionStorage:{getItem:()=>seen?'1':null,setItem:()=>{seen=true;}},
    window:{matchMedia:true}, matchMedia:()=>({matches:reduced}),
    setTimeout:(fn,ms)=>{timers.push({fn,ms});},
    app:{querySelector:()=>root}, document:{activeElement:null},
  };
  vm.createContext(sandbox); vm.runInContext(code,sandbox);
  const runPending = () => {const batch=timers;timers=[];for(const t of batch)t.fn();};
  return {render:()=>sandbox.entryHTML(),advance:ms=>{now+=ms;},lang:l=>{sandbox.LANG=l;},runPending,skip,focused:()=>focused,finished:()=>finished,timers:()=>timers};
}
const paths = [
  'M50 4L72 22V78L50 96L28 78V22Z',
  'M38 24H62V76H38Z',
  'M50 4L38 24M50 4L62 24M72 22L62 24M28 22L38 24M72 78L62 76M28 78L38 76M50 96L38 76M50 96L62 76',
  'M38 36H62M38 64H62M50 36V64',
  'M28 50H72'
];
for (const lang of ['ar','en']) {
  const isEn=lang==='en';
  check(lang+' first visit, official logo and routes',()=>{
    const out=fixture(lang).render();
    assert.match(out,/lx-signature je-playing/);
    const mark=out.match(/<div class="je-mark">([\s\S]*?)<span class="je-ball"/)[1];
    assert.deepEqual([...mark.matchAll(/<path d="([^"]+)"/g)].map(m=>m[1]),paths);
    assert.match(out,/href="#login"/);assert.match(out,/href="#v"/);
    assert.ok(out.includes(isEn?'My platform':'منصتي'));
    assert.ok(out.includes(isEn?'Jewel Court':'ملعب Jewel'));
    assert.ok(out.includes(isEn?'Skip':'تخطّي'));
    assert.match(out,isEn?/data-l="en" aria-pressed="true"/:/data-l="ar" aria-pressed="true"/);
  });
  check(lang+' reduced motion and returning session',()=>{
    for(const f of [fixture(lang,true),fixture(lang,false,true)]){
      const out=f.render();
      assert.doesNotMatch(out,/lx-signature je-playing/);
      assert.match(out,/class="je-skip" hidden/);
    }
  });
  check(lang+' skip stops animation and moves focus',()=>{
    const f=fixture(lang);f.render();f.runPending();f.skip.click();
    assert.ok(f.finished() && f.focused() && f.skip.hidden);
    assert.doesNotMatch(f.render(),/lx-signature je-playing/);
  });
  check(lang+' re-render continues original timeline',()=>{
    const f=fixture(lang);f.render();f.advance(900);f.lang(isEn?'ar':'en');
    const out=f.render();assert.match(out,/--je-delay:-900ms/);
    f.runPending();assert.equal(f.timers().length,1);assert.equal(f.timers()[0].ms,1600);
    f.advance(1600);f.runPending();assert.ok(f.finished());
    assert.doesNotMatch(f.render(),/lx-signature je-playing/);
  });
}
check('responsive CSS breakpoint (structural, not browser)',()=>{
  assert.match(css,/\.lx-signature \.je-doors\{display:grid;grid-template-columns:1fr 1fr/);
  assert.match(css,/@media\(max-width:680px\)[\s\S]*?\.lx-signature \.je-doors\{grid-template-columns:1fr/);
  assert.match(css,/width:112px;height:112px/);assert.match(css,/width:128px;height:128px/);
});
check('keyboard focus and reduced motion CSS',()=>{
  assert.match(css,/\.je-reveal:focus-within\{animation:none;opacity:1;transform:none\}/);
  assert.match(css,/button:focus-visible\{outline:2px/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)[\s\S]*?animation:none!important/);
});
check('entry code contains no authentication/database operation',()=>{
  assert.doesNotMatch(code,/\b(?:supabase|tryLogin|savePin|publish|derive|seal|fetch)\s*\(/);
});
console.log(count+' checks passed; visual testing at 390px/1280px still required.');

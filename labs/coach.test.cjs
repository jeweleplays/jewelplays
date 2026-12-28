const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const page=fs.readFileSync(path.join(__dirname,"coach.html"),"utf8");
const level=fs.readFileSync(path.join(__dirname,"level-test.html"),"utf8");
const match=page.match(/<script>([\s\S]*?)<\/script>/);assert(match);
const cards=[...page.matchAll(/<a class="tool-card [^"]+" href="([^"]+)" target="_blank" rel="noopener noreferrer" data-tool="([^"]+)"/g)];
assert.deepEqual(cards.map(x=>x[1]),["court-studio.html","scoreboard.html","coach-tools.html","level-test.html"]);
assert.deepEqual(cards.map(x=>x[2]),["studio","scoreboard","tools","assessment"]);
assert.equal([...page.matchAll(/data-check="\d"/g)].length,6);
assert(!/localStorage|sessionStorage|fetch\(|XMLHttpRequest/.test(match[1]));assert(level.includes("html[lang=ar] .rule ol{list-style-type:arabic-indic}"));
class Node{
 constructor(){this.dataset={};this.attr={};this.style={};this.events={};this.textContent="";this.checked=false;this.hidden=false;this.disabled=false;this.tabIndex=0}
 setAttribute(k,v){this.attr[k]=String(v)}getAttribute(k){return this.attr[k]}addEventListener(k,fn){this.events[k]=fn}focus(){this.focused=true}querySelector(s){return this.children[s]}
}
const ids=Object.fromEntries([...page.matchAll(/\bid="([^"]+)"/g)].map(x=>[x[1],new Node()]));
const checks=Array.from({length:6},(_,i)=>{const n=new Node();n.dataset.check=String(i);return n});
const steps=checks.map((_,i)=>{const n=new Node();n.dataset.step=String(i);n.children={".step-number":new Node()};return n});
const views=[ids.toolsTab,ids.flowTab];views[0].dataset.view="tools";views[1].dataset.view="flow";
const translations=[...page.matchAll(/data-t="([^"]+)"/g)].map(m=>{const n=new Node();n.dataset.t=m[1];return n});
const document={documentElement:{},title:"",getElementById:id=>ids[id],querySelectorAll:s=>({"[data-check]":checks,"[data-step]":steps,"[data-view]":views,"[data-t]":translations}[s]||[])};
vm.runInNewContext(match[1],{document,Intl,console});
assert.equal(document.documentElement.lang,"ar");assert.equal(document.documentElement.dir,"rtl");assert.equal(ids.flowCount.textContent,"٠/٦");assert.equal(ids.flowPanel.hidden,true);assert.equal(ids.toolsPanel.hidden,false);assert(ids.resetFlow.disabled);
ids.flowTab.events.click();assert.equal(ids.flowPanel.hidden,false);assert.equal(ids.toolsPanel.hidden,true);assert.equal(ids.flowTab.getAttribute("aria-selected"),"true");
checks[0].checked=true;checks[0].events.change();checks[3].checked=true;checks[3].events.change();assert.equal(ids.flowCount.textContent,"٢/٦");assert.equal(ids.flowProgress.getAttribute("aria-valuenow"),"2");assert.equal(steps[0].dataset.done,"true");assert.equal(steps[1].dataset.done,"false");assert.equal(ids.resetFlow.disabled,false);
ids.language.events.click();assert.equal(document.documentElement.dir,"ltr");assert.equal(ids.flowCount.textContent,"2/6");assert.equal(steps[3].children[".step-number"].textContent,"4");assert.equal(ids.flowPanel.hidden,false);assert(translations.every(n=>n.textContent&&n.textContent!=="undefined"));assert(checks[0].checked&&checks[3].checked);
ids.flowTab.events.keydown({key:"Home",preventDefault(){}});assert(ids.toolsTab.focused);assert.equal(ids.flowPanel.hidden,true);ids.flowTab.events.click();assert.equal(ids.flowCount.textContent,"2/6");
ids.resetFlow.events.click();assert.equal(ids.flowCount.textContent,"0/6");assert(ids.resetFlow.disabled);assert(steps.every(s=>s.dataset.done==="false"));
ids.language.events.click();assert.equal(ids.flowCount.textContent,"٠/٦");assert.equal(steps[5].children[".step-number"].textContent,"٦");assert.equal(document.documentElement.dir,"rtl");
console.log("PASS: four verified tool routes, safe separate-tab links, Arabic NTRP list styling, bilingual tab navigation and temporary six-step progress/reset in mocked DOM");

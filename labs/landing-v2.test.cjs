// node --test labs/landing-v2.test.cjs — built guest view, no network or account.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const index = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const markup = index.split('<template id="club-template">')[1].split('</template>')[0];

test('the built landing uses root-relative assets, unchanged booking targets and both doors', () => {
  assert.ok(markup.includes('href="#login"') && markup.includes('href="#v"'));
  assert.equal(markup.match(/href="labs\/book\.html"/g).length, 8);
  assert.ok(!markup.includes('href="../') && !markup.includes('src="../'));
  const images = Array.from(markup.matchAll(/(?:src|srcset)="(assets\/[^"]+)"/g));
  assert.ok(images.length > 8);
  for (const [, file] of images) assert.ok(fs.existsSync(path.resolve(__dirname, '..', file)), file);
});

function shell() {
  const calls = [];
  const context = {
    route: () => context.hash,
    hash:'', ME:null, GEN:null, isCoach:false, loginErr:'', LANG:'ar',
    app: { attachShadow(){}, appendChild(){}, setAttribute(){}, removeAttribute(){} },
    document: {
      documentElement:{}, body:{classList:{ add(){},remove(){} }},
      getElementById: () => ({content:{cloneNode(){return {}}}}),
      createElement: () => ({setAttribute(){},attachShadow:()=>({appendChild(){}})})
    },
    mountJewelLanding() { calls.push('landing'); return () => calls.push('close'); },
    setLang(){}, headerHTML(){return ''}, langBtn(){return ''}, lxWordmarkStatus(){},
    mlIsRoute(){return false}, lxReveal(){}, jrInit(){}, initScrolly(){}, initMatch(){}
  };
  for (const name of ['coachLoginHTML','coachHTML','girlHTML','visitorHTML','loginHTML','entryHTML','joinHTML']) {
    context[name] = () => {calls.push(name); return '';};
  }
  // Evaluate the actual dispatcher, without executing the app startup or any sign-in code.
  const render = index.slice(index.indexOf('function render(){'),index.indexOf('function headerHTML('));
  const mount = index.slice(index.indexOf('var closeClubHome;'),index.indexOf('function coachLoginHTML()'));
  vm.runInNewContext(mount + render,context);
  return {calls,go(hash,state={}) { Object.assign(context,{hash},state);context.render(); }};
}

test('anonymous page survives a data refresh, then unmounts on account and court links', () => {
  const {calls,go} = shell();
  go(''); go(''); go('login'); go(''); go('v'); go('v-grips'); go('join');
  assert.deepEqual(calls,['landing','close','loginHTML','landing','close','visitorHTML','visitorHTML','joinHTML']);
});
test('coach access is still gated and active members keep their existing views', () => {
  const {calls,go} = shell();
  go('coach'); go('coach',{isCoach:true}); go('',{isCoach:false,ME:{},GEN:{}});
  go('home'); go('bookings'); go('gym'); go('coach'); go('v-rules');
  assert.deepEqual(calls,['coachLoginHTML','coachHTML','girlHTML','girlHTML','girlHTML','girlHTML','coachLoginHTML','visitorHTML']);
});
test('an unavailable guest component leaves the legacy entry accessible', () => {
  const {calls,go} = shell();
  go('',{mountJewelLanding:undefined});
  assert.deepEqual(calls,['entryHTML']);
});

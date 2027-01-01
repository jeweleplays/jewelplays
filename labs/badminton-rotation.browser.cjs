// Optional real-browser acceptance check for Claude. Requires Playwright + installed Chromium.
// Run: node labs/badminton-rotation.browser.cjs [screenshot-directory]
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {chromium}=require('playwright');
const output=process.argv[2]||path.join(os.tmpdir(),'jewel-rotation-previews');
const permitted=new Set(['badminton-rotation.html','badminton-rotation-core.js']);
const server=http.createServer(async(req,res)=>{
 const file=new URL(req.url,'http://127.0.0.1').pathname.slice(1);
 if(!permitted.has(file)){res.writeHead(404);res.end();return;}
 try{res.writeHead(200,{'Content-Type':file.endsWith('.js')?'application/javascript; charset=utf-8':'text/html; charset=utf-8'});res.end(await fs.readFile(path.join(__dirname,file)));}
 catch{res.end();}
});
(async()=>{
 await fs.mkdir(output,{recursive:true});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
  for(const viewport of [{width:390,height:844},{width:844,height:390}]){
   const label=viewport.width+'x'+viewport.height;
   const context=await browser.newContext({viewport,permissions:['clipboard-read','clipboard-write']});
   const page=await context.newPage(),jsErrors=[],resourceErrors=[];
   page.on('pageerror',e=>jsErrors.push(e.message));
   page.on('console',msg=>{if(msg.type()==='error'){const location=msg.location();if(location.url?.includes('fonts.googleapis.com')||location.url?.includes('fonts.gstatic.com')||msg.text().includes('net::'))resourceErrors.push(msg.text());else jsErrors.push(msg.text());}});
   page.on('requestfailed',r=>resourceErrors.push(r.url()+' '+r.failure()?.errorText));
   await page.goto('http://127.0.0.1:'+server.address().port+'/badminton-rotation.html');
   await page.evaluate(()=>document.fonts.ready);
   const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal page overflow '+label);
   await noOverflow();
   assert.equal(await page.locator('#clock').textContent(),'04:00');
   assert.equal(await page.locator('#plannedTime').textContent(),'١٦ د');
   await page.screenshot({path:path.join(output,label+'-ar.png'),fullPage:true});
   await page.locator('#language').click();await noOverflow();
   assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
   assert.equal(await page.locator('#plannedTime').textContent(),'16 min');
   await page.screenshot({path:path.join(output,label+'-en.png'),fullPage:true});
   await page.locator('#settings summary').click();
   await page.locator('#players').fill('8');await page.locator('#courts').fill('2');
   await page.locator('#minutes').fill('1');await page.locator('#rounds').fill('2');
   await page.locator('#configForm button[type=submit]').click();
   assert.equal(await page.locator('#currentCourts .court').count(),2);
   await noOverflow();
   await page.locator('#start').click();await page.waitForTimeout(1150);await page.locator('#start').click();
   assert.equal(await page.locator('#phase').textContent(),'Paused');
   page.once('dialog',d=>d.dismiss());await page.locator('#complete').click();
   assert.equal(await page.locator('#completedRounds').textContent(),'0 / 2');
   page.once('dialog',d=>d.accept());await page.locator('#complete').click();
   assert.equal(await page.locator('#completedRounds').textContent(),'1 / 2');
   await page.locator('#undo').click();assert.equal(await page.locator('#completedRounds').textContent(),'0 / 2');
   await page.locator('#participation summary').click();
   await page.locator('#schedule summary').click();await noOverflow();
   await page.locator('#copy').click();
   const result=await page.evaluate(async()=>navigator.clipboard.readText());
   assert.match(result,/Player 8: 0 \/ 2/);
   assert.deepEqual(jsErrors,[],'JS errors on '+label);
   console.log(label,'AR/EN + controls OK; font/resource failures:',resourceErrors);
   await context.close();
  }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

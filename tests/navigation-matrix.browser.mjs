// Local production builds only. Run one matrix at a time with the delay fixture.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { createServerClient } from "@supabase/ssr";

const env = process.env;
const origins = env.KAIZ_BENCHMARK_ORIGINS.split(",").map(value => new URL(value));
const api = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
for (const url of [...origins, api]) assert.equal(url.hostname,"127.0.0.1");
const fixture = new URL("/__kaiz_fixture", api);
const runs = Number(env.KAIZ_BENCHMARK_RUNS ?? 5);
const {chromium} = await import(pathToFileURL(env.KAIZ_PLAYWRIGHT_MODULE).href);
const foundation = "/roadmaps/foundation";
const lesson = foundation+"/lessons/v2%3A";
const first = lesson+"python-basics";
const learn = "/learn?track=coding-ai&open=programming,python";
const cases = [
  ["Home → Roadmaps","/","/roadmaps","AI Olympiad Roadmaps","main progress"],
  ["Roadmaps → Foundation","/roadmaps",foundation,"Foundation AI Olympiad Roadmap","main progress"],
  ["Foundation → Lesson",foundation, first,"Write and trace short programs"],
  ["Lesson → Next",first,lesson+"python-loops","Loops and string processing"],
  ["Lesson → Module 2",first,lesson+"practice-io","Input, output and decisions"],
  ["Lesson → Roadmap",first,foundation,"Foundation AI Olympiad Roadmap","main progress"],
  ["Learn → Topic",learn,"/learn/python-fundamentals","Python Fundamentals"],
  ["Learn → Practice","/learn","/problems","Problems",'main [aria-label="Personal task totals"]'],
  ["Practice → Problem","/problems","/problems/qa-baseline","Local benchmark problem",'main [aria-label="My task status"]'],
  ["Practice → Olympiads","/problems","/competitions","Competitions"],
  ["Olympiads → Competition","/competitions","/competitions/kaiz-benchmark-0","Local benchmark edition 0"],
  ["Community → Discussion","/discussions","/discussions/","Local benchmark discussion"],
  ["Header → My Learning","/","/dashboard","My learning",'main [aria-label="Overall learning progress"]'],
  ["Header → Strategist","/","/strategist","Personal AI Strategist"],
];
const cookies = new Map();
const client = createServerClient(api.origin,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{
  cookies:{getAll:()=>[...cookies.values()],setAll:rows=>rows.forEach(row=>cookies.set(row.name,row))},
});
assert.ifError((await client.auth.signInWithPassword({email:env.KAIZ_TEST_EMAIL,password:env.KAIZ_TEST_PASSWORD})).error);
const plan = env.KAIZ_BENCHMARK_DELAY ? {auth:{ms:80},db:{ms:80},progress:{ms:80}} : {};
const configure = () => fetch(fixture,{method:"POST",body:JSON.stringify(plan)});
const browser = await chromium.launch({executablePath:env.KAIZ_CHROMIUM});
const profile = {offline:false,latency:40,downloadThroughput:3750000,uploadThroughput:1250000};
const unlimited = {offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1};
async function pair(origin,member,scenario,run) {
  const [name,from,target,title,privateState] = scenario;
  const context = await browser.newContext({baseURL:origin.href,viewport:{width:1440,height:960},reducedMotion:"reduce"});
  if(member) await context.addCookies([...cookies.values()].filter(x=>x.value).map(({name,value})=>({name,value,url:origin.origin})));
  const page = await context.newPage();
  page.setDefaultTimeout(8500);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Performance.enable");
  const requests = new Map();
  cdp.on("Network.requestWillBeSent",({requestId,request})=>{
    const url = new URL(request.url);
    if(url.origin!==origin.origin) return;
    const headers = Object.keys(request.headers).map(h=>h.toLowerCase());
    requests.set(requestId,{rsc:headers.includes("rsc"),prefetch:headers.some(k=>k.includes("router")&&k.includes("prefetch")),bytes:0});
  });
  cdp.on("Network.loadingFinished",({requestId,encodedDataLength})=>{
    if(requests.has(requestId)) requests.get(requestId).bytes=encodedDataLength;
  });
  const cpu = async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(x=>[x.name,x.value]));
  const source = async()=>{
    await page.getByRole("banner").getByRole("link",{name:member?"My learning":"Sign in",exact:true}).waitFor();
    await page.locator("main h1:visible").first().waitFor();
    await page.waitForTimeout(100);
  };
  try {
    await configure();
    await page.goto(from);
    await source();
    const sourceTitle=await page.locator("main h1:visible").first().textContent();
    for(const phase of ["cold","warm"]){
      if(phase==="warm"){
        await cdp.send("Network.emulateNetworkConditions",unlimited);
        requests.clear();
        await page.goBack();
        await page.waitForFunction(text=>[...document.querySelectorAll("main h1")].some(h=>h.getClientRects().length&&h.textContent===text),sourceTitle);
        await source();
      }
      if(target==="/strategist") await page.locator('summary[aria-label="More navigation"]').click();
      if(target.endsWith("practice-io")){
        // Main has no cross-module lesson link. Do not compare a synthetic direct visit.
        if(!await page.locator("[data-curriculum-module]").count())return;
        await page.locator("[data-curriculum-module]:not([open])").first().locator("summary").first().click();
      }
      const selector=target==="/discussions/"?'main article h2 a[href^="/discussions/"]':
        target.startsWith("/learn/")?'#node-python-fundamentals':
        (name.startsWith("Header")||name==="Home → Roadmaps"||name==="Practice → Olympiads"?"header":"main")+' a[href="'+target+'"]';
      const link=page.locator(selector+":visible").first();
      await link.waitFor();
      await link.scrollIntoViewIfNeeded();
      await page.waitForTimeout(40);
      const sourcePrefetch=[...requests.values()].filter(r=>r.prefetch).length;
      await configure();
      requests.clear();
      await cdp.send("Network.emulateNetworkConditions",profile);
      const before=await cpu();
      await link.evaluate((node,{title,settled})=>{
        window.navSample=null;
        node.addEventListener("click",()=>{
          const start=performance.now();
          const visible=q=>[...document.querySelectorAll(q)].some(el=>el.getClientRects().length&&getComputedStyle(el).opacity!=="0");
          const sample={feedback:null,content:null,privateMs:null,pending:false};
          function frame(){
            const ms=Math.round(performance.now()-start);
            const loaded=[...document.querySelectorAll("main h1")].some(el=>el.getClientRects().length&&el.textContent.trim()===title);
            const pending=visible(".kaiz-navigation-pending,[data-route-loading]");
            if(pending)sample.pending=true;
            if(loaded||pending)sample.feedback??=ms;
            if(loaded)sample.content??=ms;
            if(loaded&&(!settled||visible(settled))){
              if(settled)sample.privateMs=ms;
              window.navSample=sample;
            }else requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
        },{capture:true,once:true});
      },{title,settled:member?(target.includes("/lessons/")?'section[aria-label="Lesson completion"] form button':privateState):undefined});
      await link.click();
      await page.waitForFunction(()=>window.navSample!==null);
      await page.locator(".kaiz-navigation-pending").waitFor({state:"hidden"});
      const sample=await page.evaluate(()=>window.navSample);
      const after=await cpu();
      await page.waitForTimeout(150);
      const calls=(await (await fetch(fixture)).json()).filter(c=>!c.browser);
      const rows=[...requests.values()];
      const ms=k=>Math.round((after[k]-before[k])*1000);
      const sum=list=>list.reduce((n,row)=>n+row.bytes,0);
      console.log(JSON.stringify({app:origin.port,member,name,phase,run,...sample,
        sourcePrefetch,prefetch:rows.filter(r=>r.prefetch).length,rsc:rows.filter(r=>r.rsc&&!r.prefetch).length,
        bytes:sum(rows),rscBytes:sum(rows.filter(r=>r.rsc)),script:ms("ScriptDuration"),layout:ms("LayoutDuration")+ms("RecalcStyleDuration"),
        auth:calls.filter(c=>c.endpoint==="auth").length,db:calls.filter(c=>c.relation).length,dbBytes:sum(calls.filter(c=>c.relation)),
        trace:calls.map(c=>[c.relation??c.endpoint,c.started-calls[0].started,c.elapsedMs,c.status])}));
    }
  }catch(error){
    console.error(origin.port,member,name,run,error.message.slice(0,250),await page.locator("main h1").allTextContents());
    process.exitCode=1;
  }finally{await context.close();}
}
try {
  for(let i=0;i<runs;i++) for(const scenario of cases) for(const member of [false,true]){
    if(!member&&(scenario[2]==="/dashboard"||env.KAIZ_MEMBERS_ONLY==="1"))continue;
    if(env.KAIZ_CASES&&!new RegExp(env.KAIZ_CASES).test(scenario[0]))continue;
    for(const origin of i%2?[...origins].reverse():origins) await pair(origin,member,scenario,i);
  }
} finally {
  await browser.close();
  await fetch(fixture,{method:"POST",body:"{}"});
}

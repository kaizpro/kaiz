import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {createClient} from "@supabase/supabase-js";
import {loadTypescript} from "./helpers/load-typescript.mjs";

const base=new URL(process.env.KAIZ_LEARNING_URL??"http://127.0.0.1:3103");
const api=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
for(const url of [base,api])assert.ok(["localhost","127.0.0.1"].includes(url.hostname),"Disposable local QA only");
const publicKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey=process.env.KAIZ_LOCAL_SERVICE_KEY;
assert.ok(publicKey&&serviceKey,"Provide the disposable local Supabase keys");
const setup={auth:{persistSession:false,autoRefreshToken:false}};
const admin=createClient(api.origin,serviceKey,setup);
const {chromium}=await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const {getUnit,unitHref}=loadTypescript()("lib/learning/curriculum-v2/index.ts");
const users=[];
let browser;
try {
  for(const label of ["owner","other"]){
    const email=`curriculum-v2-${label}-${randomBytes(5).toString("hex")}@example.test`;
    const password=randomBytes(24).toString("base64url");
    const result=await admin.auth.admin.createUser({email,password,email_confirm:true,role:"authenticated"});
    assert.ifError(result.error);
    const client=createClient(api.origin,publicKey,setup);
    users.push({email,password,id:result.data.user.id,client});
    assert.ifError((await client.auth.signInWithPassword({email,password})).error);
  }
  const [owner,other]=users;
  const legacy=await owner.client.rpc("set_learning_completion",{p_roadmap_id:"beginner",p_lesson_id:"python-algebra:python-fundamentals",p_completed:true});
  assert.ifError(legacy.error);
  browser=await chromium.launch({executablePath:process.env.KAIZ_CHROMIUM,headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const unit=unitHref(getUnit("dls-cnn"));
  async function signIn(origin,path){
    await page.goto(new URL(`/auth/login?next=${encodeURIComponent(path)}`,origin).href);
    await page.getByLabel("Email",{exact:false}).fill(owner.email);
    await page.getByLabel("Password",{exact:true}).fill(owner.password);
    await page.getByRole("button",{name:"Sign in",exact:true}).click();
    await page.waitForURL(url=>decodeURIComponent(url.pathname)===decodeURIComponent(path));
  }
  await signIn(base,unit);
  const mark=page.getByRole("button",{name:/Mark (?:as )?completed/}),undo=page.getByRole("button",{name:/Undo completion/});
  await mark.click();
  await undo.waitFor();
  await page.goto(new URL(unit+"?view=advanced",base).href);
  await undo.waitFor();
  await page.getByRole("navigation",{name:"Curriculum"}).getByRole("link",{name:"Advanced roadmap"}).waitFor();
  const key="v2:dls-cnn";
  const visible=await owner.client.from("learning_progress").select("roadmap_id,lesson_id,completed_at").eq("lesson_id",key);
  assert.ifError(visible.error);
  assert.equal(visible.data.length,1);
  assert.equal(visible.data[0].roadmap_id,"advanced");
  assert.ok(visible.data[0].completed_at);
  const isolation=await other.client.from("learning_progress").select("lesson_id").eq("user_id",owner.id);
  assert.ifError(isolation.error);
  assert.deepEqual(isolation.data,[]);
  const duplicate=await owner.client.rpc("set_learning_completion",{p_roadmap_id:"advanced",p_lesson_id:key,p_completed:true});
  assert.ifError(duplicate.error);
  const alias=await owner.client.rpc("set_learning_completion",{p_roadmap_id:"computer-vision",p_lesson_id:key,p_completed:true});
  assert.equal(alias.error?.code,"22023");
  await page.goto(new URL("/roadmaps/computer-vision",base).href);
  await page.getByText(/1 \/ \d+ units complete · \d+% · 10 Learning XP/).waitFor();
  await page.goto(new URL("/roadmaps/advanced",base).href);
  await page.getByText(/1 \/ \d+ units complete · \d+% · 10 Learning XP/).waitFor();
  await page.goto(new URL("/dashboard",base).href);
  await page.getByRole("heading",{name:"My learning",exact:true}).waitFor();
  await page.getByText("20 Learning XP",{exact:true}).waitFor();
  const header=page.locator("header").filter({has:page.locator(".atlas-inline-account")});
  await header.locator(".atlas-inline-account").getByRole("button",{name:"Sign out"}).waitFor();
  await page.getByText("Core units logged",{exact:true}).waitFor();
  await page.getByText("Extended units logged",{exact:true}).waitFor();
  await page.getByText("Previous curriculum · 1 completed · 10 Learning XP",{exact:true}).click();
  await page.getByRole("link",{name:"Beginner · Python fundamentals",exact:false}).waitFor();
  assert.ok(await page.evaluate(()=>window.scrollY)>0,"Opening the off-screen disclosure scrolls the viewport");
  assert.equal(Math.round((await header.boundingBox()).y),0,"The sticky header stays at the viewport top while scrolled");
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await page.waitForFunction(()=>window.scrollY===0);
  await page.mouse.move(0,0);
  assert.equal(Math.round((await header.boundingBox()).y),0,"Restored viewport starts with the header");
  if(process.env.KAIZ_SCREENSHOTS){
    await page.screenshot({path:join(process.env.KAIZ_SCREENSHOTS,"my-learning-authenticated.png"),fullPage:true,animations:"disabled"});
    await page.screenshot({path:join(process.env.KAIZ_SCREENSHOTS,"my-learning-viewport.png"),animations:"disabled"});
  }
  const legacyBase=process.env.KAIZ_LEGACY_URL && new URL(process.env.KAIZ_LEGACY_URL);
  if(legacyBase){
    assert.ok(["localhost","127.0.0.1"].includes(legacyBase.hostname));
    await signIn(legacyBase,"/dashboard");
    await page.getByText("10 Learning XP",{exact:true}).first().waitFor();
    assert.equal(await page.getByText("20 Learning XP",{exact:true}).count(),0,"Legacy UI counts the 40 legacy identities only");
    const lesson="/roadmaps/beginner/lessons/python-algebra%3Apython-functions";
    await page.goto(new URL(lesson,legacyBase).href);
    await mark.click();
    await undo.waitFor();
    await undo.click();
    await mark.waitFor();
  }
  await page.goto(new URL(unit,base).href);
  await undo.click();
  await mark.waitFor();
  await page.reload();
  await mark.waitFor();
  await page.goto(new URL("/dashboard",base).href);
  assert.equal(await page.getByText("20 Learning XP",{exact:true}).count(),0);
  await page.getByText("Previous curriculum · 1 completed · 10 Learning XP",{exact:true}).waitFor();
  for(const [id,track] of [["python-basics","foundation"],["khan-limits","mathematics"],["dls-embeddings","nlp"]]){
    const lesson=getUnit(id);
    const href=unitHref(lesson);
    await page.goto(new URL(track==="nlp"?href.replace("/advanced/","/nlp/"):href,base).href);
    assert.equal(decodeURIComponent(new URL(page.url()).pathname),decodeURIComponent(href));
    await mark.click();
    await undo.waitFor();
    const saved=await owner.client.from("learning_progress").select("roadmap_id,completed_at").eq("lesson_id",`v2:${id}`).single();
    assert.ifError(saved.error);
    assert.equal(saved.data.roadmap_id,lesson.storageRoadmap);
    assert.ok(saved.data.completed_at);
    if(track==="nlp"){
      await page.goto(new URL(href+"?view=advanced",base).href);
      await undo.waitFor();
      await page.goto(new URL("/dashboard",base).href);
      await page.getByText("20 Learning XP",{exact:true}).waitFor();
      await page.goto(new URL(href,base).href);
    }
    await undo.click();
    await mark.waitFor();
  }
  console.log(JSON.stringify({status:"PASS",temporaryUsers:users.length,legacyXp:true,completionUndo:true,canonicalSpecializationXp:true,foundationAndMathematics:true,privateReadIsolation:true,settledHeader:true,oldApplication:Boolean(legacyBase)}));
} finally {
  if(browser)await browser.close();
  for(const user of users)assert.ifError((await admin.auth.admin.deleteUser(user.id)).error);
}

// Production build with navigation-delay.fixture.mjs and disposable local Supabase.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { loadTypescript } from "./helpers/load-typescript.mjs";

const base = new URL(process.env.KAIZ_LEARNING_URL);
const api = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
for (const url of [base,api]) assert.equal(url.hostname,"127.0.0.1");
const fixture = new URL("/__kaiz_fixture",api);
async function configure(plan) {
  const result = await fetch(fixture,plan ? {method:"POST",body:JSON.stringify(plan)} : {});
  assert.ok(result.ok);
  return result.json();
}
await configure({});
const output = process.env.KAIZ_SCREENSHOTS ?? "work/lesson-review";
await mkdir(output,{recursive:true});
const {chromium} = await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const {unitHref,getUnit} = loadTypescript()("lib/learning/curriculum-v2/index.ts");
const href = id => unitHref(getUnit(id));
const admin = createClient(api.href,process.env.KAIZ_LOCAL_SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const email = `lesson-${randomBytes(6).toString("hex")}@example.test`;
const password = randomBytes(22).toString("hex");
const {data,error} = await admin.auth.admin.createUser({email,password,email_confirm:true});
assert.ifError(error);
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.KAIZ_CHROMIUM});
  const page = await browser.newPage({baseURL:base.href,viewport:{width:1440,height:1024},reducedMotion:"reduce",colorScheme:"light"});
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  page.setDefaultTimeout(12000);
  const area = page.getByRole("region",{name:"Lesson completion"});
  const mark = area.getByRole("button",{name:/Mark as completed/});
  const undo = area.getByRole("button",{name:/Undo completion/});
  const menu = page.getByRole("navigation",{name:"Curriculum",exact:true});
  const shot = async name => {
    await page.mouse.move(0,0);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));
      window.scrollTo({top:0,behavior:"instant"});
    });
    await page.screenshot({path:join(output,name+".png"),fullPage:true,animations:"disabled"});
  };
  await page.goto("/auth/login?next="+encodeURIComponent(href("python-basics")));
  await page.getByLabel("Email",{exact:true}).fill(email);
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await mark.waitFor();
  await page.getByRole("banner").getByRole("link",{name:"My learning"}).waitFor();
  await shot("01-foundation-lesson");
  const active = menu.locator('[aria-current="page"]');
  assert.equal(await active.getAttribute("href"),href("python-basics"));
  await menu.locator("summary").nth(1).press("Enter");
  await menu.getByRole("link",{name:/2\.1/}).waitFor();
  await shot("02-expanded-navigation");
  await menu.locator("summary").nth(1).press("Enter");
  const more = page.locator("summary").filter({hasText:"Additional materials (2)"});
  await more.press("Enter");
  await page.locator('main a[href*="docs.python.org"]').first().waitFor();
  await shot("03-additional-materials");
  await more.press("Enter");

  await configure({save:{fail:true,ms:650}});
  await mark.click();
  await area.getByRole("button",{name:"Saving…",disabled:true}).waitFor();
  await area.getByRole("alert").getByText(/Change not saved/).waitFor();
  await shot("04-failed-save");
  await configure({save:{loseResponse:true}});
  await mark.click();
  await undo.waitFor();
  const calls = await configure();
  assert.equal(calls.filter(c=>c.endpoint==="save").length,1);
  assert.ok(calls.some(c=>c.endpoint==="progress"&&c.scopedLesson));
  await configure({});
  await page.reload();
  await undo.waitFor();
  await shot("05-completed");
  await menu.getByRole("link",{name:/1\.2 Loops/}).click();
  await mark.waitFor();
  await menu.getByRole("link",{name:/1\.1 Write/}).click();
  await undo.waitFor();
  await menu.getByRole("link",{name:"Foundation roadmap"}).click();
  await page.getByText(/1 \/ 15 units complete/).waitFor();
  const recommended = page.locator("main a:has([data-recommended-unit])");
  const row = await recommended.boundingBox();
  const indicator = await recommended.locator('svg[aria-label="Not completed"]').boundingBox();
  assert.ok(indicator.x > row.x + row.width * .8, "Recommended marker stays in the status column");
  await shot("06-foundation-roadmap");
  await page.goto("/dashboard");
  await page.getByText("10 Learning XP",{exact:true}).waitFor();
  await page.goto(href("python-basics"));
  await undo.click();
  await mark.waitFor();
  await page.reload();
  await mark.waitFor();
  await page.goto("/dashboard");
  await page.getByText("0 Learning XP",{exact:true}).waitFor();
  await page.goto(href("python-basics"));
  await mark.waitFor();
  await configure({save:{fail:true},progress:{fail:true}});
  await mark.click();
  await area.getByRole("button",{name:"Check saved progress"}).waitFor();
  assert.equal(await mark.count(),0);
  await configure({});
  await area.getByRole("button",{name:"Check saved progress"}).click();
  await mark.waitFor();

  await page.setViewportSize({width:1280,height:640});
  await configure({progress:{ms:2000}});
  await page.goto(href("nlp-external-practice")+"?view=advanced");
  await mark.waitFor();
  await page.waitForFunction(() => {
    const menu = document.querySelector('nav[aria-label="Curriculum"]');
    const row = menu?.querySelector('a[aria-current="page"]')?.getBoundingClientRect();
    const panel = menu?.getBoundingClientRect();
    return row && row.bottom <= panel.bottom + 1 && row.top >= panel.top && window.scrollY === 0;
  });
  await configure({});
  await shot("late-advanced");
  await page.goto(href("dls-nlp-evaluation"));
  await mark.waitFor();
  await shot("long-title");

  let cases = 0;
  for (const [path, name] of [[href("python-basics"),"python"],[href("dls-cnn"),"dls"],
    [href("mit-single-e3"),"mathematics"],["/learn/python-fundamentals","topic"]]) {
    await page.goto(path);
    if (name!=="topic") await mark.waitFor();
    else assert.equal(await area.count(),0);
    for (const theme of ["light","dark"]) {
      await page.evaluate(value=>document.documentElement.className=value,theme);
      for (const width of [1440,1280,1024,768,390,320]) {
        await page.setViewportSize({width,height:width>850?1024:844});
        for (const scale of [100,200]) {
          const size = await page.evaluate(async value=>{
            document.documentElement.style.fontSize=value+"%";
            await document.fonts.ready;
            return document.documentElement.scrollWidth;
          },scale);
          assert.ok(size<=width+1,`${name} ${theme} ${width} ${scale}% overflow ${size}`);
          cases++;
          if (scale===200 && name==="python" && theme==="light" && [320,1440].includes(width)) {
            assert.ok(await menu.getByRole("button",{name:"Lessons"}).isVisible());
            await shot("large-text-"+width);
          }
          if (scale===100 && name==="dls" && theme==="dark" && width===768) await shot("tablet-dark");
          if (width===1440 && scale===100 && name!=="python" && theme==="light") await shot(name);
          if (name==="python" && scale===100 && ((width===1440 && theme==="dark")||width===390)) {
            await shot(`python-${width}-${theme}`);
            if (width===390) {
              const toggle=menu.getByRole("button",{name:"Lessons"});
              await toggle.press("Enter");
              await active.waitFor();
              await shot(`menu-${width}-${theme}`);
              await toggle.press("Enter");
            }
          }
        }
      }
    }
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({status:"PASS",cases,pending:true,failedSave:true,lostResponse:true,failedReconciliation:true,sidebar:true,refreshAndXp:true}));
} finally {
  await configure({});
  if (browser) await browser.close();
  assert.ifError((await admin.auth.admin.deleteUser(data.user.id)).error);
}

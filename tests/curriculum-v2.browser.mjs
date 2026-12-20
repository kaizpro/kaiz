import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {loadTypescript} from "./helpers/load-typescript.mjs";

const base=new URL(process.env.KAIZ_LEARNING_URL??"http://127.0.0.1:3103");
assert.ok(["localhost","127.0.0.1"].includes(base.hostname));
const screenshots=process.env.KAIZ_SCREENSHOTS??"work/curriculum-v2";
await mkdir(screenshots,{recursive:true});
const {chromium}=await import(pathToFileURL(process.env.KAIZ_PLAYWRIGHT_MODULE).href);
const {getUnit,unitHref,units,legacyLessons}=loadTypescript()("lib/learning/curriculum-v2/index.ts");
const browser=await chromium.launch({executablePath:process.env.KAIZ_CHROMIUM,headless:true});
const paths=[
  ["homepage","/","Train for AI olympiads."],
  ["overview","/roadmaps","AI Olympiad Roadmaps"],
  ["foundation","/roadmaps/foundation","Foundation AI Olympiad Roadmap"],
  ["beginner","/roadmaps/beginner","Beginner AI Olympiad Roadmap"],
  ["intermediate","/roadmaps/intermediate","Intermediate AI Olympiad Roadmap"],
  ["advanced","/roadmaps/advanced","Advanced AI Olympiad Roadmap"],
  ["mathematics","/roadmaps/mathematics","Mathematics for AI"],
  ["computer-vision","/roadmaps/computer-vision","Computer Vision"],
  ["nlp","/roadmaps/nlp","NLP"],
  ["dls-vision",unitHref(getUnit("dls-cnn")),"Convolutional and fully connected networks"],
  ["dls-nlp",unitHref(getUnit("dls-transformer")),"The Transformer architecture"],
];
const errors=[];
try {
  for(const [width,height] of [[1440,1000],[375,812],[320,720]])for(const theme of ["light","dark"]){
    const context=await browser.newContext({viewport:{width,height},reducedMotion:"reduce"});
    await context.addInitScript(value=>localStorage.setItem("theme",value),theme);
    const page=await context.newPage();
    page.on("pageerror",error=>errors.push(error.message));
    for(const [name,href,title] of paths){
      const response=await page.goto(new URL(href,base).href);
      assert.equal(response.status(),200,href);
      await page.getByRole("heading",{level:1,name:title,exact:true}).waitFor();
      await page.locator(`html.${theme}`).waitFor({state:"attached"});
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} overflow at ${width} ${theme}`);
      assert.equal(await page.getByRole("progressbar").count(),0,"Guest has no private progress");
      if(name==="homepage"){
        const level=page.getByRole("button",{name:"Foundation",exact:true});
        assert.equal(await level.getAttribute("aria-pressed"),"true");
        await page.getByRole("link",{name:/Foundation.*Write and trace short programs/}).waitFor();
        await page.getByRole("button",{name:"Beginner",exact:true}).click();
        await page.getByRole("link",{name:/Beginner.*Think in NumPy arrays/}).waitFor();
        await level.click();
      }
      if(name==="overview"){
        assert.equal(await page.getByRole("region",{name:/roadmap progress/}).count(),4);
        for(const [profile,next] of [
          ["Complete Beginner","Write and trace short programs"],
          ["Competitive Programmer","Use Python in a notebook"],
          ["Mathematics Olympiad Student","Loops, functions and debugging"],
          ["Existing AI Student","Build a scalar computation graph"],
        ]){
          const button=page.getByRole("button",{name:profile,exact:true});
          await button.click();
          assert.equal(await button.getAttribute("aria-pressed"),"true");
          await page.getByRole("link",{name:new RegExp("^\\d+\\.\\d+ "+next)}).waitFor();
        }
        if(width===1440&&theme==="light")await page.screenshot({path:join(screenshots,"entry-recommendations.png"),fullPage:true});
        await page.getByRole("button",{name:"Complete Beginner",exact:true}).click();
      }
      if(name==="intermediate"){
        const unit=page.locator("[data-curriculum-module]").getByRole("link",{name:/1.1 Build a scalar computation graph/});
        assert.equal(await unit.getAttribute("href"),unitHref(getUnit("micrograd-graphs")));
      }
      if(name.startsWith("dls-")){
        await page.getByRole("heading",{name:"Study",exact:true}).waitFor();
        await page.locator('main a[href*="github.com"]').first().waitFor();
        await page.getByRole("heading",{name:"Practice",exact:true}).waitFor();
      }
      if(width!==320)await page.screenshot({path:join(screenshots,`${name}-${width}-${theme}.png`),fullPage:true,animations:"disabled"});
      if(width===320){
        await page.addStyleTag({content:"html { font-size: 200% !important; }"});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} overflow at 200% text in ${theme}`);
      }
    }
    await context.close();
  }
  const context=await browser.newContext();
  const page=await context.newPage();
  for(const [href,text] of [
    ["/start/foundation","Foundation AI Olympiad Roadmap"],
    ["/roadmaps/beginner?view=legacy","Previous Beginner roadmap"],
    ["/roadmaps/beginner?view=map","Beginner Skill Atlas"],
    ["/learn/python-fundamentals","Python Fundamentals"],
    ["/learn/cpp-fundamentals","C++ Fundamentals"],
  ]){
    const response=await page.goto(new URL(href,base).href);
    assert.equal(response.status(),200,href);
    await page.getByRole("heading",{level:1,name:text,exact:false}).waitFor();
  }
  const alias=await page.goto(new URL("/roadmaps/computer-vision/lessons/v2%3Adls-cnn",base).href);
  assert.equal(alias.status(),200);
  assert.equal(decodeURIComponent(new URL(page.url()).pathname),decodeURIComponent(unitHref(getUnit("dls-cnn"))));
  const allLessons=[...units.map(unitHref),...legacyLessons.map(lesson=>lesson.href)];
  for(let offset=0;offset<allLessons.length;offset+=12){
    await Promise.all(allLessons.slice(offset,offset+12).map(async href=>{
      const response=await context.request.get(new URL(href,base).href);
      assert.equal(response.status(),200,href);
      assert.match(await response.text(),/<h1[^>]*>/,href);
    }));
  }
  assert.equal((await context.request.get(new URL("/roadmaps/nlp/lessons/v2%3Adls-cnn",base).href)).status(),404);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({status:"PASS",viewportThemeCases:paths.length*6,curriculumAndLegacyLessons:allLessons.length,screenshots}));
} finally {await browser.close();}

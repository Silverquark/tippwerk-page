const {webkit,chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
async function test(type){
  const browser=await type.launch(type===chromium?{channel:'chrome'}:{})
  try{
    const page=await browser.newPage({reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await page.route('https://demo.test/**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
    for(const file of ['index','en','privacy','privacy-en']){
      await page.goto('https://demo.test/'+file+'.html')
      await page.evaluate(()=>document.fonts.ready)
      for(const [width,height] of [[320,568],[375,667],[393,852],[768,1024],[851,800],[1280,800],[1536,864]]){
        await page.setViewportSize({width,height})
        const issues=await page.evaluate(()=>{
          const out=[]
          if(document.body.scrollWidth>innerWidth)out.push('horizontal overflow')
          const links=[...document.querySelectorAll('header a,footer a,.themes button')]
          for(const [i,a] of links.entries()){
            const r=a.getBoundingClientRect()
            if(!r.width||r.left<0||r.right>innerWidth+.5)out.push(a.textContent)
            for(const b of links.slice(i+1)){
              const q=b.getBoundingClientRect()
              if(q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top)out.push(a.textContent+' overlaps '+b.textContent)
            }
          }
          return out
        })
        assert.deepEqual(issues,[],file+' '+width+' '+issues.join(', '))
        if(file.startsWith('privacy'))continue
        await page.locator('.themes button').last().click()
        await page.locator('#design .detail').click()
        const box=await page.locator('#demo .showcase').boundingBox()
        assert.ok(box.y>=-1&&box.y+box.height<=height+1,JSON.stringify({file,width,box}))
        assert.ok(await page.locator('#demo .keyboard.lilac').count())
      }
    }
    assert.deepEqual(errors,[])
    console.log(type.name(),'responsive layout OK')
  }finally{await browser.close()}
}
;(async()=>{for(const type of [webkit,chromium])await test(type)})()

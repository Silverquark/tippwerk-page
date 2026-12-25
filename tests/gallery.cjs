const {webkit,chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
async function test(type){
  const browser=await type.launch(type===chromium?{channel:'chrome'}:{})
  try{
    for(const [width,file] of [[320,'en'],[393,'index'],[1280,'index']]){
      const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'})
      const errors=[]
      page.on('pageerror',err=>errors.push(err.message))
      await page.route('https://demo.test/**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
      await page.goto('https://demo.test/'+file+'.html#funktionen')
      await page.waitForSelector('.erase .finger')
      assert.equal(await page.evaluate(()=>document.body.scrollWidth),width)
      const cursorSizes=await page.locator('.erase .finger,.glide .finger,.hide .finger').evaluateAll(nodes=>nodes.map(node=>node.offsetWidth))
      assert.equal(cursorSizes.length,3)
      assert.equal(new Set(cursorSizes).size,1)
      const widths=await page.locator('.zones .zone').evaluateAll(frames=>frames.map(frame=>{
        const area=frame.firstElementChild
        return area.getBoundingClientRect().width/frame.getBoundingClientRect().width
      }))
      assert.equal(widths.length,3)
      assert.ok(widths[0]>widths[1]&&widths[1]>widths[2]&&widths[2]>1)
      const phrase=page.locator('.erase .phrase')
      const frozen=await phrase.textContent()
      await page.waitForTimeout(150)
      assert.equal(await phrase.textContent(),frozen)
      await page.locator('.pause').click()
      await page.waitForFunction(value=>document.querySelector('.erase .phrase').textContent!==value,frozen)
      await page.locator('.pause').click()
      await page.locator('.gallery').press('ArrowRight')
      await page.waitForSelector('.prev:enabled')
      assert.equal(await page.locator('.gallery article').count(),7)
      assert.equal(await page.locator('.trackpad .lens').count(),0)
      assert.ok(await page.locator('.trackpad .excerpt').textContent())
      assert.equal(await page.locator('.trackpad .space .finger').count(),1)
      assert.equal(await page.locator('.learning .strip button').nth(1).getAttribute('data-word'),'Juna')
      for(let i=0;i<6&&await page.locator('.next').isEnabled();i++)await page.locator('.next').click()
      await page.waitForSelector('.next:disabled')
      assert.equal(await page.evaluate(()=>!!worker||!!engine),false)
      assert.deepEqual(errors,[])
      await page.close()
      console.log(type.name(),width,'gallery OK')
    }
  }finally{await browser.close()}
}
;(async()=>{for(const type of [webkit,chromium])await test(type)})()

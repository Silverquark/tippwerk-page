// Run with Playwright installed. Pass a Pages URL to test the published build.
const {chromium,webkit}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
async function test(browserType){
  const browser=await browserType.launch(browserType===chromium?{channel:'chrome'}:{})
  try{
    const page=await browser.newPage({viewport:{width:393,height:852},hasTouch:true})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    const local=!process.argv[2]
    if(local)await page.route('https://demo.test/**',r=>r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
    await page.goto((process.argv[2]||'https://demo.test/')+'index.html?v=10')
    await page.evaluate(()=>document.querySelector('#demo').scrollIntoView({behavior:'instant'}))
    const key=c=>page.locator('#demo .pad [data-key="'+c+'"]')
    const text=page.locator('#note')
    async function glide(word,offset=0){
      const pts=[]
      for(const c of word){
        const {x,y,width,height}=await key(c).boundingBox()
        pts.push([x+width/2+offset,y+height/2-offset])
      }
      await page.mouse.move(...pts[0])
      await page.mouse.down()
      for(const [x,y] of pts.slice(1))await page.mouse.move(x,y,{steps:7})
      assert.equal(await page.evaluate(()=>gesture.swiping),true)
      await page.waitForTimeout(100)
      assert.deepEqual(await page.evaluate(()=>[...demo.querySelectorAll('.strip button')].map(b=>b.dataset.word)),['','',''])
      await page.mouse.up()
    }
    const clear=()=>page.locator('#clear').tap()
    async function enter(prefix){
      await clear()
      for(const c of prefix)await key(c===' '?'Deutsch':c).tap()
    }
    await enter('Ich ')
    await glide('bin')
    assert.equal(await text.textContent(),'Ich bin ')
    await page.waitForFunction(()=>swipeReady&&stage==='neural',null,{timeout:60000})
    for(const [prefix,word,expected,offset] of [
      ['Ich ','bin','Ich bin ',0],['Ich ','bin','Ich bin ',6],
      ['In ','berlin','In Berlin ',0],['Ich ','habe','Ich habe ',0],['Das ','ist','Das ist ',0],
      ['Mein ','computer','Mein Computer ',0],['Ein ','kaffee','Ein Kaffee ',0]
    ]){
      await enter(prefix)
      await glide(word,offset)
      await page.waitForFunction(()=>waiting.size===0)
      assert.equal(await text.textContent(),expected)
      console.log(browserType.name(),expected,offset)
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
;(async()=>{for(const browser of [webkit,chromium])await test(browser)})()

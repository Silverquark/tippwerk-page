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
    assert.equal(await text.textContent(),'Ich bin')
    await page.waitForFunction(()=>swipeReady&&stage==='neural',null,{timeout:60000})
    assert.equal(await text.textContent(),'Ich bin')
    for(const [prefix,word,expected,offset] of [
      ['Ich ','bin','Ich bin ',0],['Ich ','bin','Ich bin ',6],
      ['In ','berlin','In Berlin ',0],['Ich ','habe','Ich habe ',0],['Das ','ist','Das ist ',0],
      ['Mein ','computer','Mein Computer ',0],['Ein ','kaffee','Ein Kaffee ',0]
    ]){
      await enter(prefix)
      await page.evaluate(()=>{
        window.changes=[]
        window.observer=new MutationObserver(()=>changes.push(note.textContent))
        observer.observe(note,{childList:true})
      })
      await glide(word,offset)
      await page.waitForFunction(()=>!pendingSwipe)
      assert.deepEqual(await page.evaluate(()=>{observer.disconnect();return changes}),[expected.trimEnd()])
      assert.equal(await text.textContent(),expected.trimEnd())
      console.log(browserType.name(),expected,offset)
    }
    // The same slightly off-centre turn should resolve using sentence context.
    await page.waitForFunction(()=>!!engine)
    for(const [prefix,expected] of [['Ich ','Ich bin'],['In ','In Bonn']]){
      await page.evaluate(prefix=>{
        write(prefix)
        const points=sample([centers.b,[centers.i[0]+22,26],centers.n])
        return commitSwipe(points,points.map((_,i)=>10*i))
      },prefix)
      assert.equal(await text.textContent(),expected)
    }
    await key('⌫').tap()
    assert.equal(await text.textContent(),'In ')
    await enter('Ich ')
    await page.evaluate(()=>{
      const lookup=dictionary
      dictionary=(...args)=>args[3]?new Promise(resolve=>{window.releaseSwipe=()=>resolve([{word:'bin',score:0},{word:'Bonn',score:0}])}):lookup(...args)
    })
    await glide('bin')
    await page.waitForFunction(()=>!!window.releaseSwipe)
    await key('d').tap()
    await key('a').tap()
    assert.equal(await text.textContent(),'Ich ')
    await page.evaluate(()=>releaseSwipe())
    assert.equal(await text.textContent(),'Ich bin da')
    await page.evaluate(()=>{window.releaseSwipe=null})
    await glide('bin')
    await page.waitForFunction(()=>!!window.releaseSwipe)
    await clear()
    await page.evaluate(()=>releaseSwipe())
    assert.equal(await text.textContent(),'')
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
;(async()=>{for(const browser of [webkit,chromium])await test(browser)})()

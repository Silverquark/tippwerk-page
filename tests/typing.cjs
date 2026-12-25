// Playwright smoke tests and a small set of native lmtest reference decisions.
const {webkit,chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
async function test(type,en){
  const browser=await type.launch(type===chromium?{channel:'chrome'}:{})
  try{
    const page=await browser.newPage({viewport:{width:393,height:852},hasTouch:true})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    // Chrome's DevTools transport cannot fulfill the full English file in
    // one message. Fetch small local chunks only in the intercepted test.
    if(!process.argv[2]&&en&&type===chromium){
      const model=require('node:fs').readFileSync(path.join(__dirname,'..','english.gguf'))
      const size=8*1024*1024
      await page.addInitScript(count=>{
        const original=globalThis.fetch
        globalThis.fetch=async function(url,...args){
          if(!String(url).endsWith('/english.gguf'))return original(url,...args)
          const parts=[]
          for(let i=0;i<count;i++)parts.push(await (await original('/chunk/'+i)).blob())
          return new Response(new Blob(parts))
        }
      },Math.ceil(model.length/size))
      await page.route('https://demo.test/chunk/*',r=>{
        const offset=Number(r.request().url().split('/').pop())*size
        return r.fulfill({body:model.subarray(offset,offset+size)})
      })
    }
    if(!process.argv[2])await page.route('https://demo.test/**',r=>r.request().url().includes('/chunk/')?r.fallback():r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname)}))
    await page.goto((process.argv[2]||'https://demo.test/')+(en?'en':'index')+'.html?v=9')
    await page.evaluate(()=>document.querySelector('#demo').scrollIntoView({behavior:'instant'}))
    assert.equal(await page.evaluate(()=>!!worker||!!engine),false)
    const state=()=>page.locator('.model-bar').getAttribute('data-state')
    const top=async()=> (await page.locator('#demo .keyboard').boundingBox()).y
    assert.equal(await state(),'idle')
    const initialTop=await top()
    if(!process.argv[2]&&!en){
      await page.route('**/deutsch.gguf',route=>route.abort(),{times:1})
      await page.locator('#demo .pad [data-key="H"]').tap()
      await page.waitForSelector('.model-bar[data-state="error"]')
      assert.equal(await page.locator('#note').textContent(),'H')
      assert.equal(await page.locator('#model').textContent(),'Erneut laden')
      await page.locator('#clear').tap()
    }
    await page.evaluate(()=>{
      window.states=[]
      new MutationObserver(records=>states.push(...records.map(r=>r.oldValue))).observe(modelBar,{
        attributes:true,attributeFilter:['data-state'],attributeOldValue:true
      })
    })
    await page.locator('#model').tap()
    await page.waitForFunction(()=>!!engine&&stage==='swift'&&ready,null,{timeout:60000})
    assert.equal(await state(),'active')
    assert.ok(await page.evaluate(()=>states.includes('loading')&&states.includes('starting')))
    assert.equal(await top(),initialTop)
    assert.ok(await page.locator('#model').isHidden())
    const key=c=>page.locator('#demo .pad [data-key="'+c+'"]')
    const note=()=>page.locator('#note').textContent()
    const clear=()=>page.locator('#clear').tap()
    const wait=()=>page.waitForFunction(()=>evaluated===revision)
    await key('123').tap()
    await key('#+=').tap()
    await key('[').tap()
    assert.equal(await note(),'[')
    await clear()
    if(en){
      await page.evaluate(()=>write('I am '))
      await wait()
      assert.ok(await page.evaluate(()=>demo.querySelectorAll('.strip button')[1].dataset.word))
      // The likeliest next word is no spelling correction.
      for(const text of ['I am goibg','I would like','Thank yiu']){
        await page.evaluate(t=>{taps=[];write(t)},text)
        await wait()
        assert.equal(await page.evaluate(()=>correction?.word),{'I am goibg':'going','Thank yiu':'you'}[text],text)
      }
      console.log(type.name(),'English predictions ready')
      return
    }
    // The German supplement is fetched on first input, even over a cold network.
    await page.waitForFunction(()=>supplementReady,null,{timeout:60000})
    for(const [text,centre,fix] of [
      ['Guten ','Abend'],['Ich bin ','nicht'],['Hal','Hallo','Hallo'],
      ['Hsllo','Hallo','Hallo'],['Das ist wikrlich','wirklich','wirklich'],
      ['Wie geht es','es'],['Tastat','Tastatur','Tastatur'],['Dsnke','Danke','Danke'],
      ['Ich möch','möchte','möchte'],['Ich habe','habe'],['Ich hbae','habe','habe'],
      ['Es gäbe','gäbe'],['Ich gehe aufden','auf den','auf den'],['Alter, du hast rchte','echte','echte'],['Ich möchte Kaf','Kaffee']
    ]){
      await page.evaluate(t=>{taps=[];write(t)},text)
      await wait()
      assert.deepEqual(await page.evaluate(()=>[demo.querySelectorAll('.strip button')[1].dataset.word,correction?.word]),[centre,fix],text)
    }
    await clear()
    for(const c of 'Hsllo')await key(c).tap()
    await key('Deutsch').tap()
    await page.waitForFunction(()=>note.textContent==='Hallo ',null,{timeout:3000})
    await key('⌫').tap()
    assert.equal(await note(),'Hsllo')
    // A correction taken back is not repeated on the next space.
    await wait()
    await key('Deutsch').tap()
    await page.waitForTimeout(500)
    assert.equal(await note(),'Hsllo ')
    await key('⌫').tap()
    assert.equal(await note(),'Hsllo')
    const {x,y,width,height}=await key('Deutsch').boundingBox()
    await page.mouse.move(x+width/2,y+height/2)
    await page.mouse.down()
    await page.mouse.move(x+width/2-20,y+height/2)
    await page.mouse.up()
    await key('a').tap()
    assert.equal(await note(),'Hslalo')
    // Delete swipe: the removed text can be put back from the left slot.
    const strip=()=>page.evaluate(()=>[...demo.querySelectorAll('.strip button')].map(b=>b.dataset.word))
    async function deleteSwipe(steps,reverse=false){
      const box=await key('⌫').boundingBox(), pad=await page.locator('#demo .pad').boundingBox()
      const px=box.x+box.width/2, py=box.y+box.height/2
      await page.mouse.move(px,py)
      await page.mouse.down()
      await page.mouse.move(px-(steps*16+4)*pad.width/402,py,{steps:8})
      assert.ok(!(await strip())[0].startsWith('↺'),'no offer before lifting')
      if(reverse){
        assert.equal(await note(),'Hallo ')
        await page.mouse.move(px,py,{steps:8})
      }
      await page.mouse.up()
    }
    await clear()
    await page.evaluate(()=>write('Hallo schöne Welt '))
    await wait()
    assert.equal(await page.evaluate(()=>swipeReady),false)
    await deleteSwipe(11,true)
    assert.equal(await note(),'Hallo schöne Welt ')
    assert.ok(!(await strip())[0].startsWith('↺'))
    await deleteSwipe(11)
    assert.equal(await note(),'Hallo ')
    assert.equal((await strip())[0],'↺ schöne Welt')
    await wait()
    assert.equal((await strip())[0],'↺ schöne Welt')
    if(process.env.SHOT)await page.waitForTimeout(1200)
    if(process.env.SHOT)await page.locator('#demo .keyboard').screenshot({path:process.env.SHOT+type.name()+'.png'})
    await page.locator('#demo .strip button').first().tap()
    assert.equal(await note(),'Hallo schöne Welt ')
    assert.ok(!(await strip())[0].startsWith('↺'))
    await deleteSwipe(4)
    await key('a').tap()
    await wait()
    assert.ok(!(await strip())[0].startsWith('↺'),'typing drops the offer')
    // In the middle of the text, only the part before the cursor is involved.
    await clear()
    await page.evaluate(()=>{write('Guten Abend');moveCaret(-6)})
    await deleteSwipe(2)
    assert.equal(await note(),'Gu Abend')
    await page.locator('#demo .strip button').first().tap()
    assert.equal(await note(),'Guten Abend')
    await key('⌫').tap()
    await wait()
    assert.ok(!(await strip())[0].startsWith('↺'),'a plain backspace makes no offer')
    await clear()
    await page.evaluate(()=>{accept('Hallo');accept('Tippwort');accept('Hallo');accept('Tippwort');accept('Hallo')})
    await wait()
    assert.equal(await page.evaluate(()=>demo.querySelectorAll('.strip button')[1].dataset.word),'Tippwort')
    assert.equal(await page.evaluate(()=>seenWords.get('Tippwort')),2)
    await clear()
    assert.equal(await page.evaluate(()=>seenWords.size+rejected.size),0)
    console.log(type.name(),'German predictions, undo, delete restore, cursor and session learning OK')
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
;(async()=>{for(const type of [webkit,chromium])for(const en of [false,true])await test(type,en)})()

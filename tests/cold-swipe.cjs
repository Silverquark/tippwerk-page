// Prove the first non-template word can commit while the main worker is blocked.
const {chromium,webkit}=require('playwright-core')
const path=require('node:path')
const assert=require('node:assert/strict')
async function test(type){
  const browser=await type.launch(type===chromium?{channel:'chrome'}:{})
  try{
    for(const file of ['index','en']){
      const page=await browser.newPage()
      const errors=[]
      page.on('pageerror',err=>errors.push(err.message))
      let release
      const blocked=new Promise(resolve=>{release=resolve})
      await page.route('https://demo.test/**',async route=>{
        const name=new URL(route.request().url()).pathname
        if(name==='/dictionary.js')await blocked
        await route.fulfill({path:path.join(__dirname,'..',name)})
      })
      await page.goto('https://demo.test/'+file+'.html')
      await page.evaluate(()=>document.querySelector('#demo').scrollIntoView({behavior:'instant'}))
      await page.waitForFunction(()=>!!quickWorker)
      try{
        const result=await page.evaluate(async()=>{
          loadDictionary()
          wantsNeural=true
          const points=sample([...'computer'].map(c=>centers[c]))
          const start=performance.now()
          await Promise.race([commitSwipe(points,points.map((_,i)=>10*i)),new Promise(r=>setTimeout(r,700))])
          return [note.textContent,Math.round(performance.now()-start)]
        })
        console.log(type.name(),file,result)
        assert.equal(result[0],'Computer')
        assert.deepEqual(errors,[])
      }finally{release()}
      await page.close()
    }
  }finally{await browser.close()}
}
;(async()=>{for(const type of [webkit,chromium])await test(type)})()

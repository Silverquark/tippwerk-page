const test=require('node:test')
const assert=require('node:assert/strict')
const rank=require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/../ranking.js','utf8')+';rankStrip')
const raw=(...words)=>words.map((word,i)=>({word,score:400000-i*10000,norm:.35}))
test('preserves the typed word rather than centring an unrelated alternative',()=>{
  for(const [text,other] of [['habe','gäbe'],['gäbe','habe'],['ist','Ost'],['bin','von'],['have','gave']]){
    const r=rank(text,raw(text,other),[{word:text,p:.98}],text==='have')
    assert.equal(r.slots[1],text)
    assert.ok(!r.slots.includes(other))
    assert.ok(!r.fix)
  }
})
test('keeps the original available when correcting',()=>{
  const r=rank('Hsllo',raw('hallo','hello'),[{word:'Hallo',p:.99}])
  assert.equal(r.slots[0],'Hsllo')
  assert.equal(r.slots[1],'Hallo')
  assert.equal(r.fix,'Hallo')
})
test('only suggests a completion, never commits it automatically',()=>{
  const r=rank('Kaf',raw('Kauf','Kaffee'),[{word:'Kaffee',p:.28,completion:true},{word:'Kauf',p:.08}])
  assert.equal(r.slots[1],'Kaffee')
  assert.ok(!r.fix)
})
test('centres the top next word after a space',()=>{
  const r=rank('',[],['Abend','Morgen','Tag'].map(word=>({word})))
  assert.equal(r.slots.join('|'),'Morgen|Abend|Tag')
})
const native=require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/../ranking.js','utf8')+';nativeStrip')
test('keeps a confident completion selectable without committing it on space',()=>{
  const result=native('Kaf',{words:['Ist','Kaffee']},[{word:'Kaffee',completion:true,p:.28}])
  assert.equal(result.slots[1],'Kaffee')
  assert.equal(result.fix,undefined)
})
test('keeps Swift correction distinct from a valid typed word',()=>{
  assert.equal(native('hbae',{words:['habe'],fix:true}).fix,'habe')
  assert.equal(native('habe',{words:['gäbe'],valid:true}).slots[1],'habe')
})

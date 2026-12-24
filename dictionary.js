import create from './latin.js'
import {makeSwift} from './swift-engine.js'
const en=new URL(self.location).searchParams.has('en')
const core=await create()
const input=core._input()/4,output=core._output()/4
const codes=s=>Array.from(s,c=>c.codePointAt(0))
let loaded=0,extra
async function open(index){
  const res=await fetch(index?'de_extended.dict':en?'main_en.dict':'main_de.dict')
  if(!res.ok)throw Error('Missing dictionary')
  const bytes=new Uint8Array(await res.arrayBuffer())
  core.FS.writeFile(index?'/ext':'/main',bytes)
  const keys=[]
  const step=en?39.6:36
  const rows=en?['qwertyuiop','asdfghjkl','zxcvbnm']:['qwertzuiopü','asdfghjklöä','yxcvbnm']
  rows.forEach((row,r)=>[...row].forEach((letter,i)=>{
    const x=201+step*(i-row.length/2)
    coordinates[letter]=[x+step/2,26+54*r]
    keys.push(letter.codePointAt(0),Math.round(3*x),162*r,Math.round(3*step),162)
  }))
  core.HEAP32.set(keys,input)
  if(!core._init(index,bytes.length,keys.length/5,Math.round(step*3)))throw Error('Invalid dictionary')
  loaded++
}
function lookup({partial,context,points,swipe}){
  if(swipe)return glide(sample(points))
  const word=codes(partial.toLowerCase()),prev=codes(context.trim().split(/\s+/).pop().slice(-46))
  if(word.length>=47)return []
  const mem=core.HEAP32
  mem.set(word,input)
  mem.set(prev,input+3072)
  points.slice(0,760).forEach(([x,y],i)=>{
    mem[input+768+i]=Math.round(3*x)
    mem[input+1536+i]=Math.round(3*y)
    mem[input+2304+i]=i*12
  })
  const results=[]
  for(let d=0;d<loaded;d++){
    if(d&&(swipe||word.length<2))break
    const n=core._lookup(d,swipe?Math.min(760,points.length):word.length,prev.length,swipe)
    for(let i=0;i<n;i++){
      const at=output+51*i,heap=core.HEAP32
      const w=String.fromCodePoint(...heap.subarray(at,at+heap[at+48]))
      if(!w||w.includes(' '))continue
      results.push({dict:d,original:heap[at+49],flags:heap[at+50],word:w,score:heap[at+49]*(d?.85:1),norm:word.length?core._normalized(word.length,i):0})
    }
  }
  return results.sort((a,b)=>b.score-a.score)
}
// Build an endpoint index in short batches so normal lookups can interleave.
const buckets=new Map(),coordinates={}
let token=0,indexed=false,shared,neuralStarted=false
const entries=[]
const pendingSwipes=[]
function indexBatch(){
  const heap=core.HEAP32
  for(let i=0;i<600;i++){
    token=core._next_entry(token)
    const n=heap[input+48],freq=heap[input+49]
    if(n>=2&&n<=20&&freq>0){
      const word=String.fromCodePoint(...heap.subarray(input,input+n))
      const letters=word.toLowerCase().replaceAll('ß','ss')
      if(/^[a-zäöü]+$/.test(letters)&&[...letters].every(c=>coordinates[c])){
        entries.push(word+'\t'+freq)
        const key=letters[0]+letters.at(-1)
        if(!buckets.has(key))buckets.set(key,[])
        buckets.get(key).push({word,letters,freq})
      }
    }
    if(!token){
      indexed=true
      if(shared)prepare()
      postMessage({indexed:true})
      for(const data of pendingSwipes.splice(0))reply(data)
      return
    }
  }
  setTimeout(indexBatch,1)
}
function glide(points){
  const out=[]
  for(const [pair,entries] of buckets){
    if(distance(points[0],coordinates[pair[0]])>43||distance(points.at(-1),coordinates[pair[1]])>43)continue
    for(const {word,letters,freq} of entries){
      const path=sample([...letters].map(c=>coordinates[c]))
      let cost=0
      for(let j=0;j<32;j++)cost+=distance(path[j],points[j])*(j===0||j===31?4:1)
      out.push({word,error:cost/38,score:freq*.055-cost/38})
    }
  }
  return out.sort((a,b)=>b.score-a.score).slice(0,3)
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function sample(points){
  const lengths=[0]
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+distance(points[i-1],points[i]))
  return Array.from({length:32},(_,i)=>{
    const d=i*lengths.at(-1)/31
    const j=Math.max(1,lengths.findIndex(n=>n>=d))
    const t=(d-lengths[j-1])/(lengths[j]-lengths[j-1]||1)
    return points[j-1].map((n,k)=>n+t*(points[j][k]-n))
  })
}

function prepare(){
  try{
    for(let i=0;i<entries.length;i+=4000)shared.entries(entries.slice(i,i+4000))
    entries.length=0
    shared.warm()
    postMessage({stage:'elastic'})
    if(neuralStarted)loadNeural()
  }catch(e){fallback(e)}
}
function fallback(e){
  shared=null
  postMessage({stage:'fallback',reason:String(e)})
}
function loadNeural(){
  shared.neural().then(()=>postMessage({stage:'neural'})).catch(e=>postMessage({stage:'elastic',reason:String(e)}))
}
self.onmessage=({data})=>{
  if(data.probs){shared?.context(data.context,data.probs);return}
  if(data.neural){
    if(!neuralStarted&&indexed&&shared)loadNeural()
    neuralStarted=true
    return
  }
  if(data.learn){shared?.learn(data.learn);return}

  if(data.extend){
    if(!en&&!extra)extra=open(1).then(()=>postMessage({extended:true})).catch(()=>{extra=null})
    return
  }
  if(data.swipe&&!indexed)pendingSwipes.push(data)
  else reply(data)
}
function reply(data){
  let results
  if(shared){
    try{
      if(data.rank)results=shared.rank(data)
      else if(data.swipe&&data.times){
        results=shared.swipe(data)
        // Straight, precise paths can be ambiguous to the neural decoder.
        // Require agreement with a close dictionary path before reordering.
        const [match,runner]=glide(sample(data.points))
        if(match?.error<11&&(!runner||runner.score<match.score-3)&&
           match.word.toLowerCase()!==results[0]?.word.toLowerCase()){
          results=[{...match,source:'geometry'},...results.filter(x=>x.word!==match.word)]
        }
      }
    }catch(e){fallback(e)}
  }
  if(!results||results.length===0)results=data.rank?null:lookup(data)
  postMessage({id:data.id,results})
}
await open(0)
postMessage({ready:true})
setTimeout(indexBatch,0)
makeSwift(en,core,input).then(engine=>{
  shared=engine
  postMessage({stage:'swift'})
  if(indexed)prepare()
}).catch(fallback)

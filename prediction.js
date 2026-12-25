import {Wllama} from './runtime.js'

const shortWords=new Set('in an zu es er im am um so da du to of is it on at be we he my me do den die das der dem des ein und ich sie wir ihr mit auf aus bei von vor für ist war hat bin nur the and for you are was'.split(' '))
const bytes=new TextEncoder()
const valid=/^[\p{L}'-]+$/u

// The browser model sees letters, not touch positions, and may guess a word from
// the sentence alone ("rchte" → "falsche"). Only keep words close to the typing.
function near(typed,word){
  const a=[...typed.toLowerCase()], b=[...word.toLowerCase().replaceAll(' ','')]
  let before=[], row=b.map((_,i)=>i+1)
  row.unshift(0)
  for(let i=1;i<=a.length;i++){
    const next=[i]
    for(let j=1;j<=b.length;j++){
      next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]!==b[j-1]))
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])next[j]=Math.min(next[j],before[j-2]+1)
    }
    before=row
    row=next
  }
  return row[b.length]<=Math.max(1,Math.floor(a.length*.4))
}

export async function load(en,onContext,onProgress=()=>{}){
  const quiet=()=>{}
  const model=new Wllama({'single-thread/wllama.wasm':new URL('wllama.wasm',import.meta.url).href},{
    logger:{debug:quiet,log:quiet,warn:quiet,error:quiet}
  })
  const response=await fetch(new URL(en?'english.gguf':'deutsch.gguf',import.meta.url))
  if(!response.ok)throw Error('Missing language model')
  // Pass chunks through to the browser's blob storage without a second model copy.
  let download=response
  if(response.body&&typeof TransformStream!=='undefined'){
    const size=Number(response.headers.get('content-length'))
    let loaded=0
    download=new Response(response.body.pipeThrough(new TransformStream({
      transform(chunk,controller){
        loaded+=chunk.byteLength
        onProgress(loaded,size)
        controller.enqueue(chunk)
      }
    })))
  }
  const blob=await download.blob()
  onProgress(null)
  await model.loadModel([blob],{n_threads:1,n_ctx:128,n_batch:128})
  const cache=new Map()
  // Tokens held by the model. Only what follows the shared prefix is decoded,
  // so a new letter does not recompute the sentence before it.
  let active=[]
  async function decode(tokens,count){
    let keep=0
    while(keep<active.length&&keep<tokens.length-1&&active[keep]===tokens[keep])keep++
    try{
      if(!keep)await model.kvClear()
      else if(keep<active.length)await model.kvRemove(keep,-1)
      active=active.slice(0,keep)
      await model.decode(tokens.slice(keep),{})
      active=tokens.slice()
    }catch(e){
      active=[]
      await model.kvClear()
      throw e
    }
    const top=await model.getLogits(count)
    return Promise.all(top.map(async ({token,p})=>{
      if(!cache.has(token))cache.set(token,await model.detokenize([token],true))
      return {token,p,text:cache.get(token)}
    }))
  }
  const special=async name=>(await model.tokenize(name,true))[0]
  const [begin,correct,complete,end]=en?[]:await Promise.all(['<XBU>','<XBC>','<|reserved_0|>','<XEC>'].map(special))
  // Beam search of the app (correctWith in LatinLM.cpp). A word only counts with
  // its end marker, and its probability covers every part.
  async function search(prompt,completion,stale){
    const least=completion?.1:.05, done=[]
    let beams=[{tokens:[],word:'',p:1}], total=0
    for(let step=0;beams.length;step++){
      const next=[]
      for(const beam of beams){
        if(stale())return done
        for(const {token,p,text} of await decode([...prompt,...beam.tokens],4)){
          const q=beam.p*p
          if(token===end){
            const word=beam.word.trim()
            if(word&&!word.includes('\uFFFD')){done.push({word,p:q,completion});total+=q}
          }else if(text&&!/^<.*>$/.test(text)&&(step||text.startsWith(' ')))
            next.push({tokens:[...beam.tokens,token],word:beam.word+text,p:q})
        }
      }
      if(done.length&&1-total<least)break
      const best=Math.max(0,...done.map(x=>x.p))
      beams=step>=4?[]:next.sort((a,b)=>b.p-a.p).slice(0,2)
        .filter((x,i)=>x.p>=Math.max(least,best*.027)||(!done.length&&!i&&x.p>=.004))
    }
    return done.sort((a,b)=>b.p-a.p).slice(0,3)
  }
  async function nextWords(base){
    const choices=[]
    for(const piece of top.slice(0,40)){
      if(!piece.text.startsWith(' '))continue
      let word=piece.text.slice(1)
      if(!valid.test(word))continue
      if(bytes.encode(word).length<=3&&!shortWords.has(word)){
        const sequence=[...base,piece.token]
        for(let i=0;i<2;i++){
          const [more]=await decode(sequence,1)
          if(!valid.test(more.text))break
          word+=more.text
          sequence.push(more.token)
        }
      }
      if(bytes.encode(word).length<2||choices.some(x=>x.word.toLowerCase()===word.toLowerCase()))continue
      choices.push({word,p:piece.p})
      if(choices.length===3)break
    }
    return choices
  }
  // Cut long texts at a word boundary and keep that start while they grow.
  // Otherwise every word would shift the start and miss the cached prefix.
  let anchor=''
  function trimmed(text){
    if(text.length<=144){anchor='';return text}
    const at=anchor?text.lastIndexOf(anchor):-1
    if(at>=0&&text.length-at<=144)return text.slice(at)
    const window=text.slice(-100).replace(/^\S*\s+(?=\S)/,'')
    anchor=window.slice(0,24)
    return window
  }
  let previous,top
  return async (context,partial,stale=()=>false)=>{
    const base=(await model.tokenize(trimmed(context.trimEnd()),false)).slice(-80)
    if(model.getBOS()>=0)base.unshift(model.getBOS())
    if(!base.length)return []
    if(previous!==context){
      top=await decode(base,128)
      previous=context
      onContext(context,top.filter(x=>x.text.startsWith(' ')&&valid.test(x.text.slice(1)))
        .map(x=>({word:x.text.slice(1),p:x.p})))
    }
    if(partial===null)return [] // Swipe only needs the context probabilities.
    if(!partial)return nextWords(base)
    // The English model has no spelling correction. Its next words still rank
    // dictionary matches through onContext.
    if(en||partial.length>24||stale())return []
    const chars=await Promise.all([...partial.toLowerCase()].map(c=>
      special('<CHAR_'+(({ä:'AE',ö:'OE',ü:'UE',ß:'SS'})[c]||c.toUpperCase())+'>')))
    const prompt=[...base,begin,...chars]
    const fixes=partial.length<2?[]:(await search([...prompt,correct],false,stale)).filter(x=>near(partial,x.word))
    if(stale())return []
    return [...fixes,...await search([...prompt,complete],true,stale)]
  }
}

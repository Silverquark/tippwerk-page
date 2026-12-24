import {Wllama} from './runtime.js'

const shortWords=new Set('in an zu es er im am um so da du to of is it on at be we he my me do den die das der dem des ein und ich sie wir ihr mit auf aus bei von vor für ist war hat bin nur the and for you are was'.split(' '))
const bytes=new TextEncoder()
const valid=/^[\p{L}'-]+$/u

export async function load(en,onContext){
  const quiet=()=>{}
  const model=new Wllama({'single-thread/wllama.wasm':new URL('wllama.wasm',import.meta.url).href},{
    logger:{debug:quiet,log:quiet,warn:quiet,error:quiet}
  })
  const response=await fetch(new URL(en?'english.gguf':'deutsch.gguf',import.meta.url))
  if(!response.ok)throw Error('Missing language model')
  await model.loadModel([await response.blob()],{n_threads:1,n_ctx:128,n_batch:128})
  const cache=new Map()
  async function decode(tokens,count){
    await model.kvClear()
    await model.decode(tokens,{})
    const top=await model.getLogits(count)
    return Promise.all(top.map(async ({token,p})=>{
      if(!cache.has(token))cache.set(token,await model.detokenize([token],true))
      return {token,p,text:cache.get(token)}
    }))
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
  let previous,top
  return async (context,partial)=>{
    const base=(await model.tokenize(context.trimEnd(),false)).slice(-80)
    if(model.getBOS()>=0)base.unshift(model.getBOS())
    if(!base.length)return []
    if(previous!==context){
      top=await decode(base,128)
      previous=context
      onContext(context,top.filter(x=>x.text.startsWith(' ')&&valid.test(x.text.slice(1)))
        .map(x=>({word:x.text.slice(1),p:x.p})))
    }
    if(!partial)return nextWords(base)
    if(en)return top.slice(0,60).filter(x=>x.text.startsWith(' ')&&valid.test(x.text.slice(1)))
      .map(x=>({word:x.text.slice(1),p:x.p}))
    const chars=[...partial.toLowerCase().slice(-26)].map(c=>{
      const name=({ä:'AE',ö:'OE',ü:'UE',ß:'SS'})[c]||c.toUpperCase()
      return '<CHAR_'+name+'>'
    }).join('')
    const results=[]
    for(const marker of ['<|reserved_0|>','<XBC>']){
      if(marker==='<XBC>'&&partial.length<2)continue
      const prompt=[...base,...await model.tokenize('<XBU>'+chars+marker,true)]
      const top=await decode(prompt,12)
      for(const [i,piece] of top.entries()){
        let word=piece.text.trim()
        if(!valid.test(word))continue
        let p=piece.p
        // Follow likely subwords to the end-of-correction marker.
        if(i===0&&word.length<=partial.length+1){
          const seq=[...prompt,piece.token]
          for(let step=0;step<4;step++){
            const [tail]=await decode(seq,1)
            if(!valid.test(tail.text))break
            word+=tail.text
            p*=tail.p
            seq.push(tail.token)
          }
        }
        const completion=marker!=='<XBC>'
        if(completion&&!word.toLowerCase().startsWith(partial.toLowerCase()))continue
        if(word.length>=partial.length-1)results.push({word,p,completion})
      }
    }
    return results
  }
}

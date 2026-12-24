import {Wllama} from './runtime.js'

// Single-threaded WASM inside a worker works without cross-origin isolation.
export async function load(){
  const quiet=()=>{}
  const model=new Wllama({'single-thread/wllama.wasm':new URL('wllama.wasm',import.meta.url).href},{
    logger:{debug:quiet,log:quiet,warn:quiet,error:quiet}
  })
  const response=await fetch(new URL('deutsch.gguf',import.meta.url))
  if(!response.ok)throw Error('Modell nicht verfügbar')
  await model.loadModel([await response.blob()],{n_threads:1,n_ctx:128,n_batch:128})
  const cache=new Map()
  async function candidates(tokens){
    await model.kvClear()
    await model.decode(tokens,{})
    const top=await model.getLogits(24)
    return Promise.all(top.map(async ({token})=>{
      if(!cache.has(token))cache.set(token,await model.detokenize([token],true))
      return cache.get(token)
    }))
  }
  return async (context,partial)=>{
    const prefix=partial.toLowerCase()
    const base=[model.getBOS(),...(await model.tokenize(context.trimEnd(),false)).slice(-64)]
    // Only the app's fixed control markers are parsed as special tokens.
    const chars=[...prefix.slice(-26)].map(c=>{
      const name=({ä:'AE',ö:'OE',ü:'UE',ß:'SS'})[c]||c.toUpperCase()
      return '<CHAR_'+name+'>'
    }).join('')
    const complete=chars?await model.tokenize('<XBU>'+chars+'<|reserved_0|>',true):[]
    const results=await candidates([...base,...complete])
    const options=[]
    function add(raw,match){
      let word=raw.trim()
      if(!/^\p{L}+$/u.test(word)||word.length>19)return
      const lower=word.toLowerCase()
      if(match&&(!lower.startsWith(prefix)||lower===prefix))return
      if(!prefix&&!raw.startsWith(' '))return
      if(!context.trim()||/[.!?]\s*$/.test(context))word=word[0].toUpperCase()+word.slice(1)
      if(!options.some(w=>w.toLowerCase()===lower))options.push(word)
    }
    for(const word of results)add(word,!!prefix)
    if(prefix.length>=3&&options.length<3){
      const fix=await model.tokenize('<XBU>'+chars+'<XBC>',true)
      for(const word of await candidates([...base,...fix])){
        if(word.trim().length>=prefix.length-1)add(word,false)
        if(options.length>=3)break
      }
    }
    return options.slice(0,3)
  }
}

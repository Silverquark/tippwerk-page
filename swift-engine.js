// WASI reactor: no filesystem, arguments, or environment. Its only host services
// are dictionary frequencies, the local swipe encoder, random bytes and time.
const encoder=new TextEncoder(), decoder=new TextDecoder()
async function binary(name){
  const res=await fetch(new URL(name,import.meta.url))
  if(!res.ok)throw Error(name)
  return res.arrayBuffer()
}
export async function makeSwift(en,latin,input){
  let instance,net
  const memory=()=>instance.memory.buffer
  function empty(a,b){
    const view=new DataView(memory())
    view.setUint32(a,0,true)
    view.setUint32(b,0,true)
    return 0
  }
  const invalid=()=>8
  const wasi={
    args_sizes_get:empty,environ_sizes_get:empty,args_get:()=>0,environ_get:()=>0,
    fd_close:invalid,fd_fdstat_get:invalid,fd_prestat_get:invalid,fd_prestat_dir_name:invalid,
    fd_read:invalid,fd_seek:invalid,fd_write:invalid,path_open:invalid,
    proc_exit(){throw Error('Swift reactor stopped')},
    clock_time_get(id,precision,addr){
      new DataView(memory()).setBigUint64(addr,BigInt(Math.floor((id?performance.now():Date.now())*1e6)),true)
      return 0
    },
    random_get(ptr,n){crypto.getRandomValues(new Uint8Array(memory(),ptr,n));return 0}
  }
  function prob(d,ptr,n){
    if(n<=0||n>=48)return -1
    latin.HEAP32.set(new Int32Array(memory(),ptr,n),input)
    return latin._prob(d,n)
  }
  function forward(t,k,m,out){
    if(!net)return 0
    const a=new Float32Array(net.memory.buffer,net.input(),784)
    a.set(new Float32Array(memory(),t,640))
    a.set(new Float32Array(memory(),k,96),640)
    a.set(new Float32Array(memory(),m,48),736)
    new Float32Array(memory(),out,3136).set(new Float32Array(net.memory.buffer,net.infer(),3136))
    return 1
  }
  const result=await WebAssembly.instantiate(await binary('core.wasm'),{env:{prob,forward},wasi_snapshot_preview1:wasi})
  instance=result.instance.exports
  instance._initialize()
  const ptr=instance.buffer()
  function run(op,data=''){
    const bytes=encoder.encode(data)
    if(bytes.length>=1048576)throw Error('Input too long')
    new Uint8Array(memory(),ptr,bytes.length).set(bytes)
    const n=instance.run(op,bytes.length)
    return decoder.decode(new Uint8Array(memory(),ptr,n))
  }
  run(0,en?'en':'de')
  const clean=s=>s.replace(/[\t\n\r]/g,' ')
  const contexts=new Map()
  function payload(context,partial,points,times,lm){
    const coords=points.map(([x,y],i)=>[Math.round(x*3),Math.round(y*3),times?.[i]??i*12].join(','))
    return [clean(context),partial,coords.join(';'),
      ...(contexts.get(context)||[]).map(x=>['p',clean(x.word),x.p,0].join('\t')),...lm.map(x=>['m',clean(x.word),x.p,x.completion?1:0].join('\t'))]
  }
  return {
    context(text,items){
      contexts.set(text,items)
      if(contexts.size>4)contexts.delete(contexts.keys().next().value)
    },
    entries(lines){run(1,lines.join('\n'))},
    warm(){run(2)},
    learn(words){run(4,words.join('\n'))},
    async neural(){
      const [wasm,weights]=await Promise.all([binary('swipe.wasm'),binary('swipe.bin')])
      const {instance}=await WebAssembly.instantiate(wasm,{})
      net=instance.exports
      new Uint8Array(net.memory.buffer,net.weights(),weights.byteLength).set(new Uint8Array(weights))
      run(3)
    },
    swipe({context,points,times,lm=[]}){
      const [source,...words]=run(5,payload(context,'',points,times,lm).join('\n')).split('\t')
      return words.map(word=>({word,source,score:0}))
    },
    rank({context,partial,points,lm,raw}){
      const rows=payload(context,partial,points,null,lm)
      for(const x of raw)rows.push([x.dict,clean(x.word),x.original,x.flags,x.norm].join('\t'))
      const [fix,valid,weights,...words]=run(6,rows.join('\n')).split('\t')
      const boosts=Object.fromEntries(weights.split(',').filter(Boolean).map(pair=>pair.split(':')))
      return {fix:fix==='1',valid:valid==='1',words,boosts}
    }
  }
}

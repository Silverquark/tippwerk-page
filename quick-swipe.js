import {glide,sample} from './geometry.js'
const en=new URL(self.location).searchParams.has('en')
const index=fetch(en?'paths-en.bin':'paths-de.bin').then(async response=>{
  if(!response.ok)throw Error('Missing swipe index')
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  return Object.entries(await new Response(stream).json())
}).catch(()=>[])

// Decode just the buckets near the two endpoints, not the entire lexicon.
self.onmessage=async({data:{id,points,centers}})=>{
  const trace=sample(points)
  const near=([x,y],[a,b])=>Math.hypot(x-a,y-b)<=43
  const buckets=new Map()
  for(const [pair,encoded] of await index){
    if(!near(trace[0],centers[pair[0]])||!near(trace.at(-1),centers[pair[1]]))continue
    buckets.set(pair,encoded.split(' ').map(item=>{
      const [word,freq]=item.split(':')
      return {word,freq,letters:word.toLowerCase().replaceAll('ß','ss')}
    }))
  }
  postMessage({id,results:glide(trace,buckets,centers)})
}

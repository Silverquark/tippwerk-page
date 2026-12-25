// Run with Node from the site root after updating either main dictionary.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import create from '../latin.js'
globalThis.fetch=async url=>new Response(readFileSync(new URL(url)),{headers:{'Content-Type':'application/wasm'}})
for(const lang of ['de','en']){
  const core=await create(),input=core._input()/4
  const bytes=readFileSync('main_'+lang+'.dict')
  core.FS.writeFile('/main',bytes)
  const step=lang==='en'?39.6:36,keys=[]
  const rows=lang==='en'?['qwertyuiop','asdfghjkl','zxcvbnm']:['qwertzuiopü','asdfghjklöä','yxcvbnm']
  rows.forEach((row,r)=>[...row].forEach((letter,i)=>{
    const x=201+step*(i-row.length/2)
    keys.push(letter.codePointAt(0),Math.round(3*x),162*r,Math.round(3*step),162)
  }))
  core.HEAP32.set(keys,input)
  if(!core._init(0,bytes.length,keys.length/5,Math.round(step*3)))throw Error(lang)
  const pairs={}
  let token=0
  do{
    token=core._next_entry(token)
    const heap=core.HEAP32,n=heap[input+48],freq=heap[input+49]
    if(n<2||n>20||freq<=0)continue
    const word=String.fromCodePoint(...heap.subarray(input,input+n))
    const letters=word.toLowerCase().replaceAll('ß','ss')
    if(![...letters].every(c=>rows.some(row=>row.includes(c))))continue
    const key=letters[0]+letters.at(-1)
    ;(pairs[key]??=[]).push(word+':'+freq)
  }while(token)
  for(const key in pairs)pairs[key]=pairs[key].join(' ')
  writeFileSync('paths-'+lang+'.bin',gzipSync(JSON.stringify(pairs),{level:9}))
}

const $ = s => document.querySelector(s)
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const lines = $('.waves g')
for(let i=0;i<60;i++){
  const t = i/59
  lines.insertAdjacentHTML('beforeend', `<path opacity="${.28+.57*t}" d="M 0 ${800+i*6} C 600 ${1100-i*4}, 840 ${200+i*13}, 1160 ${510+i*4} S 1550 ${100+i*9}, 1750 ${130+i*12}"/>`)
}
const svg = body => '<svg viewBox="0 0 24 24" aria-hidden="true">'+body+'</svg>'
const mic = svg('<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5.5 10v1.5a6.5 6.5 0 0 0 13 0V10M12 18v4M8 22h8"/>')
const icons={
  '⇧':svg('<path d="M12 4 3.5 13h5v6h7v-6h5z"/>'),
  '⌫':svg('<path d="M10 5h10q1 0 1 1v12q0 1-1 1H10l-7-7zM11 9l6 6m0-6-6 6"/>'),
  '↵':svg('<path d="M13 5h6q2 0 2 2v6q0 2-2 2H4m5-5-5 5 5 5"/>'),
  '☺':svg('<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path stroke="var(--special)" stroke-width="2" d="M9 10h.1m5.8 0h.1M9.5 15q2.5 2 5 0"/>')+mic.replace('<svg','<svg class="hint"'),
  ',':',<small>;</small>', '.':'.<small>!</small>'
}
const globe=svg('<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20M4 6q8 4 16 0M4 18q8-4 16 0"/>')
const en=document.documentElement.lang==='en'
const initial=en?['Hello','I','Yes']:['Hallo','Ich','Ja']
const centers={}
function suggestions(board,words){
  board.querySelectorAll('.strip button').forEach((el,i)=>changeWord(el,words[i]||''))
}

function changeWord(button,next){
  const old=button.dataset.word
  if(old===next)return
  button.dataset.word=next
  button.setAttribute('aria-label',next)
  button.replaceChildren()
  const layer=document.createElement('span')
  layer.className='word'
  layer.textContent=next
  button.append(layer)
  if(old===undefined||!motion.matches||!button.animate)return

  // Keep the outgoing text purely visual so a tap always accepts the new word.
  const ghost=document.createElement('i')
  ghost.dataset.old=old
  ghost.setAttribute('aria-hidden','true')
  button.append(ghost)
  const width=layer.scrollWidth, previous=ghost.scrollWidth
  const limit=button.clientWidth-parseFloat(getComputedStyle(button).paddingLeft)-parseFloat(getComputedStyle(button).paddingRight)
  const play=(el,frames,duration,easing='ease-in-out',delay=0)=>
    el.animate(frames,{duration,easing,delay,fill:'both'})
  let shared=0
  while(shared<old.length&&old[shared]===next[shared])shared++
  let last
  if(Math.max(width,previous)>limit){
    play(ghost,{opacity:[1,0]},180)
    last=play(layer,{opacity:[0,1]},180)
  }else if(!shared){
    const em=parseFloat(getComputedStyle(button).fontSize)
    const duration=220+200*Math.min(1,Math.max(.2,Math.max(width,previous)*17/(80*em)))
    // Complementary feathered masks travel together across both centred labels.
    const band=22*em/17, extent=Math.max(width,previous)
    for(const el of [ghost,layer]){
      const colors=el===layer?'#000,transparent':'transparent,#000'
      el.style.maskImage='linear-gradient(to right,'+colors.split(',')[0]+' calc(50% - '+band/2+'px),'+colors.split(',')[1]+' calc(50% + '+band/2+'px))'
      el.style.maskSize=(2*extent+2*band)+'px 100%'
      el.style.maskRepeat='no-repeat'
      const mid=(el.offsetWidth-2*extent-2*band)/2
      const travel=(extent+band)/2
      last=play(el,{maskPosition:[(mid-travel)+'px 0',(mid+travel)+'px 0']},duration)
    }
  }else{
    const suffix=document.createElement('span')
    suffix.textContent=next.slice(shared)
    layer.textContent=next.slice(0,shared)
    layer.append(suffix,ghost)
    ghost.dataset.old=old.slice(shared)
    ghost.style.left=suffix.offsetLeft+'px'
    const shift=(width-previous)/2
    play(layer,{transform:['translateX('+shift+'px)','translateX(0)']},240)
    play(ghost,{opacity:[1,0],transform:['scale(1)','scale(.5)']},140,'ease-in')
    last=play(suffix,{opacity:[0,1],transform:['scale(.5)','scale(1)']},200,'ease-out',60)
  }
  last.onfinish=()=>{
    if(layer.parentNode===button)button.textContent=next
  }
}
function draw(board,upper=true,symbols=false){
  if(!board.querySelector('.strip')){
    board.innerHTML='<div class="strip"><button></button><button></button><button></button>'+svg('<path stroke-width="2.8" d="m8 4 8 8-8 8"/>')+'</div><div class="pad"></div><div class="base">'+globe+mic+'</div>'
    suggestions(board,initial)
  }else board.querySelector('.pad').replaceChildren()
  const pad=board.querySelector('.pad')
  // Coordinates use the 402-point German keyboard layout.
  function key(label,x,row,w=30,style=''){
    const el=document.createElement('button')
    el.dataset.key=label
    el.setAttribute('aria-label',label)
    el.className=style
    el.style.cssText='left:'+x/4.02+'%;top:'+(4+54*row)/2.16+'%;width:'+w/4.02+'%'
    if(icons[label])el.innerHTML=icons[label]
    else el.textContent=label
    pad.append(el)
  }
  if(symbols){
    const rows=symbols===2?['[]{}#%^*+=','_\\|~<>$£¥•']:['1234567890','-/:;()€&@"']
    const hints=symbols===2?['    №‰√×±≠','   ≈≤≥€  ◦']:['¹²³⁴⅝ ⅞  °','–\\    $§ ”']
    function symbol(label,x,row,w,hint){
      key(label,x,row,w)
      const el=pad.lastChild
      el.textContent=label
      if(hint?.trim()){
        const small=document.createElement('small')
        small.textContent=hint
        el.dataset.hint=hint
        el.append(small)
      }
    }
    rows.forEach((letters,r)=>[...letters].forEach((label,i)=>symbol(label,6+39.6*i,r,33.6,hints[r][i])))
    key(symbols===2?'123':'#+=',6,2,53.4,'special')
    ;[...".,?!'"].forEach((label,i)=>symbol(label,65.4+i*55.44,2,49.44,'… ¿¡‘'[i]))
    key('⌫',342.6,2,53.4,'special')
    key('ABC',6,3,53.4,'special')
    key('☺',65.4,3,37.56,'special')
    key(en?'English':'Deutsch',108.96,3,223.2,'space')
    key('↵',338.16,3,57.84,'enter special')
  }else{
    const step=en?39.6:36
    const rows=en?['qwertyuiop','asdfghjkl','zxcvbnm']:['qwertzuiopü','asdfghjklöä','yxcvbnm']
    rows.forEach((letters,r)=>{
      ;[...letters].forEach((letter,i)=>{
        const x=204+step*(i-letters.length/2)
        key(upper?letter.toUpperCase():letter,x,r,step-6)
        centers[letter]=[x+step/2-3,26+54*r]
      })
    })
    key('⇧',6,2,48,upper?'special on':'special')
    key('⌫',348,2,48,'special')
    key('123',6,3,48,'special')
    key('☺',60,3,33.6,'special')
    key(',',99.6,3)
    key(en?'English':'Deutsch',135.6,3,166.8,'space')
    key('.',308.4,3)
    key('↵',344.4,3,51.6,'special enter')
  }
  pad.insertAdjacentHTML('beforeend','<svg class="trail" viewBox="0 0 402 216"><path/></svg>')
}
const demo=$('#demo .keyboard'), swipe=$('#funktionen .keyboard'), note=$('#note')
document.querySelectorAll('.keyboard').forEach(board=>{
  board.inert=board!==demo
  draw(board, !board.closest('#start'))
})
suggestions($('#start .keyboard'),en?['type','typing','typed']:['tippen','Tippen','Tipps'])
document.querySelectorAll('.themes button').forEach((button,i,all)=>{
  button.onclick=()=>{
    for(const board of [demo,$('#design .keyboard')])board.className='keyboard '+['','light','lilac'][i]
    all.forEach(el=>el.setAttribute('aria-pressed',el===button))
  }
})

// A relaxed arc from H to A, a small loop for the double L, then up to O.
const path=swipe.querySelector('.trail path')
path.setAttribute('d',en?'M241 80 Q129 10 102 26 T359 80 C368 64 345 77 359 80 L340 26':'M201 80 C155 72 16 65 21 81 S254 98 309 80 C327 74 308 61 305 79 Q307 56 309 26')
const length=path.getTotalLength()
const tip=document.createElementNS('http://www.w3.org/2000/svg','circle')
tip.setAttribute('r',5)
tip.setAttribute('fill','currentColor')
path.parentNode.append(tip)
let started
const message=$('.message')
let frame
function animate(now){
  started??=now
  const phase=(now-started)%3700
  const t=Math.min(1,Math.max(0,(phase-300)/1500))
  const end=length*(1-Math.cos(t*Math.PI))/2
  const point=path.getPointAtLength(end)
  tip.setAttribute('cx',point.x)
  tip.setAttribute('cy',point.y)
  tip.style.opacity=phase>300&&phase<1800?1:0
  const start=Math.max(0,end-195)+(length- Math.max(0,end-195))*Math.min(1,Math.max(0,(phase-1800)/320))
  path.style.strokeDasharray=(end-start)+' '+(length+1)
  path.style.strokeDashoffset=-start
  message.style.opacity=phase<1800?0:Math.min(1,(phase-1800)/180,(3700-phase)/240)
  message.style.transform='translateY('+((1-message.style.opacity)*12)+'px)'
  const state=phase<300?0:t<.42?1:t<.93?2:3
  if(swipe.dataset.state!==String(state)){
    swipe.dataset.state=state
    suggestions(swipe,en?[initial,['H','Hi','Hey'],['He','Help','Here'],['Help','Hello','Hey']][state]:[initial,['H','Hi','Hey'],['Ha','Halt','Halb'],['Halle','Hallo','Halli']][state])
  }
  frame=requestAnimationFrame(animate)
}
let visible=false
function playback(){
  cancelAnimationFrame(frame)
  started=null
  tip.style.opacity=0
  swipe.dataset.state=''
  if(!motion.matches){
    path.removeAttribute('style')
    message.removeAttribute('style')
    suggestions(swipe,en?['Help','Hello','Hey']:['Halle','Hallo','Halli'])
  }else if(visible)frame=requestAnimationFrame(animate)
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;playback()}).observe(swipe)
motion.addEventListener('change',playback)
function scrollEffect(){
  const t=Math.min(1,scrollY/$('#start').offsetHeight)
  $('.phone').style.transform=motion.matches?'perspective(1200px) rotateY('+(-13+26*t)+'deg) rotateZ('+(8-14*t)+'deg)':'none'
  const box=$('#design .showcase')
  const progress=Math.max(0,Math.min(1,(box.getBoundingClientRect().top-innerHeight*.45)/innerHeight))
  box.style.transform=motion.matches?'perspective(1100px) rotateX('+progress*34+'deg)':'none'
}
addEventListener('scroll',scrollEffect,{passive:true})
motion.addEventListener('change',scrollEffect)
scrollEffect()

let upper=true, symbols=false
function write(text){
  taps.length=text.length
  note.textContent=[...text].slice(0,500).join('')
  note.scrollTop=note.scrollHeight
  upper=!text || /[.!?] $|\n$/.test(text)
  const first=demo.querySelector('.pad button').dataset.key
  if(first!==(symbols===2?'[':symbols?'1':upper?'Q':'q'))draw(demo,upper,symbols)
  demo.querySelector('.trail path').removeAttribute('d')
  demo.querySelector('.pressed')?.classList.remove('pressed')
  predict()
}
function input(label,touch){
  if(['123','#+=','ABC','⇧'].includes(label)){
    if(label==='⇧')upper=!upper
    else symbols=label==='123'?1:label==='#+='?2:0
    draw(demo,upper,symbols)
    return
  }
  let text=note.textContent
  if(label==='⌫'&&undo?.after===text){
    const original=undo.before
    undo=null
    write(original)
    return
  }
  undo=null
  if(label.length===1&&centers[label.toLowerCase()])taps[text.length]=touch||centers[label.toLowerCase()]
  if((label==='Deutsch'||label==='English'||label===' ')&&correction?.text===text){
    const fixed=text.replace(lastWord,correction.word)
    undo={before:text,after:fixed+' '}
    text=fixed
  }
  write(label==='⌫'?[...text].slice(0,-1).join(''):text+({'↵':'\n',English:' ',Deutsch:' ','☺':'😊'}[label]??label))
}
$('#clear').onclick=()=>{symbols=false;write('')}
const words=(en?'hello coffee morning today tippwerk thanks please good evening day love i you we and how are it nice hey yes no later house world test write keyboard typing swipe water pizza sun great night everything fine london':'hallo kaffee morgen heute tippwerk danke bitte guten abend tag liebe ich du wir und wie geht es dir schön hey ja nein bis gleich später haus welt test schreiben tastatur tippen wischen wasser pizza sonne super gut nacht alles klar berlin').split(' ')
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
const patterns=words.filter(w=>w.length>1).map(word=>[word,sample([...word].map(c=>centers[c]))])
function recognize(points){
  const trace=sample(points)
  const scores=patterns.map(([word,pattern])=>[word,pattern.reduce((sum,p,i)=>sum+distance(p,trace[i])*(i===0||i===31?5:1),0)])
  return scores.sort((a,b)=>a[1]-b[1]).slice(0,3).map(([word])=>upper?word[0].toUpperCase()+word.slice(1):word)
}
let gesture=null
function point(event){
  const rect=demo.querySelector('.pad').getBoundingClientRect()
  return [(event.clientX-rect.x)*402/rect.width,(event.clientY-rect.y)*216/rect.height]
}
demo.onpointerdown=e=>{
  if(!e.target.closest('.pad'))return
  // Tile the gaps between neighbouring keys, as on the phone.
  let key=e.target.closest('button')
  if(!key){
    const [x,y]=point(e)
    let nearest=Infinity
    for(const candidate of demo.querySelectorAll('.pad button')){
      const left=parseFloat(candidate.style.left)*4.02
      const top=parseFloat(candidate.style.top)*2.16
      const right=left+parseFloat(candidate.style.width)*4.02
      const delta=Math.hypot(Math.max(0,left-x,x-right),Math.max(0,top-y,y-top-44))
      if(delta<nearest){nearest=delta;key=candidate}
    }
  }
  if(!key||gesture||e.button!==0)return
  gesture={id:e.pointerId,key,points:[point(e)],swiping:false}
  if(key.dataset.hint)gesture.timer=setTimeout(()=>{
    gesture.alt=key.dataset.hint
    key.classList.add('held')
  },400)
  key.classList.add('pressed')
  demo.setPointerCapture(e.pointerId)
}
demo.onpointermove=e=>{
  if(gesture?.id!==e.pointerId||symbols||!centers[gesture.key.dataset.key.toLowerCase()])return
  const p=point(e), points=gesture.points
  if(distance(points.at(-1),p)<2)return
  points.push(p)
  if(distance(points[0],p)>20)gesture.swiping=true
  if(!gesture.swiping)return
  gesture.key.classList.remove('pressed')
  demo.querySelector('.trail path').setAttribute('d','M'+points.slice(-32).join(' L'))
  suggestions(demo,recognize(points))
}
demo.onpointerup=e=>{
  if(gesture?.id!==e.pointerId)return
  const {key,points,swiping,alt}=gesture
  clearTimeout(gesture.timer)
  key.classList.remove('held')
  gesture=null
  if(swiping){
    points.push(point(e))
    const choices=recognize(points)
    const before=note.textContent.replace(/(\S)$/,'$1 ')
    const capital=upper
    write(before+choices[0]+' ')
    const draft=note.textContent
    dictionary(before,'',sample(points),true).then(results=>{
      if(!results.length||note.textContent!==draft||gesture)return
      const choice=results[0]
      if(choice.score < -30)return
      const word=cap(choice.word,capital?'A':'')
      if(word!==choices[0])write(before+word+' ')
    })
  }else input(alt||key.dataset.key,points[0])
}
demo.onlostpointercapture=()=>{
  if(!gesture)return
  clearTimeout(gesture.timer)
  gesture.key.classList.remove('pressed','held')
  gesture=null
  demo.querySelector('.trail path').removeAttribute('d')
}
demo.onclick=e=>{
  const key=e.target.closest('button')
  if(!key)return
  if(key.closest('.strip'))accept(key.textContent)
  else if(e.detail===0)input(key.dataset.key)
}
document.addEventListener('keydown',e=>{
  if(gesture||e.isComposing)return
  const rect=demo.getBoundingClientRect()
  if(rect.top<0||rect.top>innerHeight*.8||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.target.closest('button,a')&&['Enter',' '].includes(e.key))return
  const label=({Backspace:'⌫',Enter:'↵'})[e.key]??e.key
  if(label.length===1){e.preventDefault();input(label)}
})

// Keep at most one inference in flight. Drop results for outdated text.
const indicator=$('#model')
let engine, busy=false, revision=0, debounce
let taps=[],correction,undo
const lastWord=/[a-zäöüß]+$/i
function accept(word){
  if(word)write(note.textContent.replace(lastWord,'')+word+' ')
}
function preview(text,partial){
  if(!text)return initial
  if(!partial)return en?['the','and','you']:['und','ich','du']
  const matches=words.filter(w=>w.startsWith(partial.toLowerCase())&&w!==partial.toLowerCase())
  return [partial,...matches].slice(0,3)
}
let worker,ready=false,extended=false,serial=0
const waiting=new Map()
function loadDictionary(){
  if(worker)return
  worker=new Worker('dictionary.js'+(en?'?en':''),{type:'module'})
  worker.onmessage=({data})=>{
    if(data.ready||data.extended){
      ready=true
      predict()
    }else{
      waiting.get(data.id)?.(data.results)
      waiting.delete(data.id)
    }
  }
  worker.onerror=()=>{
    ready=false
    for(const resolve of waiting.values())resolve([])
    waiting.clear()
    worker.terminate()
    worker=null
  }
}
function dictionary(context,partial,points,swipe=false){
  if(!ready)return Promise.resolve([])
  const id=++serial
  return new Promise(resolve=>{
    waiting.set(id,resolve)
    worker.postMessage({id,context,partial,points,swipe})
  })
}
function cap(word,partial){
  return /^[A-ZÄÖÜ]/.test(partial)?word[0].toUpperCase()+word.slice(1):word
}
function rank(partial,raw,lm){
  if(!partial)return [...lm,...raw].map(x=>x.word)
  const lower=partial.toLowerCase()
  const candidates=new Map()
  const matching=lm.filter(x=>x.word.toLowerCase().startsWith(lower))
  const valid=raw.some(x=>x.word.toLowerCase()===lower)||lm.some(x=>x.word.toLowerCase()===lower&&x.p>.1)
  for(const item of raw){
    const id=item.word.toLowerCase()
    if(candidates.has(id)||id===lower||item.score<=0)continue
    const match=lm.filter(x=>x.word.toLowerCase()===id).sort((a,b)=>b.p-a.p)[0]
    const prefix=id.startsWith(lower)
    if(!prefix&&partial.length<2)continue
    const score=12*Math.log(item.score)+Math.log(match?.p||.0001)
    candidates.set(id,{...item,score,match,prefix})
  }
  const ranked=[...candidates.values()].sort((a,b)=>b.score-a.score)
  const strongest=ranked[0]
  if(strongest&&!valid&&lower.length>=3&&!strongest.prefix&&strongest.norm>=.185&&
     (strongest.match?.p>.08||strongest.norm>.32)){
    correction={text:note.textContent,word:cap(strongest.word,partial)}
  }
  const preferred=matching.filter(x=>x.word.length>partial.length&&x.p>.015)
  const list=partial.length<3||valid?[...preferred,...ranked]:[...ranked.slice(0,1),...preferred,...ranked]
  return list.map(x=>cap(x.word,partial))
}
function predict(){
  revision++
  correction=null
  const text=note.textContent, partial=text.match(lastWord)?.[0]||''
  if(text&&ready&&!extended){
    worker.postMessage({extend:true})
    extended=true
  }
  if(!text||(!engine&&!ready))suggestions(demo,preview(text,partial))
  clearTimeout(debounce)
  if((engine||ready)&&!busy&&text)debounce=setTimeout(runPrediction,45)
}
const retry=en?'Basic suggestions · retry':'Basisvorschläge · erneut laden'
async function runPrediction(){
  if(busy||!note.textContent)return
  const request=revision,text=note.textContent
  const partial=text.match(lastWord)?.[0]||''
  const context=text.slice(0,text.length-partial.length)
  const points=[...partial.toLowerCase()].map((c,i)=>taps[context.length+i]||centers[c]||[-1,-1])
  busy=true
  try{
    const [raw,lm]=await Promise.all([dictionary(context,partial,points),engine?engine(context,partial):[]])
    if(request===revision&&!gesture?.swiping){
      const options=rank(partial,raw,lm)
      const seen=new Set()
      const choices=[...options,...preview(text,partial)].filter(w=>{
        if(!w||seen.has(w.toLowerCase()))return false
        seen.add(w.toLowerCase())
        return true
      })
      suggestions(demo,choices.slice(0,3))
    }
  }catch{
    engine=null
    indicator.textContent=retry
    indicator.disabled=false
    suggestions(demo,preview(text,partial))
  }finally{
    busy=false
    if(revision!==request)debounce=setTimeout(runPrediction,35)
  }
}
async function startModel(){
  if(engine||indicator.disabled)return
  indicator.disabled=true
  indicator.textContent=en?'Loading English model …':'Deutsches Sprachmodell lädt …'
  try{
    loadDictionary()
    engine=await (await import('./prediction.js?v=5')).load(en)
    indicator.textContent=en?'Model active · running locally':'Sprachmodell aktiv · lokal im Browser'
    predict()
  }catch{
    indicator.textContent=retry
    indicator.disabled=false
  }
}
indicator.onclick=startModel
if(!navigator.connection?.saveData){
  const observer=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){
      observer.disconnect()
      startModel()
    }
  },{rootMargin:'200px'})
  observer.observe(demo)
}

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
function suggestions(board,words,following=false){
  board.querySelectorAll('.strip button').forEach((el,i)=>{
    // Text removed by a delete swipe takes the left slot, as in the app.
    const removed=i===0&&board.restorable
    el.toggleAttribute('data-restore',!!removed)
    el.toggleAttribute('data-following',!removed&&following&&i!==1)
    changeWord(el,removed?'↺ '+removed.trim().replace(/\s+/g,' '):words[i]||'')
    if(removed)el.setAttribute('aria-label',(en?'Restore: ':'Wiederherstellen: ')+removed.trim())
  })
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
  demo.restorable=null
  taps.length=text.length
  renderText([...text].slice(0,Math.max(0,500-[...suffix].length)).join(''))
  upper=locked||!text || /[.!?] $|\n$/.test(text)
  const first=demo.querySelector('.pad button').dataset.key
  if(first!==(symbols===2?'[':symbols?'1':upper?'Q':'q'))draw(demo,upper,symbols)
  demo.querySelector('.trail path').removeAttribute('d')
  demo.querySelector('.pressed')?.classList.remove('pressed')
  predict()
}
// Session-only vocabulary. Count completed manual entries, never automatic fixes.
const seenWords=new Map(),pairs=new Map(),rejected=new Set()
function learnedNext(text){
  const previous=text.trimEnd().match(lastWord)?.[0].toLowerCase()
  if(!previous)return
  let best=1,choice
  for(const [pair,count] of pairs){
    if(count>best&&pair.startsWith(previous+' ')){
      choice=pair.slice(previous.length+1)
      best=count
    }
  }
  return choice
}
function learnWord(text){
  const word=text.match(lastWord)?.[0]
  if(!word||!/^\p{L}{3,24}$/u.test(word)||suffix)return
  const previous=text.slice(0,-word.length).match(/([a-zäöüß]{1,24}) +$/i)?.[1]
  if(previous){
    const pair=previous.toLowerCase()+' '+word
    pairs.set(pair,(pairs.get(pair)||0)+1)
    if(pairs.size>64)pairs.delete(pairs.keys().next().value)
  }
  const count=seenWords.get(word)||0
  if(count>=2)return
  seenWords.set(word,count+1)
  if(seenWords.size>64)seenWords.delete(seenWords.keys().next().value)
  if(count)syncVocabulary()
}
function syncVocabulary(){
  worker?.postMessage({learn:[...seenWords].filter(([,n])=>n===2).map(([word])=>word)})
}
function input(label,touch){
  if(['123','#+=','ABC','⇧'].includes(label)){
    if(label==='⇧'){
      const now=performance.now()
      locked=!locked&&now-lastShift<350
      lastShift=locked?-Infinity:now
      upper=locked||!upper
    }
    else symbols=label==='123'?1:label==='#+='?2:0
    draw(demo,upper,symbols)
    demo.querySelector('.on')?.classList.toggle('locked',locked)
    return
  }
  if(label==='⌫')editId++
  let text=beforeCursor()
  if(label==='⌫'&&undo?.after===text){
    const original=undo.before
    rejected.add(original.match(lastWord)?.[0])
    undo=null
    write(original)
    return
  }
  undo=null
  if(label.length===1&&centers[label.toLowerCase()])taps[text.length]=touch||centers[label.toLowerCase()]
  const space=label==='Deutsch'||label==='English'||label===' '
  const now=performance.now()
  if(space&&now-lastSpace<1100&&/[\p{L}\d] $/u.test(text)){
    lastSpace=-Infinity
    write(text.slice(0,-1)+'. ')
    return
  }
  lastSpace=space?now:-Infinity
  if(space&&!suffix&&text.match(lastWord)?.[0].length>=3&&evaluated!==revision&&(engine||ready)){
    finishWord(text)
    return
  }
  if(space&&correction?.text!==text)learnWord(text)
  if(space&&!suffix&&correction?.text===text){
    const fixed=text.replace(lastWord,correction.word)
    undo={before:text,after:fixed+' '}
    text=fixed
  }
  write(label==='⌫'?characters(text).slice(0,-1).join(''):text+({'↵':'\n',English:' ',Deutsch:' ','☺':'😊'}[label]??label))
}
$('#clear').onclick=()=>{seenWords.clear();pairs.clear();rejected.clear();syncVocabulary();symbols=false;locked=false;suffix='';undo=null;editId++;write('')}
const words=(en?'have hello coffee morning today tippwerk thanks please good evening day love i you we and how are it nice hey yes no later house world test write keyboard typing swipe water pizza sun great night everything fine london':'bin bist ist sind seid war werden kann will muss schon noch nicht in auf nach mit bei aus zum habe gäbe haben hallo kaffee morgen heute tippwerk danke bitte guten abend tag liebe ich du wir und wie geht es dir schön hey ja nein bis gleich später haus welt test schreiben tastatur tippen wischen wasser pizza sonne super gut nacht alles klar Berlin').split(' ')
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
const patterns=words.filter(w=>w.length>1).map(word=>[word,sample([...word.toLowerCase()].map(c=>centers[c]))])
function swipeCase(word,capital){
  return capital?word[0].toUpperCase()+word.slice(1):word
}
function recognize(points){
  const trace=sample(points)
  const scores=patterns.map(([word,pattern])=>[word,pattern.reduce((sum,p,i)=>sum+distance(p,trace[i])*(i===0||i===31?5:1),0)])
  return scores.sort((a,b)=>a[1]-b[1]).slice(0,3).map(([word])=>swipeCase(word,upper))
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
  if(!key||e.button!==0)return
  // Two-thumb typing: settle the earlier tap in press order.
  if(gesture){
    if(gesture.swiping||gesture.id===e.pointerId)return
    finishTouch(gesture)
    gesture=null
    key=demo.querySelector('.pad button[data-key="'+CSS.escape(key.dataset.key)+'"]')||
      [...demo.querySelectorAll('.pad button')].find(k=>k.dataset.key.toLowerCase()===key.dataset.key.toLowerCase())
    if(!key)return
  }
  key=boosted(key,point(e))
  gesture={id:e.pointerId,key,points:[point(e)],swiping:false}

  startTouch(gesture)
  demo.setPointerCapture(e.pointerId)
}
demo.onpointermove=e=>{
  if(gesture?.id!==e.pointerId)return
  const p=point(e), points=gesture.points
  if(moveControl(gesture,p)||symbols||!centers[gesture.key.dataset.key.toLowerCase()])return
  const now=performance.now()
  for(const sample of e.getCoalescedEvents?.()||[]){
    const q=point(sample)
    if(distance(points.at(-1),q)>2){
      points.push(q)
      gesture.times.push(Math.max(0,Math.round(now-gesture.start+sample.timeStamp-e.timeStamp)))
    }
  }
  if(distance(points.at(-1),p)>1){
    points.push(p)
    gesture.times.push(Math.round(now-gesture.start))
  }
  const elapsed=now-gesture.start
  const guard=gesture.start-lastTap<350?Math.max(0,1-elapsed/400):0
  const unit=en?39.6:36
  const travel=distance(points[0],p)
  const longPath=points.length>=4&&points.some(q=>distance(points[0],q)>unit*2.2)
  if(!gesture.swiping&&(longPath||(elapsed>=20+240*guard&&travel>unit*Math.max(.6,.4+4.8*guard)))){
    gesture.swiping=true
    wantsNeural=true
    if(ready)worker.postMessage({neural:true})
    hideBubble(gesture)
    // As in the app: no suggestions until the finger lifts.
    demo.classList.remove('correcting')
    demo.restorable=null
    suggestions(demo,[])
  }
  if(!gesture.swiping)return
  gesture.key.classList.remove('pressed')
  demo.querySelector('.trail path').setAttribute('d','M'+points.slice(-32).join(' L'))
}
demo.onpointerup=e=>{
  if(gesture?.id!==e.pointerId)return
  const active=gesture
  const {points,swiping,times}=active
  gesture=null
  if(swiping){
    points.push(point(e))
    times.push(Math.round(performance.now()-active.start))
    const before=beforeCursor().replace(/(\S)$/,'$1 ')
    const capital=upper
    const draft=before+recognize(points)[0]+' '
    const id=editId
    write(draft)
    // Keep subsequent keystrokes, but never undo a manual edit or a clear.
    dictionary(before,'',points,true,times).then(([choice])=>{
      if(!choice||choice.score < -30||id!==editId||!beforeCursor().startsWith(draft))return
      const fixed=before+swipeCase(choice.word,capital)+' '
      if(fixed===draft)return
      const tail=beforeCursor().slice(draft.length)
      taps.splice(before.length,draft.length-before.length,...Array(fixed.length-before.length))
      write(fixed+tail)
    })
  }else finishTouch(active)
}
demo.onlostpointercapture=e=>{
  if(gesture?.id!==e.pointerId)return
  const {swiping}=gesture
  hideBubble(gesture)
  demo.classList.remove('tracking')
  endDeleteSwipe(gesture)
  gesture=null
  demo.querySelector('.trail path').removeAttribute('d')
  if(swiping)predict()
}
demo.onclick=e=>{
  const key=e.target.closest('button')
  if(!key)return
  if(key.hasAttribute('data-restore'))restoreDeleted()
  else if(key.closest('.strip'))accept(key.dataset.word,key.hasAttribute('data-following'))
  else if(e.detail===0)input(key.dataset.key)
}
document.addEventListener('keydown',e=>{
  if(gesture||e.isComposing)return
  const rect=demo.getBoundingClientRect()
  if(rect.top<0||rect.top>innerHeight*.8||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.target.closest('button,a')&&['Enter',' '].includes(e.key))return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault()
    moveCaret(e.key==='ArrowLeft'?-1:1)
    return
  }
  const label=({Backspace:'⌫',Enter:'↵'})[e.key]??e.key
  if(label.length===1){
    if(e.target.closest('button,a'))e.target.blur()
    e.preventDefault()
    input(label)
  }
})

// Keep at most one inference in flight. Drop results for outdated text.
const indicator=$('#model')
let engine, revision=0, debounce
let taps=[],correction,undo,editId=0
const lastWord=/[a-zäöüß]+$/i
function accept(word,following){
  if(!word)return
  editId++
  undo=null
  const context=following?beforeCursor()+' ':beforeCursor().replace(lastWord,'')
  taps.length=context.length
  if(!following&&beforeCursor()===context+word)rejected.add(word)
  learnWord(context+word)
  write(context+word+' ')
}
function preview(text,partial){
  if(!text)return initial
  if(!partial)return []
  const matches=words.filter(w=>w.startsWith(partial.toLowerCase())&&w!==partial.toLowerCase())
  return [matches[0],partial,matches[1]]
}
let stage='basic'
let wantsNeural=false,supplementReady=en
let worker,swipeReady=false,ready=false,extended=false,serial=0
const waiting=new Map()
function loadDictionary(){
  if(worker)return
  worker=new Worker('dictionary.js?v=8'+(en?'&en':''),{type:'module'})
  worker.onmessage=({data})=>{
    if(data.stage){
      stage=data.stage
      if(data.reason)console.warn('Keyboard engine:',data.reason)
      if(stage==='swift'){syncVocabulary();predict()}
      return
    }
    if(data.indexed){swipeReady=true;return}
    if(data.ready&&wantsNeural)worker.postMessage({neural:true})
    if(data.extended)supplementReady=true
    if(data.ready||data.extended){
      ready=true
      predict()
    }else{
      waiting.get(data.id)?.(data.results)
      waiting.delete(data.id)
    }
  }
  worker.onerror=()=>{
    ready=swipeReady=false
    for(const resolve of waiting.values())resolve([])
    waiting.clear()
    worker.terminate()
    worker=null
  }
}
function dictionary(context,partial,points,swipe=false,times=null){
  if(!ready)return Promise.resolve([])
  const id=++serial
  return new Promise(resolve=>{
    waiting.set(id,resolve)
    worker.postMessage({id,context,partial,points,swipe,times})
  })
}
const retry=en?'Basic suggestions · retry':'Basisvorschläge · erneut laden'
let evaluated=-1, queue=Promise.resolve(), recent
function evaluateWord(text,commit=false){
  if(recent?.revision===revision){
    if(commit)recent.commit=true
    return recent.result
  }
  const task={revision,commit}
  recent=task
  const partial=text.match(lastWord)?.[0]||''
  const context=text.slice(0,text.length-partial.length)
  const points=[...partial.toLowerCase()].map((c,i)=>taps[context.length+i]||centers[c]||[-1,-1])
  const dict=dictionary(context,partial,points)
  // Show dictionary hits immediately, even when the previous inference is running.
  dict.then(raw=>{
    if(raw.length&&revision===task.revision&&!gesture?.swiping&&evaluated!==revision){
      suggestions(demo,rankStrip(partial,raw,[],en).slots)
    }
  })
  queue=queue.then(async()=>{
    if(!task.commit&&task.revision!==revision)return
    let lm=[]
    if(engine){
      try{lm=await engine(context,partial,()=>!task.commit&&task.revision!==revision)}
      catch{
        engine=null
        indicator.textContent=retry
        indicator.disabled=false
      }
    }
    const raw=await dict
    if(!task.commit&&task.revision!==revision)return
    if(ready&&stage!=='basic'&&stage!=='fallback'){
      const id=++serial
      const result=await new Promise(resolve=>{
        waiting.set(id,resolve)
        worker.postMessage({rank:true,id,context,partial,points,raw,lm})
      })
      if(result?.words){
        if(task.revision===revision)boosts=result.boosts
        const lower=partial.toLowerCase()
        if(!task.commit&&task.revision===revision&&result.valid&&!result.fix&&partial&&lm.some(x=>!x.completion&&x.word.toLowerCase()===lower&&x.p>.9)){
          // Keep the accepted spelling in the middle and offer the next word.
          const next=await engine(text+' ','').catch(()=>[])
          if(next.length)return {slots:[next[0].word,partial,next[1]?.word],following:true}
        }
        // A correction the user took back is not made again.
        if(rejected.has(partial))result.fix=false
        return nativeStrip(partial,result,lm)
      }
    }
    const decision=rankStrip(partial,raw,lm,en)
    if(rejected.has(partial))decision.fix=null
    return decision
  })
  task.result=queue
  return queue
}

async function finishWord(text){
  // Do not lose the last keystroke when space beats the debounce timer.
  const result=evaluateWord(text,true)
  const draft=text+' '
  write(draft)
  const id=editId
  const decision=await result
  if(!beforeCursor().startsWith(draft)||id!==editId)return
  if(!decision?.fix){learnWord(text);return}
  const fixed=text.replace(lastWord,decision.fix)+' '
  const tail=beforeCursor().slice(draft.length)
  if(!tail)undo={before:text,after:fixed}
  taps.splice(text.length-text.match(lastWord)[0].length,text.match(lastWord)[0].length,...Array(decision.fix.length))
  write(fixed+tail)
}

function predict(){
  const request=++revision
  correction=null
  boosts={}
  demo.classList.remove('correcting')
  const text=beforeCursor(), partial=text.match(lastWord)?.[0]||''
  if(text&&ready&&!extended){
    worker.postMessage({extend:true})
    extended=true
  }
  clearTimeout(debounce)
  if(!text||(!engine&&!ready)){
    suggestions(demo,preview(text,partial))
    return
  }
  // Old words must not be selectable for the new prefix.
  const displayed=[...demo.querySelectorAll('.strip button:not([data-following])')].map(b=>b.dataset.word)
  suggestions(demo,partial?[displayed.find(w=>w?.toLowerCase().startsWith(partial.toLowerCase())&&w!==partial),partial,'']:[])
  debounce=setTimeout(async()=>{
    if(request!==revision)return
    const decision=await evaluateWord(text)
    if(request!==revision||gesture?.swiping||!decision)return
    evaluated=request
    correction=decision.fix?{text,word:decision.fix}:null
    demo.classList.toggle('correcting',!!correction)
    const personal=!partial&&learnedNext(text)
    if(personal){
      const [left,centre,right]=decision.slots
      const others=[centre,left,right].filter(w=>w&&w.toLowerCase()!==personal.toLowerCase())
      suggestions(demo,[others[0],personal,others[1]])
    }else suggestions(demo,decision.slots,decision.following)
  },8)
}
async function startModel(){
  if(engine||indicator.disabled)return
  indicator.disabled=true
  indicator.textContent=en?'Loading English model …':'Deutsches Sprachmodell lädt …'
  try{
    loadDictionary()
    engine=await (await import('./prediction.js?v=9')).load(en,(context,probs)=>worker?.postMessage({context,probs}))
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

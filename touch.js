// Layout units stay at 402 points across display sizes.
const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'})
const characters=text=>Array.from(segmenter.segment(text),item=>item.segment)
const alternates=document.documentElement.lang==='en'?
  {a:'àáâäæãå',e:'èéêë',i:'îïíì',o:'ôöòóœøõ',u:'ûüùú',s:'ß',c:'ç',n:'ñ'}:
  {a:'äàáâãåæ',e:'éèêëė',i:'íìîï',o:'öóòôõøœ',u:'üúùû',s:'ßśš',c:'çćč',n:'ñń',y:'ÿ',z:'žźż'}
Object.assign(alternates,{'1':'¹½⅓¼⅛','2':'²⅔','3':'³¾⅜','0':'°ⁿ∅','-':'–—•·','&':'§¶','"':'„“”«»','^':'√π∆↑↓←→','*':'×÷','=':'≠≈÷×','<':'≤«‹','>':'≥»›','•':'◦·©®™✓℅','€':'$£¥₩₹','$':'€£¥₩₹',"'":'‘’','.' :'…'})
let suffix='',boosts={},lastTap=-Infinity,lastSpace=-Infinity,locked=false,lastShift=-Infinity
function renderText(text){
  const caret=document.createElement('i')
  caret.className='caret'
  note.replaceChildren()
  if(text||suffix){
    note.append(text,caret,suffix)
    const top=caret.getBoundingClientRect().top-note.getBoundingClientRect().top
    if(top<0)note.scrollTop+=top
    else if(top+caret.offsetHeight>note.clientHeight)note.scrollTop+=top+caret.offsetHeight-note.clientHeight+6
  }
}
function moveCaret(delta){
  if(pendingSwipe){
    pendingSwipe.push(()=>moveCaret(delta))
    return
  }
  const full=characters(note.textContent)
  const pos=Math.max(0,Math.min(full.length,characters(beforeCursor()).length+delta))
  editId++
  undo=null
  suffix=full.slice(pos).join('')
  write(full.slice(0,pos).join(''))
}
function beforeCursor(){
  return note.textContent.slice(0,note.textContent.length-suffix.length)
}
function boosted(key,[x,y]){
  if(!centers[key.dataset.key.toLowerCase()]||symbols||demo.dataset.panel)return key
  const step=en?39.6:36,reach=step*.18
  const [cx,cy]=centers[key.dataset.key.toLowerCase()]
  if(Math.abs(x-cx)<(step-6)*.28&&Math.abs(y-cy)<44*.28)return key
  let best=Infinity,choice=key
  for(const [letter,[a,b]] of Object.entries(centers)){
    const d=Math.hypot(Math.max(0,Math.abs(x-a)-(step-6)/2),Math.max(0,Math.abs(y-b)-22))
    const score=d-(boosts[letter]||0)*reach
    if(d<reach&&score<best){
      best=score
      choice=demo.querySelector('[data-key="'+(upper?letter.toUpperCase():letter)+'"]')||key
    }
  }
  return choice
}
function hideBubble(g){
  clearTimeout(g.timer)
  g.bubble?.remove()
  g.key.classList.remove('pressed','held')
}
// Offer the swiped-away text, including the character deleted on touch-down.
function endDeleteSwipe(g){
  if(!g.original||g.steps===undefined)return
  const original=g.original.join(''), left=beforeCursor()
  const full=g.before.startsWith(original)?g.before:original
  const removed=full.slice(left.length)
  if(!full.startsWith(left)||!removed.trim())return
  demo.restorable=removed
  predict()
}
function restoreDeleted(){
  const removed=demo.restorable
  if(!removed)return
  editId++
  undo=null
  write(beforeCursor()+removed)
}
function finishTouch(g){
  endDeleteSwipe(g)
  hideBubble(g)
  demo.classList.remove('tracking')
  if(!g.consumed){
    const value=g.alt||g.key.dataset.key
    input(value,g.points[0])
    if(centers[value.toLowerCase()])lastTap=performance.now()
  }
}
function startTouch(g){
  const key=g.key, label=key.dataset.key
  key.classList.add('pressed')
  g.start=performance.now()
  g.times=[0]
  if(label==='⌫'){
    g.consumed=true
    if(pendingSwipe){
      input(label)
      return
    }
    g.before=beforeCursor()
    input(label)
    // In the emoji search the key edits the query, so there is no delete swipe.
    if(!demo.dataset.panel)g.original=characters(beforeCursor())
    const repeat=()=>{
      if(gesture!==g)return
      g.repeating=true
      input(label)
      g.timer=setTimeout(repeat,60)
    }
    g.timer=setTimeout(repeat,400)
    return
  }
  if(key.classList.contains('space')){
    if(demo.dataset.panel)return
    g.timer=setTimeout(()=>{g.consumed=true;demo.classList.add('tracking')},450)
    return
  }
  if(label.length!==1||['⇧','☺','↵'].includes(label))return
  const bubble=document.createElement('div')
  g.bubble=bubble
  bubble.className='key-preview'
  bubble.textContent=label
  const middle=key.offsetLeft+key.offsetWidth/2
  bubble.style.left=middle+'px'
  bubble.style.bottom=(key.parentNode.offsetHeight-key.offsetTop-4)+'px'
  key.parentNode.append(bubble)
  const extra=alternates[label.toLowerCase()]||key.dataset.hint
  if(!extra)return
  g.timer=setTimeout(()=>{
    const options=[...extra].map(c=>label!==label.toLowerCase()?c==='ß'?'ẞ':c.toUpperCase():c)
    const width=key.parentNode.clientWidth
    const unit=width/11
    const index=Math.max(0,Math.ceil((middle+(options.length-.5)*unit-width)/unit))
    g.options=options.slice(0,index+1).reverse().concat(options.slice(index+1))
    g.index=index
    bubble.classList.add('expanded')
    bubble.style.left=Math.max(0,Math.min(width-unit*options.length,middle-(index+.5)*unit))+'px'
    bubble.replaceChildren(...g.options.map(c=>{
      const item=document.createElement('b')
      item.textContent=c
      return item
    }))
    selectAlternate(g,0)
  },300)
}
function selectAlternate(g,dx){
  const index=Math.max(0,Math.min(g.options.length-1,g.index+Math.round(dx/36)))
  g.alt=g.options[index]
  Array.from(g.bubble.children).forEach((el,i)=>el.classList.toggle('selected',i===index))
}
function moveControl(g,p){
  const dx=p[0]-g.points[0][0]
  if(g.options){selectAlternate(g,dx);return true}
  if(g.key.classList.contains('space')){
    if(demo.dataset.panel)return true
    if(Math.abs(dx)>10||g.consumed){
      clearTimeout(g.timer)
      g.consumed=true
      demo.classList.add('tracking')
      const steps=Math.trunc(dx/9)
      if(steps!==(g.steps||0))moveCaret(steps-(g.steps||0))
      g.steps=steps
    }
    return true
  }
  if(g.original){
    if(!g.repeating&&(Math.abs(dx)>14||g.steps!==undefined)){
      clearTimeout(g.timer)
      const n=Math.max(0,Math.trunc(-dx/16))
      const text=dx>-8?g.before:g.original.slice(0,Math.max(0,g.original.length-n)).join('')
      if(text!==beforeCursor())write(text)
      g.steps=n
    }
    return true
  }
  return false
}

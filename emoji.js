// Emoji panel of the demo keyboard, after EmojiView and EmojiSearchBar in the app.
// demo.dataset.panel is unset (keys), "emoji" (grid) or "search" (keys type the query).
const emojiText=en?{
  search:'Describe an emoji',letters:'Letters',remove:'Delete',clear:'Clear search',grid:'Emoji',
  recent:'No recently used emoji yet',none:'No emoji found',failed:'Could not load emoji',
  tabs:['Frequently used','Smileys & people','Animals & nature','Food & drink','Activity','Travel & places','Objects','Symbols','Flags']
}:{
  search:'Emoji beschreiben',letters:'Buchstaben',remove:'Löschen',clear:'Suche leeren',grid:'Emojis',
  recent:'Noch keine Emojis verwendet',none:'Kein Emoji gefunden',failed:'Emojis konnten nicht geladen werden',
  tabs:['Häufig benutzt','Smileys & Personen','Tiere & Natur','Essen & Trinken','Aktivität','Reisen & Orte','Objekte','Symbole','Flaggen']
}
const solid=body=>svg('<g fill="currentColor" stroke="none">'+body+'</g>')
const tabIcons=[
  svg('<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12H7.5"/>'),
  svg('<circle cx="12" cy="12" r="9"/><path stroke-width="2.4" d="M9 9.6v.4m6-.4v.4"/><path d="M8 14.3q4 4 8 0"/>'),
  solid('<circle cx="7" cy="5" r="2.7"/><circle cx="17" cy="5" r="2.7"/><circle cx="12" cy="7.6" r="5.6"/><ellipse cx="12" cy="16" rx="5" ry="5.4"/><circle cx="5.9" cy="14" r="2.3"/><circle cx="18.1" cy="14" r="2.3"/><circle cx="7.6" cy="20.6" r="2.5"/><circle cx="16.4" cy="20.6" r="2.5"/><g fill="var(--bg)"><circle cx="9.9" cy="6.8" r=".8"/><circle cx="14.1" cy="6.8" r=".8"/><ellipse cx="12" cy="9.6" rx="1.7" ry="1.2"/></g>'),
  solid('<path d="M4 3h8q1 0 1 1v2H3V4q0-1 1-1M2.5 7.500h11V10h-1.7l.9 11H4q-1.5 0-1.5-1.500zM13 11.5h9v2h-9zM13.7 14.500h7.6l-.8 6q-.1 1-1.2 1h-3.6q-1.1 0-1.2-1z"/><path fill="none" stroke="currentColor" stroke-width="1.4" d="m17.5 12 .8-5 2.2-.7"/>'),
  svg('<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="m12 8.2 3.700 2.7-1.400 4.3H9.700l-1.4-4.300z"/><path d="M12 8V4m3.7 6.900 4-1.3m-5.4 5.600 2.4 3.400m-7-3.4-2.400 3.4m1-7.7-4-1.3"/>'),
  solid('<path fill-rule="evenodd" d="M7.3 5h9.4q1.500 0 2 1.4l1.500 4.1q1.800.8 1.8 2.700V19q0 1-1 1h-1.5q-1 0-1-1v-1.2h-13V19q0 1-1 1H3q-1 0-1-1v-5.8q0-1.9 1.800-2.7l1.500-4.1Q5.800 5 7.3 5m.2 2-1.1 3.200h11.2L16.500 7zM6 12.5a1.400 1.4 0 1 0 .1 0m11.9 0a1.4 1.400 0 1 0 .1 0"/>'),
  solid('<path d="M12 2a6.6 6.600 0 0 0-4 11.9q1.200 1 1.2 2.600h5.6q0-1.6 1.200-2.6A6.600 6.6 0 0 0 12 2M9.2 17.700h5.6v1.400H9.2zm.6 2.5h4.400Q13.8 22 12 22t-2.2-1.800"/>'),
  solid('<path d="M10.5 3.500 18 2v4.6l-5.7 1.200v10q0 3.7-3.600 3.7-2.700 0-2.7-2.300 0-2.2 2.700-2.7l1.800-.3z"/>'),
  solid('<path d="M4 3.5q4-2 8 0t8.5 0v11q-4.5 2-8.5 0t-6.3-.2V22H4z"/>')
]
const panel=document.createElement('div')
panel.className='emoji'
panel.innerHTML='<div class="emoji-field"><button class="emoji-open">'+svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.500 5 5"/>')+'<span class="emoji-query"></span></button>'+
  '<button class="emoji-clear" hidden>'+svg('<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path stroke="var(--key)" d="m9 9 6 6m0-6-6 6"/>')+'</button></div>'+
  '<div class="emoji-results" role="group"></div><div class="emoji-grid" role="group" tabindex="0"></div>'+
  '<div class="emoji-hint" role="status"></div>'+
  '<div class="emoji-bar"><button class="emoji-abc">ABC</button>'+tabIcons.map((icon,i)=>'<button class="emoji-tab" data-tab="'+i+'">'+icon+'</button>').join('')+
  '<button class="emoji-delete">'+icons['⌫']+'</button></div>'
demo.prepend(panel)
const [field,query,clearQuery,results,grid,hint,remove]=
  ['open','query','clear','results','grid','hint','delete'].map(name=>panel.querySelector('.emoji-'+name))
const tabs=[...panel.querySelectorAll('.emoji-tab')]
grid.setAttribute('aria-label',emojiText.grid)
results.setAttribute('aria-label',emojiText.grid)
panel.querySelector('.emoji-abc').setAttribute('aria-label',emojiText.letters)
remove.setAttribute('aria-label',emojiText.remove)
clearQuery.setAttribute('aria-label',emojiText.clear)
tabs.forEach((tab,i)=>tab.setAttribute('aria-label',emojiText.tabs[i]))

// Recents and skin tones last until the page is reloaded, like learned words.
let catalog,catalogRequest,recents=[],queryText='',hintTimer
const tones=new Map(),names=new Map()
const baseEmoji=e=>e.replace(/[\u{1F3FB}-\u{1F3FF}]/gu,'')
const identity=e=>baseEmoji(e).replaceAll('️','')
const preferred=e=>tones.get(identity(e))||e
// Sequences with several people need one tone each, so they are left alone.
const hasTones=e=>/^\p{Emoji_Modifier_Base}/u.test(e)&&e.match(/\p{Emoji_Modifier_Base}/gu).length===1
const toneVariants=e=>{
  const [first,...rest]=baseEmoji(e)
  if(rest[0]==='️')rest.shift()
  return [baseEmoji(e),...[0,1,2,3,4].map(i=>first+String.fromCodePoint(0x1F3FB+i)+rest.join(''))]
}
function loadEmoji(){
  return catalogRequest||=fetch('emoji-'+(en?'en':'de')+'.json?v=1').then(response=>{
    if(!response.ok)throw Error(response.status)
    return response.json()
  }).then(data=>{
    catalog=data.map(list=>list.map(([emoji,label,keywords])=>{
      const title=label.split('|')
      names.set(identity(emoji),title[0])
      return {emoji,names:title.map(n=>n.toLowerCase()),keywords:keywords.split('|')}
    }))
  }).catch(error=>{
    catalogRequest=null
    throw error
  })
}
function cell(emoji){
  const button=document.createElement('button')
  button.className='emoji-cell'
  button.tabIndex=-1
  button.dataset.emoji=emoji
  button.textContent=preferred(emoji)
  button.setAttribute('aria-label',names.get(identity(emoji))||emoji)
  return button
}
function fillSection(section,list){
  section.style.setProperty('--columns',Math.ceil(list.length/4))
  section.hidden=!list.length
  section.replaceChildren(...list.map(cell))
}
function selectTab(index){
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===index))
}
function scrollToTab(index){
  grid.scrollLeft=grid.children[index].offsetLeft-grid.children[recents.length?0:1].offsetLeft
  selectTab(index)
}
function showHint(text,brief){
  clearTimeout(hintTimer)
  hint.textContent=text
  if(brief)hintTimer=setTimeout(()=>{hint.textContent=''},1700)
}
async function openEmoji(){
  demo.dataset.panel='emoji'
  queryText=''
  renderQuery()
  showHint('')
  closeTones()
  try{await loadEmoji()}
  catch{
    if(demo.dataset.panel)showHint(emojiText.failed)
    return
  }
  if(!grid.children.length){
    for(const list of [[],...catalog]){
      const section=document.createElement('div')
      section.className='emoji-section'
      fillSection(section,list.map(x=>x.emoji))
      grid.append(section)
    }
  }
  if(demo.dataset.panel==='search')return renderResults()
  if(demo.dataset.panel!=='emoji')return
  fillSection(grid.children[0],recents)
  scrollToTab(recents.length?0:1)
}
function lowerKeys(){
  if(upper&&!locked){upper=false;draw(demo,upper,symbols)}
}
function openSearch(){
  demo.dataset.panel='search'
  symbols=false
  upper=locked=false
  draw(demo,upper,symbols)
  renderQuery()
}
function closeEmoji(){
  delete demo.dataset.panel
  closeTones()
  const text=beforeCursor()
  symbols=false
  upper=locked||!text||/[.!?] $|\n$/.test(text)
  draw(demo,upper,symbols)
}
function renderQuery(){
  const searching=demo.dataset.panel==='search'
  query.textContent=queryText||emojiText.search
  query.classList.toggle('empty',!queryText)
  field.setAttribute('aria-label',emojiText.search+(queryText?': '+queryText:''))
  clearQuery.hidden=!queryText
  if(searching)renderResults()
}
// Name word first, then whole keyword, keyword prefix and word inside a keyword.
function searchEmoji(text){
  const q=text.trim().toLowerCase()
  const rank=item=>{
    if(item.names.some(n=>n.startsWith(q)||n.includes(' '+q)))return 0
    if(item.keywords.includes(q))return 1
    if(item.keywords.some(w=>w.startsWith(q)))return 2
    return [...item.names,...item.keywords].some(w=>w.includes(' '+q)||w.includes('-'+q))?3:4
  }
  return catalog.flat().map(item=>[rank(item),item.emoji]).filter(([r])=>r<4).sort((a,b)=>a[0]-b[0]).slice(0,60).map(([,e])=>e)
}
function renderResults(){
  closeTones()
  const found=!queryText?recents:catalog?searchEmoji(queryText):[]
  const old=[...results.children].map(el=>el.dataset.emoji)
  results.replaceChildren(...found.map((emoji,i)=>{
    const button=cell(emoji)
    button.tabIndex=0
    if(old[i]!==emoji&&i<9){
      button.classList.add('grow')
      button.style.animationDelay=i*22+'ms'
    }
    return button
  }))
  results.scrollLeft=0
  showHint(queryText&&catalog&&!found.length?emojiText.none:'')
}
// Called by input() for every key pressed while searching.
function searchKey(label){
  if(label==='↵'||label==='☺')return openEmoji()
  if(label==='⌫')queryText=characters(queryText).slice(0,-1).join('')
  else{
    const text=label==='Deutsch'||label==='English'?' ':label.toLowerCase()
    if(text!==' '||queryText&&!queryText.endsWith(' '))queryText=(queryText+text).slice(0,40)
  }
  lowerKeys()
  renderQuery()
}
function pickEmoji(emoji){
  editId++
  undo=null
  recents=[emoji,...recents.filter(e=>identity(e)!==identity(emoji))].slice(0,30)
  write(beforeCursor()+emoji)
  if(demo.dataset.panel==='search')lowerKeys()
}

// Skin tones open on a long press and stay open until one is chosen.
let toneMenu,holdTimer,held=false,pressed=false,drag
function closeTones(){
  toneMenu?.remove()
  toneMenu=null
}
function openTones(button){
  held=true
  closeTones()
  toneMenu=document.createElement('div')
  toneMenu.className='emoji-tones'
  toneMenu.append(...toneVariants(button.dataset.emoji).map(variant=>{
    const option=document.createElement('button')
    option.textContent=option.dataset.tone=variant
    option.setAttribute('aria-label',variant)
    option.classList.toggle('selected',variant===button.textContent)
    return option
  }))
  panel.append(toneMenu)
  const area=panel.getBoundingClientRect(),box=button.getBoundingClientRect()
  const left=box.x+box.width/2-area.x-toneMenu.offsetWidth/2
  toneMenu.style.left=Math.max(4,Math.min(area.width-toneMenu.offsetWidth-4,left))+'px'
  toneMenu.style.top=Math.max(2,box.y-area.y-toneMenu.offsetHeight)+'px'
}
function stopPress(){
  clearTimeout(holdTimer)
  drag=null
}
panel.onpointerdown=e=>{
  if(e.button!==0)return
  pressed=true
  held=false
  if(catalog&&demo.dataset.panel==='emoji')showHint('')
  if(toneMenu&&!e.target.closest('.emoji-tones')){
    closeTones()
    held=true
    return
  }
  const button=e.target.closest('.emoji-cell')
  if(button&&hasTones(button.dataset.emoji))holdTimer=setTimeout(()=>openTones(button),400)
  // Touch scrolls natively. A mouse drags the row.
  const row=e.target.closest('.emoji-grid,.emoji-results')
  if(row&&e.pointerType==='mouse')drag={row,x:e.clientX,left:row.scrollLeft}
  if(e.target.closest('.emoji-delete')){
    held=true
    const repeat=()=>{
      input('⌫')
      holdTimer=setTimeout(repeat,80)
    }
    input('⌫')
    holdTimer=setTimeout(repeat,400)
  }
}
addEventListener('pointermove',e=>{
  if(!drag||toneMenu)return
  const dx=e.clientX-drag.x
  if(Math.abs(dx)>5){
    clearTimeout(holdTimer)
    held=true
  }
  if(held)drag.row.scrollLeft=drag.left-dx
})
for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,stopPress)
remove.onpointerleave=stopPress
panel.oncontextmenu=e=>e.preventDefault()
grid.addEventListener('scroll',()=>{
  // A scroll cancels a long press that has not fired yet.
  if(!toneMenu&&!remove.matches(':active'))clearTimeout(holdTimer)
  const edge=grid.scrollLeft+grid.clientWidth*.15
  let current=1
  ;[...grid.children].forEach((section,i)=>{if(!section.hidden&&section.offsetLeft<=edge)current=i})
  if(!recents.length||grid.children[0].hidden)current=Math.max(1,current)
  else if(grid.children[1].offsetLeft>edge)current=0
  if(grid.scrollLeft<grid.scrollWidth-grid.clientWidth-2)selectTab(current)
},{passive:true})
panel.onclick=e=>{
  e.stopPropagation()
  // Safari can send the click of the key that opened the panel to the panel.
  const real=e.detail===0||pressed
  pressed=false
  if(!real)return
  const button=e.target.closest('button')
  if(!button||held&&e.detail!==0)return
  if(button.dataset.tone){
    const tone=button.dataset.tone
    tones.set(identity(tone),tone)
    for(const el of panel.querySelectorAll('.emoji-cell'))if(identity(el.dataset.emoji)===identity(tone))el.textContent=tone
    closeTones()
    pickEmoji(tone)
  }else if(button.dataset.emoji)pickEmoji(preferred(button.dataset.emoji))
  else if(button===field){if(demo.dataset.panel==='emoji')openSearch()}
  else if(button===clearQuery){queryText='';renderQuery()}
  else if(button===remove)input('⌫')
  else if(button.dataset.tab){
    const index=Number(button.dataset.tab)
    if(!catalog)return
    if(index===0&&grid.children[0].hidden)showHint(emojiText.recent,true)
    else scrollToTab(index)
  }else closeEmoji()
}
panel.onkeydown=e=>{
  const step={ArrowLeft:-4,ArrowRight:4,ArrowUp:-1,ArrowDown:1}[e.key]
  if(!step||!e.target.closest('.emoji-grid'))return
  e.preventDefault()
  e.stopPropagation()
  const cells=[...grid.querySelectorAll('.emoji-cell')]
  const left=grid.getBoundingClientRect().left
  const index=cells.indexOf(e.target)
  const next=index<0?cells.find(el=>el.getBoundingClientRect().left>=left-1):cells[index+step]
  next?.focus()
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!demo.dataset.panel)return
  if(toneMenu)closeTones()
  else if(demo.dataset.panel==='search')openEmoji()
  else closeEmoji()
})

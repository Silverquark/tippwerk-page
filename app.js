const $ = s => document.querySelector(s)
const phone = $('.phone'), note = $('#note'), keyboard = $('.keyboard')
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const original = note.innerHTML
let typed = '', shift = false, numbers = false, current = -1
const lines = $('.waves g')
for(let i=0;i<60;i++){
  const t = i/59
  lines.insertAdjacentHTML('beforeend', `<path opacity="${.28+.57*t}" d="M 0 ${800+i*6} C 600 ${1100-i*4}, 840 ${200+i*13}, 1160 ${510+i*4} S 1550 ${100+i*9}, 1750 ${130+i*12}"/>`)
}
function suggestions(words){
  $('.suggestions').replaceChildren(...words.map(word=>{
    const el=document.createElement('div')
    el.textContent=word
    return el
  }))
}
function renderKeys(){
  const rows = numbers ? ['1234567890','@#€%&-+()/','!?„“:;='] : ['qwertzuiopü','asdfghjklöä','yxcvbnm']
  $('#keys').replaceChildren()
  rows.forEach((row,i)=>{
    const line=document.createElement('div')
    line.className='row'
    const labels=[...(shift?row.toUpperCase():row)]
    if(i===2){labels.unshift('⇧');labels.push('⌫')}
    for(const label of labels) addKey(line,label,'⇧⌫'.includes(label)?'special':'')
    $('#keys').append(line)
  })
  const bottom=document.createElement('div')
  bottom.className='row'
  ;[numbers?'ABC':'123','☺',',','Deutsch','.','↵'].forEach((label,i)=>addKey(bottom,label,['special','special','','space','','special enter'][i]))
  $('#keys').append(bottom)
}
function addKey(line,label,style){
  const key=document.createElement('button')
  key.className=style
  key.textContent=label
  key.tabIndex=current===4?0:-1
  key.onclick=()=>input(label)
  line.append(key)
}
function input(label){
  if(current!==4)return
  if(label==='123'||label==='ABC'){numbers=!numbers;renderKeys();return}
  if(label==='⇧'){shift=!shift;renderKeys();return}
  if(label==='⌫') typed=[...typed].slice(0,-1).join('')
  else if(typed.length<200)typed+=({'↵':'\n',Deutsch:' ','☺':'😊'}[label]??label)
  if(shift){shift=false;renderKeys()}
  note.textContent=typed
  $('.paper').scrollTop=$('.paper').scrollHeight
}
$('#clear').onclick=()=>{typed='';input('⌫')}
document.addEventListener('keydown',e=>{
  if(current!==4||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.target.closest('button,a')&&['Enter',' '].includes(e.key))return
  const label=({Backspace:'⌫',Enter:'↵'})[e.key]??e.key
  if(label.length===1){e.preventDefault();input(label)}
})
document.querySelectorAll('.themes button').forEach((button,i,all)=>{
  button.onclick=()=>{
    keyboard.className='keyboard '+['','light','lilac'][i]
    all.forEach(el=>el.setAttribute('aria-pressed',el===button))
  }
})
function trail(){
  const keys=[...document.querySelectorAll('.row button')]
  const points=[...'halo'].map(letter=>{
    const key=keys.find(k=>k.textContent===letter)
    return [key.offsetLeft+key.offsetWidth/2,key.offsetTop+key.offsetHeight/2]
  })
  $('#keys').insertAdjacentHTML('beforeend',`<svg id="trail"><polyline points="${points.join(' ')}" pathLength="1" stroke="#ff6a2b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" fill="none"/></svg>`)
}
function scene(i){
  current=i
  $('.stage').classList.toggle('demo',i===4)
  shift=numbers=false
  renderKeys()
  note.innerHTML=[original,'<em>Hallo</em>','Sieht gut<br>aus<em>.</em>','Nur für<br>mich<em>.</em>',''][i]
  if(i===4)note.textContent=typed
  suggestions([['tippen','Tippen','Tipps'],['Hallo','Hallo!','Hallöchen'],['aus','aus!','aus.'],['mich','mich.','dich'],['ich','und','du']][i])
  if(i===1)trail()
}
const clamp=v=>Math.max(0,Math.min(1,v))
function update(){
  const pos=scrollY/$('#start').offsetHeight
  const i=Math.min(4,Math.round(pos))
  if(i!==current)scene(i)
  const t=motion.matches?clamp(pos-i+.5):.5
  const blend=(a,b)=>a+(b-a)*t
  const angle=motion.matches?[9,-7,5,-5,0][i]*Math.sin(t*Math.PI):0
  phone.style.transform=`rotateY(${-angle*1.6}deg) rotateX(${angle*.55}deg) rotateZ(${angle}deg) scale(${1-.08*Math.abs(2*t-1)})`
  const lift = Math.sin(Math.PI * clamp(pos - 1))
  document.querySelectorAll('.row').forEach((row,index)=>{
    const depth = motion.matches ? lift * (4-index) : 0
    row.style.transform = depth ? `perspective(650px) translate3d(${-depth*1.6}cqw,${-depth*3.2}cqw,${depth*22}px) rotateX(${depth*4}deg)` : ''
    row.style.filter = depth ? `drop-shadow(0 ${depth*1.5}cqw ${depth}cqw #0009)` : ''
  })
  lines.style.transform='translateY('+(-45*(motion.matches?pos:0))+'px)'
  if(i===1)$('#trail polyline').style.strokeDashoffset=1-clamp(blend(-.22,2.4))
}
addEventListener('scroll',update,{passive:true})
addEventListener('resize',()=>{current=-1;update()})
update()

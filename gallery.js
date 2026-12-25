(()=>{
  const rail=$('.gallery'), cards=[...rail.children]
  const prev=$('.gallery-controls .prev'), next=$('.gallery-controls .next')
  const pause=$('.gallery-controls .pause')
  function edges(){
    prev.disabled=rail.scrollLeft<2
    next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2
  }
  function step(direction){
    const stride=cards[1].offsetLeft-cards[0].offsetLeft
    const index=direction>0?Math.floor(rail.scrollLeft/stride+.02)+1:Math.ceil(rail.scrollLeft/stride-.02)-1
    rail.scrollTo({left:stride*index,behavior:motion.matches?'smooth':'instant'})
    edges()
  }
  prev.onclick=()=>step(-1)
  next.onclick=()=>step(1)
  rail.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    step(e.key==='ArrowRight'?1:-1)
  }
  rail.addEventListener('scroll',edges,{passive:true})
  new ResizeObserver(edges).observe(rail)
  const ease=(t,a,b)=>(1-Math.cos(Math.PI*Math.max(0,Math.min(1,(t-a)/(b-a)))))/2
  const pulse=(t,a,b)=>ease(t,a,a+.07)-ease(t,b-.07,b)
  const setText=(el,str)=>{if(el.textContent!==str)el.textContent=str}
  function touch(board,x,y,vertical=false){
    const pad=board.querySelector('.pad')
    const finger=document.createElement('div'), track=document.createElement('div')
    finger.className='finger'
    track.className='track'
    pad.append(track,finger)
    track.style.right=100-x/4.02+'%'
    track.style.top=(y/4.02-.8)+'cqw'
    if(vertical)track.style.transform='rotate(-90deg)'
    return (distance,alpha)=>{
      track.style.width=distance/4.02+'cqw'
      finger.style.left=(x-(vertical?0:distance))/4.02+'%'
      finger.style.top=(y+(vertical?distance:0))/4.02+'cqw'
      track.style.opacity=finger.style.opacity=alpha
    }
  }
  function erase(board,scene){
    const phrase=scene.querySelector('.phrase')
    const base=en?'See you':'Bis', tail=en?' tomorrow':' morgen'
    const move=touch(board,372,134)
    suggestions(board,en?['today','tomorrow','soon']:['heute','morgen','gleich'])
    return t=>{
      const progress=ease(t,.14,.42)-ease(t,.53,.84)
      const n=Math.round(progress*tail.length)
      setText(phrase,base+tail.slice(0,tail.length-n))
      move(progress*tail.length*16,pulse(t,.05,.95))
    }
  }
  function hide(board,scene){
    suggestions(board,en?['See','I','At']:['Bis','Ich','Um'])
    const move=touch(board,201,-23,true)
    const chat=scene.querySelector('.chat')
    return t=>{
      const slide=ease(t,.29,.54)-ease(t,.79,.98)
      board.style.transform='translateY('+slide*105+'%)'
      chat.style.transform='translateY('+slide*12+'cqw)'
      move(108*ease(t,.18,.4),pulse(t,.1,.42))
    }
  }
  function zones(board,scene){
    const phrase=scene.querySelector('.phrase')
    const pad=board.querySelector('.pad')
    // Illustrate KeyBoost.swift with three distinct next letters. For three
    // dictionary completions the normalized weights are 1, 1/2 and 1/3.
    const examples=en
      ? [['Th','Think','There','Through'],['We','Were','Went','West'],['Be','Better','Best','Begin']]
      : [['He','Heute','Herz','Held'],['Ge','Geht','Gerne','Geld'],['We','Welt','Wetter','Weg']]
    const unit=en?39.6:36
    const finger=document.createElement('div')
    finger.className='finger'
    pad.append(finger)
    // Keep every outline above the entire key layer, even across a key boundary.
    const zones=[1,.5,1/3].map(weight=>{
      const frame=document.createElement('div')
      frame.className='zone'
      const area=document.createElement('div')
      frame.append(area)
      pad.append(frame)
      return {frame,area,weight}
    })
    let last=-1
    return t=>{
      const i=Math.floor(t*examples.length),u=t*examples.length-i
      const [prefix,...words]=examples[i]
      const letter=words[0][prefix.length]
      if(last!==i){
        last=i
        suggestions(board,[words[1],words[0],words[2]])
        zones.forEach(({frame},rank)=>{
          const char=words[rank][prefix.length]
          const key=pad.querySelector('[data-key="'+char+'"]')
          frame.style.left=key.style.left
          frame.style.top=key.style.top
          frame.style.width=key.style.width
        })
        const [x,y]=centers[letter]
        finger.style.left=(x+(x>280?-1:1)*(unit/2+1))/4.02+'%'
        finger.style.top=y/4.02+'cqw'
      }
      const swell=ease(u,.08,.37)-ease(u,.73,.92)
      finger.style.opacity=pulse(u,.46,.78)
      finger.style.transform='translate(-50%,-50%) scale('+(1-.38*pulse(u,.54,.73))+')'
      for(const {frame,area,weight} of zones){
        const growth=2*unit*.18*weight*swell
        frame.style.opacity=pulse(u,.02,.97)*(.46+.54*weight)
        area.style.transform='scale('+(1+growth/(unit-6))+','+(1+growth/44)+')'
      }
      setText(phrase,prefix+(u>.62?letter:''))
    }
  }
  function trail(board,d){
    const path=board.querySelector('.trail path')
    path.setAttribute('d',d)
    const length=path.getTotalLength()
    const dot=document.createElement('div')
    dot.className='finger'
    board.querySelector('.pad').append(dot)
    return t=>{
      const end=length*ease(t,.06,.65)
      const tail=Math.max(0,end-195)
      const start=tail+(end-tail)*ease(t,.65,.79)
      const point=path.getPointAtLength(end)
      dot.style.left=point.x/4.02+'%'
      dot.style.top=point.y/4.02+'cqw'
      dot.style.opacity=pulse(t,.01,.72)
      path.style.strokeDasharray=(end-start)+' '+(length+1)
      path.style.strokeDashoffset=-start
      path.style.opacity=end>start?1:0
    }
  }
  function glide(board,scene){
    const draw=trail(board,en
      ? 'M241 80 C190 48 102 9 102 26 S292 102 341 88 C366 81 359 59 340 26'
      : 'M201 80 C155 72 16 65 21 81 S240 103 290 88 C310 82 309 65 309 26')
    const msg=scene.querySelector('.message')
    suggestions(board,en?['Help','Hello','Hey']:['Halle','Hallo','Halli'])
    return t=>{
      draw(t)
      const a=pulse(t,.6,1)
      msg.style.opacity=a
      msg.style.transform='translateY('+(1-a)*10+'px)'
    }
  }
  function context(board,scene){
    const lines=[...scene.querySelectorAll('.sentence')]
    const pairs=en?[['Where I','live'],['What I','love']]:[['Ich','bin'],['In','Bonn']]
    const words=lines.map((line,i)=>{
      const word=document.createElement('em')
      word.textContent=pairs[i][1]
      line.append(pairs[i][0]+' ',word)
      return word
    })
    const draw=trail(board,en?'M359 80 Q300 7 284 31 T204 130 Q194 143 102 26':'M201 134 Q288 2 290 28 Q292 48 237 134')
    let last=-1
    return t=>{
      const i=t<.5?0:1,u=t*2-i
      draw(u)
      if(last!==i){
        suggestions(board,[pairs[1-i][1],pairs[i][1],''])
        last=i
      }
      lines.forEach((line,j)=>{
        line.style.opacity=j===i?1:.52
        const a=j===i?ease(u,.56,.68):1
        words[j].style.opacity=a
        words[j].style.transform='translateY('+(1-a)*6+'px)'
      })
    }
  }

  function trackpad(board,scene){
    const text=en?'See you soon!':'Bis morgen!'
    const excerpt=scene.querySelector('.excerpt')
    excerpt.textContent=text
    const lens=document.createElement('div')
    lens.className='lens'
    const line=document.createElement('b')
    line.textContent=text
    lens.append(line)
    board.querySelector('.strip').append(lens)
    const finger=document.createElement('div')
    finger.className='finger'
    board.querySelector('.space').append(finger)
    suggestions(board,en?['See','I','At']:['Bis','Ich','Um'])
    return t=>{
      const active=pulse(t,.08,.96)
      const travel=ease(t,.16,.51)-ease(t,.59,.9)
      const chars=travel*(en?9:7)
      finger.style.left=(76-54*travel)+'%'
      finger.style.opacity=pulse(t,.02,.99)
      board.style.setProperty('--tracking',active)
      excerpt.style.setProperty('--offset',-Math.round(chars)+'ch')
      line.style.transform='translateX(calc(-100% + '+chars+'ch))'
    }
  }
  function learning(board,scene){
    const greeting=en?'Hello ':'Hallo '
    const name='Juna'
    const label=scene.querySelector('.salutation')
    const finger=document.createElement('div')
    finger.className='finger'
    board.querySelector('.strip').append(finger)
    const keys=board.querySelector('.pad')
    let pressed,last
    return t=>{
      const round=t<.29?0:t<.58?1:2
      const u=t-round*.29
      const offer=round===2&&u>=.12
      const accepted=offer&&u>=.29
      const typed=round===2?greeting:greeting+name
      const count=Math.min(typed.length,Math.floor(u/.019))
      const value=accepted?greeting+name:typed.slice(0,count)
      setText(label,value)
      const fade=ease(u,0,.025)-ease(u,round===2?.385:.25,round===2?.42:.29)
      label.style.opacity=fade
      label.style.transform='translateY('+((1-fade)*-2)+'cqw)'
      const key=count&&u<typed.length*.019+.012?typed[count-1].toLowerCase():''
      if(pressed?.dataset.key!==key){
        pressed?.classList.remove('pressed')
        pressed=key===' '?keys.querySelector('.space'):key?keys.querySelector('[data-key="'+key+'"]'):null
        pressed?.classList.add('pressed')
      }
      const show=offer&&!accepted
      if(last!==show){
        last=show
        suggestions(board,show?['',name,'']:['','',''])
        board.classList.toggle('learned',show)
      }
      finger.style.opacity=round===2?pulse(u,.2,.36):0
      finger.style.transform='translate(-50%,-50%) scale('+(1-.32*pulse(u,.21,.36))+')'
    }
  }

  const scenes={erase,glide,hide,zones,context,trackpad,learning}
  const durations=[4400,3700,3900,6900,6200,4600,8300]
  const still=[.43,.66,.34,.196,.845,.48,.78]
  const active=new Set()
  const render=cards.map(card=>{
    const board=card.querySelector('.keyboard')
    draw(board,false)
    return scenes[card.className](board,card.querySelector('.scene'))
  })
  let paused=!motion.matches, frame, lastTime
  const elapsed=cards.map(()=>0)
  function tick(now){
    const dt=lastTime===undefined?0:Math.min(64,now-lastTime)
    lastTime=now
    for(const i of active){
      elapsed[i]=(elapsed[i]+dt)%durations[i]
      render[i](elapsed[i]/durations[i])
    }
    frame=requestAnimationFrame(tick)
  }
  function schedule(){
    cancelAnimationFrame(frame)
    lastTime=undefined
    if(!paused&&active.size&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  function controls(){
    pause.setAttribute('aria-label',paused?(en?'Play animations':'Animationen abspielen'):(en?'Pause animations':'Animationen pausieren'))
    pause.innerHTML=svg(paused?'<path d="M5 2L22 12 5 22Z"/>':'<path d="M5 3h5v18H5zM14 3h5v18h-5z"/>')
    schedule()
  }
  function reset(){
    paused=!motion.matches
    render.forEach((fn,i)=>fn(paused?still[i]:0))
    controls()
  }
  pause.onclick=()=>{paused=!paused;controls()}
  motion.addEventListener('change',reset)
  document.addEventListener('visibilitychange',schedule)
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const i=cards.indexOf(entry.target)
      if(entry.isIntersecting)active.add(i)
      else active.delete(i)
    }
    schedule()
  })
  cards.forEach(card=>observer.observe(card))
  reset()
})()

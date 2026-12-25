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
    const examples=en?[['Thi','s'],['Th','e'],['Goo','d']]:[['Ic','h'],['Gu','t'],['Un','d']]
    board.style.left=en?'-3%':'-16%'
    const finger=document.createElement('div')
    finger.className='finger'
    board.querySelector('.pad').append(finger)
    const targets=examples.map(([,letter])=>{
      const key=board.querySelector('[data-key="'+letter+'"]')
      const area=document.createElement('div')
      area.className='zone'
      key.append(area)
      return area
    })
    let last=-1
    return t=>{
      const i=Math.floor(t*3),u=t*3-i
      const [prefix,letter]=examples[i]
      if(last!==i){
        last=i
        suggestions(board,['',prefix+letter,''])
        const [x,y]=centers[letter]
        finger.style.left=(x+19)/4.02+'%'
        finger.style.top=y/4.02+'cqw'
      }
      const swell=pulse(u,.1,.8)
      finger.style.opacity=pulse(u,.47,.73)
      finger.style.transform='translate(-50%,-50%) scale('+(1-.35*pulse(u,.5,.72))+')'
      targets.forEach((area,j)=>{
        area.style.opacity=j===i?swell:0
        area.style.transform='scale('+(1+.36*swell)+','+(1+.18*swell)+')'
      })
      setText(phrase,prefix+(u>.62?letter:''))
    }
  }
  function trail(board,d){
    const path=board.querySelector('.trail path')
    path.setAttribute('d',d)
    const length=path.getTotalLength()
    const dot=document.createElementNS('http://www.w3.org/2000/svg','circle')
    dot.setAttribute('r',5)
    dot.setAttribute('fill','currentColor')
    path.parentNode.append(dot)
    return t=>{
      const end=length*ease(t,.06,.65)
      const tail=Math.max(0,end-195)
      const start=tail+(end-tail)*ease(t,.65,.79)
      const point=path.getPointAtLength(end)
      dot.setAttribute('cx',point.x)
      dot.setAttribute('cy',point.y)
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

  const scenes={erase,glide,hide,zones,context}
  const durations=[4400,3700,3900,6900,6200]
  const still=[.43,.66,.34,.21,.845]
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

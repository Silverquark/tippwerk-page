// The strip's centre is the word a space will keep or the suggested completion.
// A completion is never permission to replace a word.
function rankStrip(partial,raw,lm,en=false){
  const lower=partial.toLowerCase()
  const unique=(words,skip='')=>{
    const seen=new Set([skip])
    return words.filter(word=>{
      const id=word.toLowerCase()
      if(seen.has(id))return false
      seen.add(id)
      return true
    })
  }
  if(!partial){
    const [best,left,right]=unique([...lm,...raw].map(x=>x.word))
    return {slots:[left,best,right]}
  }
  const cap=word=>/^[A-ZÄÖÜ]/.test(partial)?word[0].toUpperCase()+word.slice(1):word
  const probability=(word,completion)=>lm.reduce((best,x)=>
    x.word.toLowerCase()===word&&!!x.completion===completion?Math.max(best,x.p):best,0)
  const keep=probability(lower,false)
  const valid=raw.some(x=>x.word.toLowerCase()===lower)||keep>=.4
  const ranked=[]
  for(const item of raw){
    const id=item.word.toLowerCase()
    if(id===lower||item.score<=0)continue
    const prefix=id.startsWith(lower)
    const p=probability(id,false)
    const match=Math.max(p,probability(id,true))
    if(valid&&prefix&&keep>.4&&match<.005)continue
    if(!prefix&&(valid||lower.length<3)&&p<.30)continue
    if(!prefix&&item.norm<.10&&p<.05)continue
    const score=12*Math.log(item.score)+Math.log(match||.0001)
    ranked.push({...item,prefix,score,p})
  }
  ranked.sort((a,b)=>b.score-a.score)
  const completions=lm.filter(x=>x.word.toLowerCase().startsWith(lower)&&x.word.length>lower.length&&
    (en||x.p>=.015)).sort((a,b)=>b.p-a.p)
  const best=ranked[0]
  const fix=best&&!valid&&!best.prefix&&lower.length>=3&&best.norm>=.185&&
    (best.p>=.30||(best.norm>.32&&best.p>=.05)||(en&&best.norm>.38))&&
    !(completions[0]?.p>best.p)
  const options=unique([...(fix?[best]:[]),...completions,...ranked].map(x=>cap(x.word)),lower)
  const centre=valid||!options.length?partial:options[0]
  return {slots:[centre===partial?options[0]:partial,centre,options[1]],fix:fix?centre:null}
}

// iOS displays the best next word in the middle. While composing, the
// unmodified spelling remains selectable even when space will correct it.
function nativeStrip(partial,{words,fix,valid},lm=[]){
  const [best,second,third]=words
  if(!partial)return {slots:[second,best,third]}
  if(fix&&best){
    // A dictionary-only guess gives way to a word the model is sure is being typed
    // ("Hal" → "Hallo", not "Hält").
    const sure=lm.find(x=>x.completion&&x.p>=.5&&x.word.toLowerCase().startsWith(partial.toLowerCase()))
    const known=lm.some(x=>!x.completion&&x.p>=.05&&x.word.toLowerCase()===best.toLowerCase())
    if(sure&&!known&&sure.word!==best)return {slots:[partial,sure.word,best],fix:sure.word}
    return {slots:[partial,best,second],fix:best}
  }
  if(!valid&&partial.length>=2){
    const lower=partial.toLowerCase()
    const completion=lm.find(x=>x.completion&&x.p>=.15&&x.word.length>partial.length&&x.word.toLowerCase().startsWith(lower))
    if(completion&&!best?.toLowerCase().startsWith(lower)){
      return {slots:[partial,completion.word,words.find(w=>w.toLowerCase().startsWith(lower)&&w!==completion.word)]}
    }
  }
  if(valid||!best)return {slots:[best,partial,second]}
  return {slots:[partial,best,second]}
}

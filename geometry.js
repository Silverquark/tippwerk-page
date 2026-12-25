export function glide(points,buckets,coordinates){
  const out=[]
  for(const [pair,entries] of buckets){
    if(distance(points[0],coordinates[pair[0]])>43||distance(points.at(-1),coordinates[pair[1]])>43)continue
    for(const {word,letters,freq} of entries){
      const path=sample([...letters].map(c=>coordinates[c]))
      let cost=0
      for(let j=0;j<32;j++)cost+=distance(path[j],points[j])*(j===0||j===31?4:1)
      out.push({word,error:cost/38,score:freq*.055-cost/38})
    }
  }
  return out.sort((a,b)=>b.score-a.score).slice(0,3)
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function sample(points){
  const lengths=[0]
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+distance(points[i-1],points[i]))
  return Array.from({length:32},(_,i)=>{
    const d=i*lengths.at(-1)/31
    const j=Math.max(1,lengths.findIndex(n=>n>=d))
    const t=(d-lengths[j-1])/(lengths[j]-lengths[j-1]||1)
    return points[j-1].map((n,k)=>n+t*(points[j][k]-n))
  })
}

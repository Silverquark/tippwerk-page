// Rebuild emoji-de.json and emoji-en.json from the app's emoji resources:
//   node tests/build-emoji.mjs ../Tippwerk/Resources/emoji
// Format: one list per category of [emoji, names, keywords], joined with "|".
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const source=process.argv[2]
const read=name=>JSON.parse(readFileSync(join(source,name),'utf8'))
const plain=text=>text.replaceAll('️','')
const entries=read('gemoji.json')
const order=[['Smileys & Emotion','People & Body'],['Animals & Nature'],['Food & Drink'],['Activities'],['Travel & Places'],['Objects'],['Symbols'],['Flags']]
for(const lang of ['de','en']){
  const words=new Map(Object.entries(read(`emoji_keywords_${lang}.json`)).map(([e,list])=>[plain(e),list]))
  const out=order.map(keys=>keys.flatMap(key=>entries.filter(e=>e.category===key)).map(e=>{
    const local=words.get(plain(e.emoji))||[]
    // The last keyword is the emoji's CLDR name. The first name labels the button.
    const names=[...new Set([local.at(-1),e.description].filter(Boolean))]
    const lower=names.map(n=>n.toLowerCase())
    const extra=[...local,...e.aliases.map(a=>a.replaceAll('_',' ')),...e.tags].map(w=>w.toLowerCase())
    return [e.emoji,names.join('|'),[...new Set(extra)].filter(w=>!lower.includes(w)).join('|')]
  }))
  writeFileSync(`emoji-${lang}.json`,JSON.stringify(out))
}

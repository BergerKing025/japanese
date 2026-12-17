/* runs off the main thread, so loading the dictionaries never freezes the page */
importScripts('kuromoji.js','lex.js');
const ready=Promise.all([
  new Promise((ok,no)=>kuromoji.builder({dicPath:'dict/'}).build((e,t)=>e?no(e):ok(t))),
  fetch('words.txt').then(r=>{if(!r.ok)throw Error('words');return r.text()}).then(EmbersLex.index)
]);
onmessage=async({data:{id,s}})=>{
  try{const[t,d]=await ready;postMessage({id,r:EmbersLex.explain(t.tokenize(s),d)})}
  catch(e){postMessage({id,r:null})}
};

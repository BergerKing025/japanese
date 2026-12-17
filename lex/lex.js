/* Splits a Japanese sentence into parts and explains each one: a dictionary meaning, the grammar, or both.
   Word splitting: kuromoji.js (Apache 2.0) with the IPADIC dictionary. Meanings: JMdict, EDRDG, CC BY-SA 4.0. */
(function(root){
"use strict";
const HAN=/\p{Script=Han}/u,hira=s=>(s||'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));

/* ---- dictionary ---- */
function index(txt){
  const m=new Map(),add=(k,e)=>{const a=m.get(k);a?a.push(e):m.set(k,[e])};
  for(const l of txt.split('\n')){
    const p=l.split('\t');if(p.length<4)continue;
    const e={l,k:p[0],r:p[1],f:p[2]};
    if(p[0])for(const x of p[0].split(','))add(x,e);
    for(const x of p[1].split(','))add(x,e);
  }
  return m;
}
const CLASS={'動詞':'v','形容詞':'a','副詞':'d','名詞':'n','連体詞':'o','接続詞':'o','感動詞':'o','接頭詞':'n'};
/* everyday words whose spelling in kana fits several dictionary entries */
const PLAIN={'いる':'to be, to exist (people and animals). Also 要る: to need','ある':'to be, to exist, to have (things)','する':'to do','できる':'can do, to be able to; to be finished or made','やる':'to do (casual). To people, animals or plants: to give','いう':'to say; to be called','こと':'thing, matter; turns a verb into a noun','もの':'thing, object; person (者)','ところ':'place; point in time','とき':'when, time','ほう':'side, direction; the one being compared','もう':'already; soon; with a negative: no longer; with a number: another','まだ':'still; with a negative: not yet','そう':'so, that way','どう':'how, what about','だれ':'who','どこ':'where','よく':'often; well','すぐ':'right away; right nearby','ちょっと':'a little; hold on','とても':'very; with a negative: not possibly','みんな':'everyone, everything','まま':'as it is, without changing','はず':'should be, expected to be','つもり':'intention, plan','さん':'Mr., Ms.: polite ending on a name','ちゃん':'affectionate ending on a name','くん':'ending on a boy’s or junior’s name','たち':'makes a group: “and the others”','いい':'good, fine','ない':'there isn’t, not have; not','また':'again; also','だから':'so, that’s why','そして':'and then, and','それで':'and so, because of that; and then?','じゃあ':'well then','うん':'yeah','はい':'yes; here you are','いいえ':'no','あまり':'with a negative: not very; otherwise: too much, the rest','あんまり':'with a negative: not very; otherwise: too much','たぶん':'probably','やっぱり':'after all, as expected','ちゃんと':'properly','おいしい':'delicious, tasty','すごい':'amazing, terrific; terrible (extreme)','ひどい':'terrible, cruel','これ':'this','それ':'that','あれ':'that (over there); huh?','この':'this','その':'that','あの':'that (over there); um','ここ':'here','そこ':'there','あそこ':'over there','なぜ':'why','どうして':'why; how','とか':'and so on'};
const FIX={'一人':['ひとり','one person; alone, by oneself'],'二人':['ふたり','two people'],'何':['なに','what'],'今日':['きょう','today'],'明日':['あした','tomorrow'],'私':['わたし','I, me']};
const brief=e=>{const q=e.l.split('\t');return{k:e.k.split(',')[0],r:e.r.split(',')[0],m:q[3].split(' | ').slice(0,2).join('; ')}};
/* one entry: {w,r,m}. several that fit: {many}. too many to be useful, or none: null */
function look(dict,form,read,pos,joined){
  if(PLAIN[form]&&!joined)return pos==='連体詞'&&form==='ある'?{w:form,r:'',m:['a certain, some']}:{w:form,r:'',m:[PLAIN[form]]};
  if(FIX[form])return{w:form,r:FIX[form][0],m:[FIX[form][1]]};
  const kana=!HAN.test(form);
  if(kana&&form.length<2)return null;
  let L=dict.get(form);const turned=!L;if(!L)L=dict.get(hira(form));if(!L)return null;
  const c=CLASS[pos],r=hira(read);
  const fit=L.filter(e=>!c||e.f.includes(c)||e.f.includes('e')||c==='n'&&/[od]/.test(e.f)||c==='d'&&/[ne]/.test(e.f)||c==='o'&&/[dn]/.test(e.f));
  if(!fit.length)return joined?null:null;
  const score=e=>{
    let s=0;const R=e.r.split(',').map(hira);
    if(c&&e.f.includes(c))s+=6;
    if(e.f.includes('C'))s+=3;
    if(kana)s+=!e.k?3:e.f.includes('U')?3:0;
    else{if(e.k.split(',')[0]===form)s+=1;if(r){let n=0;for(const x of R){let i=0;while(i<x.length&&i<r.length&&x[i]===r[i])i++;n=Math.max(n,i/Math.max(1,Math.min(x.length,r.length)))}s+=n*(joined?1:5)}}
    if(R[0]===hira(form))s+=3;
    return s;
  };
  const S=fit.map(e=>[score(e),e]).sort((a,b)=>b[0]-a[0]),best=S[0][1];
  /* rivals: anything as ordinary as the best match */
  const com=best.f.includes('C'),riv=S.map(x=>x[1]).filter(e=>e===best||(e.f.includes('C')||!com||kana&&!best.f.includes('U'))&&(!c||!best.f.includes(c)||e.f.includes(c)));
  const uniq=[];for(const e of riv){const b=brief(e);if(!uniq.some(x=>x.k===b.k&&x.r===b.r&&x.m===b.m))uniq.push(b)}
  if(uniq.length>1)return uniq.length>6?null:{many:uniq};
  const p=best.l.split('\t');
  let rd=p[1].split(',');if(r&&!joined)rd.sort((a,b)=>(hira(b)===r||r.startsWith(hira(b).slice(0,-1)))-(hira(a)===r||r.startsWith(hira(a).slice(0,-1))));
  if(form.startsWith('日本'))rd=p[1].split(',');
  return{k:best.k,rr:best.r,w:turned?rd[0]:form,r:rd[0]===form||turned?'':rd[0],m:p[3].split(' | ')};
}

/* ---- grammar ---- */
/* set phrases, longest first. Each must start and end where the splitter puts a boundary */
const PHRASE=[
 [/^かもしれ(ない|ません|なかった|ませんでした)/,'might, maybe. The speaker isn’t sure'],
 [/^かも$/,'might, maybe (short for かもしれない)'],
 [/^(じゃ|では)(ありませんでした|なかったです|なかった)/,'was not'],
 [/^(じゃ|では)(ありません|ないです|ない)(?!か(?!ら))/,'is not'],
 [/^(じゃ|では)(ありませんか|ないですか|ないか)/,'isn’t it? Also used to suggest or point something out'],
 [/^じゃん/,'isn’t it! Casual, for pointing out something obvious'],
 [/^ことが(できます|できる|できない|できません|できました|できた|できなかった)/,'can, to be able to do the verb before it'],
 [/^ことが(あります|ある|ありますか)/,'after a past verb: have done it before. After a present verb: it sometimes happens'],
 [/^ことが(ない|ありません)/,'after a past verb: have never done it'],
 [/^ことに(しました|した|します|する|しよう)/,'decide to do the verb before it'],
 [/^ことに(なりました|なった|なります|なる)/,'it has been decided, or it turns out that'],
 [/^(よう|様)に(なりました|なりたい|なった|なります|なる|なって)/,'come to do or be able to do something; a gradual change'],
 [/^(よう|様)に(して|します|する|した|しました)/,'make sure to, try to do something regularly'],
 [/^(よう|様)に/,'like, as; or “so that” when it follows a verb'],
 [/^(よう|様)な/,'like, the kind of … that'],
 [/^みたいに/,'like, in the way of (casual)'],[/^みたいな/,'like, the kind of (casual)'],[/^みたい/,'looks like, seems (casual)'],
 [/^(ため|為)に/,'in order to; or “because of”, “for the sake of”'],
 [/^について/,'about, concerning'],[/^に(つき|ついての)/,'about, concerning'],
 [/^に(よって|より)/,'by, depending on, by means of'],[/^によると/,'according to'],
 [/^に(とって|とっての)/,'for, from the point of view of'],[/^に(対して|たいして)/,'toward, in contrast to'],
 [/^として/,'as, in the role of'],[/^とは/,'marks something being defined or stressed: “as for what’s called …”'],
 [/^という(のは)?/,'called, named; or links a statement to the noun it describes'],[/^っていう/,'called, that says (casual という)'],[/^(うち|内)に/,'while (it lasts); after ない: before it happens','v'],[/^(とき|時)(に|は)?/,'when','v'],[/^(ところ|所)(です|だ|だった|でした)/,'just about to, in the middle of, or have just done, depending on the verb form','v'],[/^(まま)(で)?/,'leaving things as they are','v'],[/^(わけ|訳)(ではない|じゃない|ではありません|じゃありません)/,'it doesn’t mean that …','v'],[/^(もの|もん)(です|だった|だ)(?!か)/,'after a past verb: used to do it. After a dictionary-form verb: that’s how things should be','v'],[/^(わけ|訳)(がない|はない|ない)/,'there’s no way that …','v'],[/^(しか)(ない|ありません)/,'there’s no choice but to','v'],
 [/^って(?=.)/,'casual quote or topic marker: “… that”, “as for …”'],
 [/^と(思っています|思っていました|思っている|思っていた|思ってる|思いました|思います|思った|思って|思う|おもう)/,'I think that …. と marks the thought'],
 [/^(はず|筈)(です|だ|だった|でした)/,'should be, is expected to be'],
 [/^つもり(です|だ|だった|でした)?/,'intend to, plan to'],
 [/^(んです|のです|んだ|のだ|なんです|なんだ)(けど|が|よ|ね|か)?/,'adds explanation or emphasis: “the thing is …”. In a question, it asks for an explanation'],
 [/^(でしょう|だろう)(か|ね)?/,'probably; or “right?” when asking for agreement'],
 [/^(ください|下さい)/,'please. After a て form: please do it. After を: please give me'],
 [/^(ばかり|ばっかり)/,'only, nothing but. After a past verb: have just done it'],
 [/^(だけで(は)?なく)/,'not only … but also'],[/^(よりも|より)/,'than, rather than (in comparisons)'],
 [/^(までに)/,'by a certain time (a deadline)'],[/^(ほう|方)が/,'marks the side being preferred or compared: “… is more”. After a past verb: had better'],
 [/^(の)(に)(?![はも])/,'even though, despite. Can also mean “for the purpose of” after a dictionary-form verb'],
 [/^ので/,'because, so (soft or polite reason)'],[/^んで/,'because, so (casual ので)'],
 [/^(には)/,'に with は: sets the time, place or person as the topic or a contrast'],
 [/^(では)/,'で with は: “in” or “at”, set as the topic. At the start of a sentence: well then'],
 [/^(でも)/,'even, or something; at the start of a sentence: but'],
 [/^(にも)/,'に with も: also to, also in, even to'],[/^(への)/,'to, toward, describing the next noun'],[/^(からの|までの|との|での)/,'links the phrase before it to the next noun'],
 [/^(かな|かなあ|かなぁ)/,'I wonder'],[/^(よね)/,'right? Checks something you believe the listener agrees with'],
];
const PARTICLE={
 'は':'marks the topic: “as for …”. Said as わ','が':'marks the subject, or what is liked, wanted, understood or possible. After a full statement: but','を':'marks the thing the verb acts on, or the place moved through or left. Said as お',
 'に':'to, at, in or on: marks a destination, a point in time, where something exists, or who receives it. With a passive verb: by. After some words: makes them describe the verb, like “-ly”','で':'at, in, by, with or because of: marks where an action happens, the means, or the cause','へ':'toward, to. Said as え',
 'と':'and, with; or marks what is said, thought or called. After a verb: if, whenever','も':'also, too; or “even”. After a question word with a negative: nobody, nothing','の':'links two nouns: “of” or possession. After a verb: turns it into a noun',
 'から':'from; after a full statement: because','まで':'until, as far as','より':'than','や':'and, among other things (a partial list)','か':'makes a question; between nouns: or; after a question word: some-, as in “someone”',
 'ね':'right? Seeks agreement or softens','よ':'adds emphasis: “I’m telling you”','な':'after a な-adjective, joins it to the noun it describes. At the end of a sentence: casual emphasis, or “don’t” after a dictionary-form verb','なあ':'expresses feeling or longing','ぞ':'strong, rough emphasis','ぜ':'casual, rough emphasis','わ':'soft emphasis at the end of a sentence','さ':'casual filler or emphasis',
 'だけ':'only, just','しか':'nothing but, only. Always used with a negative','など':'and so on, such as','なんて':'things like, or surprise and dismissal: “of all things”','くらい':'about, approximately; to the extent that','ぐらい':'about, approximately; to the extent that','ほど':'to the extent that; with a negative: not as … as','こそ':'stresses the word before it: “this is the very one”','さえ':'even','とか':'things like, for example (casual list)',
 'けど':'but, although','けれど':'but, although','けれども':'but, although','し':'and what’s more: lists reasons or facts','ので':'because, so','のに':'even though','って':'casual quote or topic marker','ば':'if','て':'joins actions: “and then”, or leads into the next word','ても':'even if','たり':'doing things like …, among other things','ながら':'while doing','ん':'short for の; adds explanation','かい':'casual question','っけ':'trying to remember: “was it …?”','ずつ':'each, at a time','ばかり':'only, nothing but','のみ':'only (formal)','つつ':'while, although (formal)',
};
/* pieces that attach to a verb or adjective, by dictionary form */
const END={
 'ます':'polite','たい':'want to','たがる':'(someone else) wants to','らしい':'apparently, it seems','ない':'negative','ぬ':'negative (formal or old)','べし':'should',
 'れる':'passive: “is done”. Can also be polite','られる':'passive “is done”, or “can do”','せる':'make or let someone do it','させる':'make or let someone do it',
 'すぎる':'too much','過ぎる':'too much','始める':'start doing','はじめる':'start doing','続ける':'keep doing','つづける':'keep doing','終わる':'finish doing','出す':'suddenly start doing','やすい':'easy to','易い':'easy to','にくい':'hard to','難い':'hard to','づらい':'hard to',
 'てる':'ongoing action or state (short for ている)','でる':'ongoing action or state (short for でいる)','ちゃう':'do completely, or by accident with regret (short for てしまう)','じゃう':'do completely, or by accident with regret (short for でしまう)','とく':'do in advance (short for ておく)','どく':'do in advance (short for でおく)','なさる':'polite request or respect: “do”','がる':'show signs of feeling',
};
const AFTERTE={
 'いる':'ongoing action, or a state that continues','おる':'ongoing action or state (humble)','ある':'has been done and left that way','しまう':'do completely, or by accident with regret','みる':'try doing and see','おく':'do in advance, or leave as is','くれる':'someone does it for me','くださる':'someone kindly does it for me (polite)','もらう':'have someone do it for you','いただく':'have someone do it for you (polite)','あげる':'do it for someone','やる':'do it for someone (casual)','いく':'go and do, or keep on from now','行く':'go and do, or keep on from now','くる':'has gradually come to; or go and come back','来る':'come to, or go and come back','ほしい':'want someone to do it','欲しい':'want someone to do it','ちょうだい':'please do it (casual)','ごらん':'try it',
};
const MUST=/^(なければ|なくては|なくちゃ|なきゃ|ねば)(なりませんでした|ならなかった|いけませんでした|いけなかった|なりません|ならない|いけません|いけない|だめ|ダメ|ならぬ)?/;

function explain(tokens,dict){
  const out=[],T=tokens.map(t=>({...t,s:t.surface_form,b:t.basic_form==='*'?t.surface_form:t.basic_form,p:t.pos,d:t.pos_detail_1,f:t.conjugated_form||'',y:t.conjugated_type||''}));
  let N=0;
  for(let i=0;i<T.length-1;i++)if(/^[ァ-ヶー]+$/.test(T[i].s)&&/^[ァ-ヶー]+$/.test(T[i+1].s)&&!(dict.get(T[i].b)||[]).some(x=>x.f.includes('C'))){
    const s=T[i].s+T[i+1].s;T.splice(i,2,{...T[i],s,b:s,reading:s,p:'名詞',d:dict.get(s)?'一般':'固有名詞'});i--;
  }
  N=T.length;
  const rest=i=>T.slice(i).map(t=>t.s).join('');
  /* how many tokens make exactly this many characters, or 0 if it cuts one in half */
  const span=(i,len)=>{let n=0,j=i;while(j<N&&n<len)n+=T[j++].s.length;return n===len?j-i:0};
  const phrase=i=>{const r=rest(i);let best=null;const pv=i&&/^(動詞|形容詞|助動詞)$/.test(T[i-1].p)||i&&T[i-1].p==='助詞'&&T[i-1].s==='の'&&false;for(const[re,t,v]of PHRASE){if(v&&!pv)continue;const m=re.exec(r);if(m&&m[0]){const n=span(i,m[0].length);if(n&&(!best||m[0].length>best.s.length))best={n,s:m[0],t}}}return best};

  /* endings after a verb or adjective, from token j. Returns the next token and the list of pieces */
  function endings(j,g){
    for(;j<N;){
      const t=T[j],r=rest(j),prev=T[j-1];let m,n;
      const put=(k,s,x)=>{g.push([s,x]);j+=k};
      if((m=MUST.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],/た$/.test(m[0])?'had to':'must, have to. Literally “if not, it won’t do”');continue}
      if((m=/^(なくても|なくたって)(いいです|いい|良い|大丈夫)/.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],'don’t have to');continue}
      if((m=/^(ては|では|ちゃ|じゃ)(いけません|いけない|だめ|ダメ|ならない|なりません)/.exec(r))&&(n=span(j,m[0].length))&&t.p==='助詞'){put(n,m[0],'must not');continue}
      if((m=/^(ても|でも)(いいですか|いいです|いい|良い|かまいません|かまわない)/.exec(r))&&(n=span(j,m[0].length))&&t.p==='助詞'){put(n,m[0],'it’s okay to, may');continue}
      if((m=/^(てください|でください|て下さい|で下さい)/.exec(r))&&(n=span(j,m[0].length))&&t.p==='助詞'){put(n,m[0],'please do');continue}
      if((m=/^(ませんでした)/.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],'polite, negative, past: “did not”');continue}
      if((m=/^(ません)/.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],'polite, negative: “do not”');continue}
      if((m=/^(ましょう)/.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],'polite: “let’s”, “shall we”');continue}
      if((m=/^(ました)/.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],'polite, past');continue}
      if((m=/^(なかった)/.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],'negative, past: “did not”, “was not”');continue}
      if((m=/^ないで(ください|下さい)/.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],'please don’t');continue}
      if(t.p==='助詞'&&(m=/^(て|で)(ないです|なかった|ない|ません)/.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],'isn’t doing, or hasn’t done (short for ていない)');continue}
      if((m=/^(なくて|ないで|ずに)/.exec(r))&&(n=span(j,m[0].length))){put(n,m[0],m[0]==='なくて'?'not doing, and so':'without doing');continue}
      if((m=/^(ても|でも)/.exec(r))&&t.p==='助詞'&&t.d==='接続助詞'&&(n=span(j,2))){put(n,m[0],'even if, even though');continue}
      if(t.p==='助動詞'){
        if(t.b==='た'||t.y==='特殊・タ'){if(t.s==='たら'||t.s==='だら')put(1,t.s,'if, when (once that has happened)');else put(1,t.s,'past, or a completed action');continue}
        if(t.s==='う'||t.s==='よう'){put(1,t.s,'let’s, or “I’ll …”');continue}
        if(t.b==='です'){if(t.s==='でし'&&T[j+1]&&T[j+1].s==='た')put(2,'でした','polite, past');else if(t.s==='でしょ')break;else put(1,t.s,'makes it polite');continue}
        if(t.b==='だ')break;
        if(END[t.b]){put(1,t.s,END[t.b]);continue}
        break;
      }
      if(t.p==='動詞'&&(t.d==='接尾'||t.d==='非自立')){
        const te=prev&&/^(て|で)$/.test(prev.s)&&prev.p==='助詞';
        if(te&&AFTERTE[t.b]){const l=g.pop();put(1,(l?l[0]:'')+t.s,AFTERTE[t.b]);continue}
        if(END[t.b]){put(1,t.s,END[t.b]);continue}
        break;
      }
      if(t.p==='動詞'&&prev&&/^(て|で)$/.test(prev.s)&&prev.p==='助詞'&&/^(くれる|くださる|もらう|いただく|あげる|しまう|おく|みる)$/.test(t.b)&&t.d!=='自立'){const l=g.pop();put(1,(l?l[0]:'')+t.s,AFTERTE[t.b]);continue}
      if(t.p==='形容詞'&&(t.d==='非自立'||t.d==='接尾')){
        if(prev&&/^(て|で)$/.test(prev.s)&&AFTERTE[t.b]){const l=g.pop();put(1,(l?l[0]:'')+t.s,AFTERTE[t.b]);continue}
        if(END[t.b]){put(1,t.s,END[t.b]);continue}
        break;
      }
      if(t.p==='名詞'&&t.s==='そう'&&t.d==='接尾'){put(1,'そう','looks like it will, or looks …');continue}
      if(t.p==='助詞'&&t.d==='接続助詞'&&/^(て|で|ば|ながら|つつ|ちゃ|じゃ)$/.test(t.s)){put(1,t.s,/^(て|で)$/.test(t.s)?'joins to what follows: “and”, “and then”, or how it’s done':/^(ちゃ|じゃ)$/.test(t.s)?'if you do (short for ては)':PARTICLE[t.s]);continue}
      if(t.p==='助詞'&&(t.s==='たり'||t.s==='だり')){put(1,t.s,PARTICLE['たり']);continue}
      break;
    }
    return j;
  }
    const COUNT={'まい':'flat, thin things','枚':'flat, thin things','本':'long, thin things','ほん':'long, thin things','匹':'small animals','ひき':'small animals','頭':'large animals','冊':'books','台':'machines and vehicles','個':'small things','こ':'small things','杯':'cups and bowls','はい':'cups and bowls','人':'people','回':'times (how often)','階':'floors','歳':'years of age','才':'years of age','円':'yen','時':'o’clock','分':'minutes','着':'clothes','軒':'houses and shops','足':'pairs of shoes'};
  const FORM={'命令ｉ':'command form: “do it!”','命令ｅ':'command form: “do it!”','命令ｒｏ':'command form: “do it!”','命令ｙｏ':'command form: “do it!”','仮定形':'“if” form'};

  /* set phrases from the dictionary that run across particles, such as 気に入る */
  const idiom=[];
  for(let i=0;i<N;i++){
    if(!/^(名詞|動詞|形容詞|副詞|連体詞|接頭詞)$/.test(T[i].p))continue;
    for(let k=Math.min(7,N-i);k>1;k--){
      const mid=T.slice(i,i+k),L=mid[k-1];
      if(mid.some(x=>x.p==='記号'||x.p==='助動詞')||!mid.some(x=>x.p==='助詞')||L.p==='助詞'&&!/^(も|に|と)$/.test(L.s))continue;
      const f=mid.slice(0,-1).map(x=>x.s).join('')+(L.p==='動詞'||L.p==='形容詞'?L.b:L.s);
      if(!HAN.test(f)&&f.length<5)continue;
      const c=dict.get(f);if(!c||c.length!==1)continue;
      const b=brief(c[0]);idiom.push({a:i,z:i+k,w:f,m:b.m});i+=k-1;break;
    }
  }
    for(let i=0;i<N;){
    const t=T[i];
    if(t.p==='記号'||/^[\s\p{P}\p{S}]+$/u.test(t.s)){out.push({s:t.s});i++;continue}
    /* a set phrase, unless it is really the end of a verb */
    const ph=(t.p==='助詞'||t.p==='助動詞'||t.p==='接続詞'||t.d==='非自立'||/^(つもり|はず|ため|じゃん|ください|下さい|かも|ん|なん|わけ|もの|もん)$/.test(t.s))?phrase(i):null;
    if(ph&&!(ph.n===1&&t.p==='接続詞')){out.push({s:ph.s,g:[[ph.s,ph.t]]});i+=ph.n;continue}
    if(t.p==='助詞'){
      const x=PARTICLE[t.s];let e=x;
      if(t.s==='な'&&t.d==='終助詞')e=i&&T[i-1].p==='動詞'&&T[i-1].f==='基本形'?'“don’t”, or a feeling shared aloud':'a feeling or wish shared aloud';
      if(t.s==='の'&&t.d==='終助詞')e='softens a question or explanation at the end of a sentence';
      if(t.s==='が'&&t.d==='接続助詞')e='but, or a soft lead-in to what follows';
      if(t.s==='に'&&i&&T[i-1].p==='動詞'&&/^(連用形|連用)/.test(T[i-1].f)&&T[i+1]&&/^(行|来|き|く|い|出)/.test(T[i+1].s))e='in order to: go or come to do the verb before it';
      if(t.s==='と'&&t.d==='接続助詞')e='if, whenever: what follows always happens';
      if(t.s==='から'&&t.d==='接続助詞')e='because, so';
      out.push(e?{s:t.s,g:[[t.s,e]]}:{s:t.s,g:[[t.s,'particle']]});i++;continue;
    }
    if(t.p==='助動詞'){
      const g=[];let j=i;
      if(t.s==='な'){out.push({s:'な',g:[['な',T[i+1]&&/^(の|ん)/.test(T[i+1].s)?'form of だ (is) used before の':'joins a な-adjective to the noun it describes']]});i++;continue}
      if(/^でした/.test(rest(i))&&span(i,3)){g.push(['でした','was, were (polite)']);j=i+span(i,3)}
      else if(/^だった/.test(rest(i))&&span(i,3)){g.push(['だった','was, were']);j=i+span(i,3)}
      else if(t.b==='です'){g.push([t.s,'is, are (polite)']);j=i+1}
      else if(t.b==='だ'){g.push([t.s,t.s==='で'?'is …, and':t.s==='なら'?'if it’s …, as for …':'is, are (plain)']);j=i+1}
      else{g.push([t.s,END[t.b]||'ending']);j=i+1}
      out.push({s:T.slice(i,j).map(x=>x.s).join(''),g});i=j;continue;
    }
    if(t.p==='名詞'&&t.s==='そう'&&(t.d==='特殊'||t.d==='接尾')){out.push({s:'そう',g:[['そう',t.d==='特殊'?'I hear that, they say':'looks, seems']]});i++;continue}
    if(t.s==='の'&&t.p==='名詞'){out.push({s:'の',g:[['の','turns what comes before it into a noun: “-ing”, or “the one that …”']]});i++;continue}
    /* a word: first try the longest run of tokens the dictionary knows */
    let n=1,e=null;
    for(let k=Math.min(5,N-i);k>1&&!e;k--){
      const L=T[i+k-1],mid=T.slice(i,i+k);
      if(L.p==='動詞'&&L.d==='接尾')continue;
      if(mid.some((x,q)=>q&&q<k-1&&x.p==='助詞'&&/^[をがにはで]$/.test(x.s))&&true)continue;
      if(/^(そう|まま|さん|ちゃん|くん|様|たち)$/.test(L.s)||t.d==='数'&&COUNT[L.s]&&t.s+L.s!=='一人'&&t.s+L.s!=='二人'&&!HAN.test(L.s))continue;
      if(mid.some(x=>x.p==='記号')||L.p==='助動詞'||L.p==='助詞'&&!/^[にとも]$/.test(L.s))continue;
      const head=mid.slice(0,-1).map(x=>x.s).join(''),form=head+(L.p==='動詞'||L.p==='形容詞'?L.b:L.s),sur=head+L.s;
      if(!HAN.test(form)&&form.length<4)continue;
      const c=dict.get(form);if(!c)continue;
      if(mid.some((x,q)=>q<k-1&&x.p==='助詞'))continue;
      if(L.p==='助詞'&&!c.some(x=>x.f.includes('C')&&/d|o/.test(x.f)))continue;
      e=look(dict,form,mid.map(x=>x.reading||'').join(''),L.p==='動詞'?'動詞':L.p==='形容詞'?'形容詞':'',true);n=k;
    }
    if(!e&&i&&COUNT[t.s]&&T[i-1].d==='数'){out.push({s:t.s,g:[[t.s,'counter for '+COUNT[t.s]]]});i++;continue}
    if(!e)e=look(dict,t.b,t.reading,t.p)||look(dict,t.s,t.reading,t.p);
    const last=T[i+n-1],g=[];let j=i+n;
    if(last.p==='動詞'||last.p==='形容詞'){
      if(FORM[last.f]&&!(last.f==='仮定形'&&T[j]&&T[j].s==='ば'))g.push([last.s,FORM[last.f]]);
      if(last.p==='形容詞'&&/連用テ接続/.test(last.f)&&!(T[j]&&/^(ない|なかっ|なく|て)/.test(T[j].s)))g.push([last.s,'く form: “-ly”, or joins to the next word']);
      j=endings(j,g);
    }else if(last.p==='名詞'&&T[j]&&T[j].p==='動詞'&&T[j].b==='する'&&(last.d==='サ変接続'||/^[ァ-ヶー]+$/.test(last.s))&&e){
      g.push([T[j].s,'する turns the noun into a verb: “do …”']);j=endings(j+1,g);
    }
    const s=T.slice(i,j).map(x=>x.s).join('');
    if(!e&&!g.length&&t.d==='数')out.push({s,g:[[s,'number']]});
    else if(!e&&t.d==='固有名詞')out.push({s,g:[[s,'probably a name']]});
    else out.push({s,...(e?e.many?e:{e}:{}),...(g.length?{g}:{})});
    i=j;
  }
  let n=0;
  for(const o of out){
    let z=n,l=0;while(z<N&&l<o.s.length)l+=T[z++].s.length;
    const d=idiom.find(d=>n<d.z&&z>d.a);if(d&&!(n<=d.a&&z>=d.z&&o.e&&o.e.w===d.w))o.d=[d.w,d.m];
    n=z;
  }
  return out;
}
root.EmbersLex={index,explain};
})(typeof module==='undefined'?self:module.exports);

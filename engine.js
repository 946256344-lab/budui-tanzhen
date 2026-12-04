'use strict';
const $=s=>document.getElementById(s),params=new URLSearchParams(location.search);
const SAVE_KEY='not-right-detective:v1';
let memory={};
const storage={getItem(k){try{return localStorage.getItem(k)??memory[k]??null;}catch{return memory[k]??null;}},setItem(k,v){memory[k]=String(v);try{localStorage.setItem(k,String(v));}catch{}},removeItem(k){delete memory[k];try{localStorage.removeItem(k);}catch{}}};
window.storage=storage;
function readSave(){try{const x=JSON.parse(storage.getItem(SAVE_KEY));return x?.version===1?x:null;}catch{return null;}}
let data=window.GAME_DATA,flowName=params.get('flow')||data.defaultFlow,save=readSave();
let index=0,cursor=null,levelState=null,screen='title',transitioning=false;
window.debugAuto=(location.hash.match(/auto=([^&]+)/)||[])[1]||null;
function resetProgress(){storage.removeItem(SAVE_KEY);for(const k of Object.keys(data.levels)){storage.removeItem('tutorial:'+k);storage.removeItem('sweep:'+k);}save=null;index=0;cursor=null;levelState=null;}
if(params.get('reset')==='1')resetProgress();
function persist(){save={version:1,flow:flowName,index,cursor,levelState,debugFlow:flowName==='debug'?data.flows.debug:undefined,updated:Date.now()};storage.setItem(SAVE_KEY,JSON.stringify(save));}
window.saveLevel=(s,source)=>{if(screen==='level'&&source===window.levelFrame?.contentWindow){levelState=s;$('home').disabled=!!s.tutorialStep;persist();}};
function flow(){return data.flows[flowName]||data.flows.test;}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function button(text,fn,cls='primary'){const b=el('button',cls,text);b.onclick=e=>{e.stopPropagation();fn(e);};return b;}
// A touch that removes an iframe can synthesize a click in the new parent view.
document.addEventListener('click',e=>{if(e.isTrusted&&e.detail>0&&Date.now()<(window.frameTouchUntil||0)){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')window.frameTouchUntil=0;},true);
function message(text){$('notice').textContent=text;$('notice').classList.add('visible');clearTimeout(message.timer);message.timer=setTimeout(()=>$('notice').classList.remove('visible'),1800);}
function baseScreen(type){screen='transition';window.levelFrame=null;$('content').replaceChildren();screen=type;$('app').dataset.screen=type;$('content').className=type;$('home').hidden=type==='title';$('home').disabled=false;}
function title(){
 baseScreen('title');$('app').style.setProperty('--scene',`url("${data.titleBackground||'v0eea951ec0ec/img/title_bg.webp'}")`);
 const group=el('div','title-inner');group.append(el('div','eyebrow','一间屋子，一句说辞，三个破绽'),el('h1','','不对劲\n侦探'),el('p','subtitle','日子的痕迹，不会说谎。'));
 group.append(button('开始',()=>startFresh()),button('继续',()=>continueGame(),'secondary'));
 group.lastChild.disabled=!readSave();group.append(button('从头开始',()=>{resetProgress();startFresh();},'small'));
 group.append(el('p','build-note','试玩版 · 开场与第 1–2 关'));$('content').append(group);
}
function startFresh(){index=0;cursor=null;levelState=null;persist();renderFlow();}
function continueGame(){const s=readSave();if(!s)return;flowName=s.flow;if(s.debugFlow)data.flows.debug=s.debugFlow;index=s.index;cursor=s.cursor;levelState=s.levelState;renderFlow();}
function nextFlow(){if(transitioning)return;transitioning=true;index++;cursor=null;levelState=null;persist();renderFlow();setTimeout(()=>transitioning=false,250);}
window.nextFlow=nextFlow;
window.replayLevel=()=>{levelState=null;cursor=null;renderFlow();};
function mountLevel(step){
 const cfg=data.levels[step.id];if(!cfg){baseScreen('missing');const box=el('div','dialog-box');box.append(el('h2','','关卡剧本待接入'),el('p','',`${step.id} 尚未提供。当前交付为引擎与 L5 测试数据。`),button('体验 L5 测试流程',()=>{flowName='test';startFresh();}));$('content').append(box);return;}
 baseScreen('level');window.tutorialEnabled=step.tutorial!==false;window.resumeLevel=levelState;
 const frame=el('iframe');frame.title=cfg.title;window.levelFrame=frame;
 // srcdoc inherits the containing page origin; file:// does not fetch JSON.
 frame.srcdoc=window.LEVEL_VIEW.replace('__LEVEL__',JSON.stringify(cfg).replace(/</g,'\\u003c'));
 $('content').append(frame);
}
function renderFlow(){const step=flow()[index];if(!step){index=flow().length-1;return renderFlow();}if(step.type==='level')mountLevel(step);else renderStory(step);}
function renderStory(step){
 const s=data.story[step.id];if(!s){message('未找到剧情：'+step.id);title();return;}
 baseScreen(step.type);const root=$('content');root.setAttribute('aria-label',s.title||step.type);
 if(step.type==='comic'){
  cursor=cursor||{panel:0,bubbles:0};const panels=s.panels,panel=panels[cursor.panel];
  const image=el('img','comic-image');image.src=panel.image;image.alt=`${s.title} 第 ${cursor.panel+1} 格`;const canvas=el('div','comic-canvas');canvas.append(image);root.append(canvas);
  const bubbles=el('div','bubbles');for(const b of panel.bubbles.slice(0,cursor.bubbles)){
   const bubble=el('div','bubble '+(b.style||'dialogue'));bubble.append(el('b','',b.speaker),el('span','',b.text));
   const pos=b.position||'bottom-left';if(typeof pos==='object'){bubble.style.left=(pos.x??5)+'%';bubble.style.top=(pos.y??5)+'%';bubble.style.maxWidth=(pos.width??76)+'%';}else bubble.classList.add(pos);bubbles.append(bubble);
  }canvas.append(bubbles);root.append(el('div','chapter',`${s.title}　${cursor.panel+1} / ${panels.length}`),el('div','tap-cue','轻点显示对白 · 再点翻页'));
  root.onclick=()=>{if(transitioning)return;if(cursor.bubbles<panel.bubbles.length)cursor.bubbles++;else if(cursor.panel<panels.length-1){cursor.panel++;cursor.bubbles=0;}else return nextFlow();persist();renderStory(step);};
  const skip=button('跳过',e=>{e.stopPropagation();nextFlow();},'skip');root.append(skip);
  requestAnimationFrame(()=>{let bottom=0;for(const b of bubbles.children){const wanted=parseFloat(b.style.top||'0')/100*canvas.clientHeight;const top=Math.max(wanted,bottom+8);b.style.top=top+'px';bottom=top+b.offsetHeight;}});
 }else{
  root.style.backgroundImage=`linear-gradient(#17120dd9,#17120dbd),url("${s.background}")`;
  cursor=cursor||{line:0};if(cursor.line<s.lines.length){const line=s.lines[cursor.line],box=el('div','dialog-box');
  if(step.type==='ending'&&line.image){
   root.classList.add('illustrated-ending');root.style.backgroundImage='none';
   const canvas=el('div','comic-canvas'),im=el('img','comic-image');im.src=line.image;im.alt='结尾 第 '+line.panel+' 格';
   const bubble=el('div','bubble ending-bubble');bubble.append(el('b','',line.speaker),el('span','',line.text));
   canvas.append(im,bubble);root.append(canvas,button('继续',()=>{cursor.line++;persist();renderStory(step);},'ending-next'),el('div','chapter',`结尾　${cursor.line+1} / ${s.lines.length}`));persist();return;
  }
  const face=el('img','story-portrait');face.src=line.portrait;face.alt=line.speaker;box.append(face,el('div','speaker',line.speaker),el('p','line',line.text),button('继续',()=>{cursor.line++;persist();if(cursor.line===s.lines.length&&step.type==='interlude')nextFlow();else renderStory(step);}));root.append(box);}
  else if(step.type==='ending'){
   root.style.backgroundImage='none';root.style.backgroundColor='#000';const card=el('div','end-card');card.append(el('div','eyebrow','试玩结束 · 新线索已出现'),el('h2','',s.card),button('再玩一次',()=>{resetProgress();startFresh();}),button('分享给朋友',copyLink,'secondary'));root.append(card);
  }else nextFlow();
 }persist();
}
async function copyLink(){
 const url=new URL(location.href);url.hash='';url.searchParams.delete('reset');url.searchParams.delete('level');
 const text=url.href;try{await navigator.clipboard.writeText(text);message('已复制');}catch{
  const input=el('textarea');input.value=text;input.style.position='fixed';input.style.opacity='0';document.body.append(input);input.select();let ok=false;try{ok=document.execCommand('copy');}catch{}input.remove();if(ok)message('已复制');else{const box=el('div','copy-fallback');const field=el('input');field.value=text;field.readOnly=true;box.append(el('p','','长按复制链接'),field,button('关闭',()=>box.remove()));$('content').append(box);field.focus();field.select();}
 }
}
function goHome(){if(screen==='level')window.levelFrame?.contentWindow?.saveState();title();}
$('home').onclick=goHome;
// A single history guard gives Android Back an in-game dismissal path.
history.replaceState({detective:true},'');history.pushState({detective:true},'');
window.addEventListener('popstate',()=>{if(screen==='level'){
 const w=window.levelFrame?.contentWindow;if(w?.levelSnapshot?.().tutorialStep)goHome();else if(w?.levelSnapshot?.().currentCard){w.closeM('look');}else if(w?.levelSnapshot?.().containerStack?.length){w.containerBack();}else goHome();
 }else if(screen!=='title')goHome();history.pushState({detective:true},'');});
window.addEventListener('keydown',e=>{if(e.key==='Escape')goHome();});
async function boot(){
 // HTTP reads editable JSON directly. file:// uses the adjacent JS mirror.
 if(location.protocol!=='file:')try{
  const get=async p=>{const r=await fetch(p,{cache:'no-store'});if(!r.ok)throw Error(p);return r.json();};
  data.flows.main=await get('data/game.json');data.flows.test=await get('data/game_test.json');
  const all=[...data.flows.main,...data.flows.test];for(const st of all){const group=st.type==='level'?'levels':'story';data[group][st.id]=await get(`data/${group}/${st.id}.json`);}
 }catch(e){message('使用本地数据镜像');}
 if(params.get('level')){flowName='debug';data.flows.debug=[{type:'level',id:params.get('level'),tutorial:params.get('tutorial')!=='0'},{type:'ending',id:'demo_end'}];index=0;levelState=null;mountLevel(data.flows.debug[0]);}
 else if(window.debugAuto){const a=window.debugAuto.split(':');if(a[0]==='title')title();else if(a[0]==='comic'){index=flow().findIndex(s=>s.type==='comic'&&s.id===(a[1]||'prologue'));if(index<0)index=0;cursor={panel:Math.max(0,Math.min((Number(a[2])||1)-1,data.story[a[1]||'prologue'].panels.length-1)),bubbles:999};renderStory({type:'comic',id:a[1]||'prologue'});}else if(a[0]==='interlude'||a[0]==='ending'){const id=a[1]||(a[0]==='ending'?'demo_end':'after_L1');index=flow().findIndex(s=>s.id===id);cursor={line:a[0]==='ending'?data.story[id].lines.length:0};renderStory({type:a[0],id});}else{flowName='test';index=1;window.tutorialEnabled=false;mountLevel({type:'level',id:a[0]==='tutorial'?(a[1]||'L5'):'L5',tutorial:false});}}
 else title();window.appReady=true;
}
boot();

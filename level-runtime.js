// Injected into the isolated level frame. Parent owns storage and navigation.
let adDeadline=0,adKind=null,restoring=false,tutorialTimer=null,tutorialFeedback=null,feedbackTimer=null;
const uiTargets={identify:'#accuse',putdown:'#lookB .b2',bags:'#bags',hint:'#hint',scene:'#view',choice:'#lookB',dialogue:'#top'};
// Some touch browsers suppress the compatibility click after rapid drags or
// frame transitions. Activate UI buttons from the complete pointer gesture.
let uiPress=null,uiActivation=null;
document.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch')uiActivation=null;
 const b=e.target.closest('button');if(e.pointerType!=='touch'||!e.isPrimary||!b||b.disabled||b.closest('#view'))return;
 uiPress={id:e.pointerId,b,x:e.clientX,y:e.clientY};
},true);
document.addEventListener('pointerup',e=>{
 const p=uiPress;uiPress=null;if(!p||p.id!==e.pointerId||p.b.disabled||!p.b.contains(e.target)||Math.hypot(e.clientX-p.x,e.clientY-p.y)>10)return;
 e.preventDefault();uiActivation={at:performance.now()};parent.frameTouchUntil=Date.now()+700;p.b.click();
},true);
document.addEventListener('pointercancel',()=>uiPress=null,true);
document.addEventListener('click',e=>{
 if(e.isTrusted&&e.detail>0&&uiActivation&&performance.now()-uiActivation.at<700){e.preventDefault();e.stopImmediatePropagation();}
},true);
function tutorialConfig(){return LEVEL.tutorial?.[tutorialStep-1];}
function tutorialActive(){return tutorialStep>0&&!!tutorialConfig()&&!ended;}
function tutorialSelector(){const target=tutorialConfig()?.target||'';return target.startsWith('item:')?`[data-k="${target.slice(5)}"]`:uiTargets[target.replace('ui:','')]||'#view';}
function tutorialAllowsItem(k){return !tutorialFeedback&&(!tutorialActive()||tutorialConfig().target==='item:'+k);}
function tutorialAllowsUI(k){return !tutorialFeedback&&(!tutorialActive()||tutorialConfig().target==='ui:'+k||(tutorialConfig().target==='ui:choice'&&['identify','putdown'].includes(k)));}
function beginTutorial(force){
 if(!LEVEL.tutorial?.length)return;
 if(!force&&(A||!parent.tutorialEnabled))return;
 const saved=Number(parent.storage.getItem(TUTORIAL_KEY)||0);
 tutorialStep=force||saved+1;if(tutorialStep>LEVEL.tutorial.length){tutorialStep=0;return;}
 showTutorial();
}
function emitTutorial(event){
 if(!tutorialActive()||tutorialConfig().wait!==event)return;
 progress();
 parent.storage.setItem(TUTORIAL_KEY,String(tutorialStep));
 tutorialStep++;if(tutorialStep>LEVEL.tutorial.length)tutorialStep=0;
 showTutorial();saveState();
}
function highlightDescription(){
 if(!currentCard)return;const text=ITEMS[currentCard].d,box=$('lookD');box.textContent='';
 const phrases=tutorialConfig()?.highlightExplanation?[text.slice(text.indexOf('但林晚'))]:tutorialConfig()?.highlights?['17:58 林晚 下班签退（11 楼）','18:20 行政通知：今晚 11 楼消杀断电，全员已清场，锁门至明早。']:[];
 let offset=0;for(const phrase of phrases){if(!phrase)continue;const i=text.indexOf(phrase,offset);if(i<0)continue;box.append(document.createTextNode(text.slice(offset,i)));const mark=document.createElement('mark');mark.textContent=phrase;box.append(mark);offset=i+phrase.length;}box.append(document.createTextNode(text.slice(offset)));
}
function showTutorial(){
 clearTimeout(tutorialTimer);
 if(tutorialActive()&&currentCard&&!tutorialConfig().target.startsWith('ui:')){$('look').classList.remove('on');currentCard=null;}document.querySelectorAll('.coach-shade,.coach-hole,#coachText,#coachSkip,.coach-highlight').forEach(e=>e.remove());
 $('wrap').classList.toggle('coaching-card',tutorialActive()&&!!currentCard);
 $('tutorial').classList.remove('on');if(!tutorialActive())return;
 const step=tutorialConfig(),target=step.target;
 if(target.startsWith('item:'))focusKey(target.slice(5));
 const text=document.createElement('div');text.id='coachText';text.textContent=step.text;
 const skip=document.createElement('button');skip.id='coachSkip';skip.type='button';skip.textContent='跳过教程';skip.onclick=e=>{e.stopPropagation();skipTutorial();};$('wrap').append(skip);
 if(currentCard)$('look').querySelector('.card').prepend(text);else $('wrap').append(text);
 highlightDescription();
 for(let i=0;i<4;i++){const el=document.createElement('div');el.className='coach-shade';el.dataset.part=i;$('wrap').append(el);}
 const hole=document.createElement('div');hole.className='coach-hole';hole.innerHTML='<span aria-hidden="true">☝</span>';$('wrap').append(hole);
 for(const sel of step.highlights||[]){const h=document.createElement('div');h.className='coach-highlight';h.dataset.target=sel;$('wrap').append(h);}
 positionTutorial();if(step.wait==='auto')tutorialTimer=setTimeout(()=>emitTutorial('auto'),step.duration??1200);
 saveState();
}
function positionTutorial(){
 if(!tutorialActive())return;const target=document.querySelector(tutorialSelector()),wr=$('wrap').getBoundingClientRect();if(!target)return;
 const r=target.getBoundingClientRect();let clear=r;
 if(currentCard)clear=$('look').querySelector('.card').getBoundingClientRect();
 if(tutorialConfig().target==='ui:dialogue')clear={left:0,top:0,right:wr.width,bottom:Math.max($('zhouPop').getBoundingClientRect().bottom,$('ayouBubble').getBoundingClientRect().bottom,260)};
 const x=Math.max(0,clear.left-wr.left-4),y=Math.max(0,clear.top-wr.top-4),right=Math.min(wr.width,clear.right-wr.left+4),bottom=Math.min(wr.height,clear.bottom-wr.top+4),w=right-x,h=bottom-y;
 const rects=[[0,0,wr.width,y],[0,bottom,wr.width,wr.height-bottom],[0,y,x,h],[right,y,wr.width-right,h]];
 document.querySelectorAll('.coach-shade').forEach((e,i)=>Object.assign(e.style,{left:rects[i][0]+'px',top:rects[i][1]+'px',width:Math.max(0,rects[i][2])+'px',height:Math.max(0,rects[i][3])+'px'}));
 const hole=document.querySelector('.coach-hole');if(hole)Object.assign(hole.style,{left:Math.max(0,r.left-4)+'px',top:Math.max(0,r.top-4)+'px',width:r.width+8+'px',height:r.height+8+'px'});
 document.querySelectorAll('.coach-highlight').forEach(h=>{const e=document.querySelector(h.dataset.target);if(e){const b=e.getBoundingClientRect();Object.assign(h.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});}});
 const txt=$('coachText');if(txt&&!currentCard){const th=txt.offsetHeight;txt.style.top=(y>th+45?Math.min(y-th-22,wr.height-th-20):Math.min(bottom+30,wr.height-th-85))+'px';}
}
function skipTutorial(){
 if(!tutorialActive())return;clearTimeout(tutorialTimer);tutorialFeedback=null;
 parent.storage.setItem(TUTORIAL_KEY,String(LEVEL.tutorial.length));tutorialStep=0;showTutorial();progress();saveState();
}
function finishTutorialChoice(choice,key){
 const step=tutorialConfig();if(step?.wait!=='choice')return;
 parent.storage.setItem(TUTORIAL_KEY,String(LEVEL.tutorial.length));tutorialStep=0;showTutorial();quiet();progress();
 const message=step.outcomes[choice];
 if(choice==='putdown'){sayAyou(message,'proud');saveState();return;}
 bags--;renderBags();$('bags').classList.remove('shake');void $('bags').offsetWidth;$('bags').classList.add('shake');
 react(WRONG[key]);toast('证物袋 -1',SPEECH_MS);
 tutorialFeedback={message,deadline:Date.now()+SPEECH_MS};scheduleTutorialRefund();saveState();
}
function scheduleTutorialRefund(){
 clearTimeout(feedbackTimer);if(!tutorialFeedback)return;
 feedbackTimer=setTimeout(()=>{if(!tutorialFeedback)return;const q=tutorialFeedback;tutorialFeedback=null;bags++;renderBags();sayAyou(q.message,'frown');toast('练习补回 +1 袋',1800);progress();saveState();},Math.max(0,tutorialFeedback.deadline-Date.now()));
}
document.addEventListener('click',e=>{
 if(e.target.closest&&e.target.closest('#coachSkip'))return;
 if(tutorialFeedback){e.preventDefault();e.stopImmediatePropagation();return;}
 if(!tutorialActive())return;const target=document.querySelector(tutorialSelector());
 if(tutorialConfig().wait==='auto'||!target?.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();return;}
 if(tutorialConfig().wait==='any_tap'){e.preventDefault();e.stopImmediatePropagation();emitTutorial('any_tap');}
},true);
window.addEventListener('resize',()=>{cancelGesture();requestAnimationFrame(positionTutorial);});
const coachStyle=document.createElement('style');coachStyle.textContent=`
.coach-highlight{position:absolute;z-index:101;border:2px solid #ffd362;border-radius:6px;pointer-events:none}.coach-shade{position:absolute;background:#100b08b8;z-index:100;touch-action:none}
.coach-hole{position:absolute;border:3px solid #ffd362;border-radius:12px;z-index:101;pointer-events:none;box-shadow:0 0 22px #f2c14e88}
.coach-hole span{position:absolute;right:0;bottom:-32px;font-size:38px;filter:drop-shadow(0 2px 3px #000);animation:coachFinger 1s infinite}
#coachSkip{position:absolute;z-index:104;left:50%;transform:translateX(-50%);bottom:18px;background:#000a;color:#fff;border:1px solid #fff8;border-radius:16px;padding:6px 12px;font-size:12px;pointer-events:auto}
#coachText{position:absolute;z-index:102;left:16px;right:16px;background:#fff5df;color:#493328;border:2px solid #f2c14e;padding:12px;border-radius:12px;pointer-events:none;font-size:14px;line-height:1.5}
@keyframes coachFinger{50%{transform:translateY(-8px)}}
#coachText{font-size:13px;padding:9px 12px}
#look .card #coachText{position:relative;left:auto;right:auto;top:auto!important;margin:8px;flex:none}
#look .card .tx{overflow:auto;min-height:55px;flex:1}#look .card .bt{flex:none}
.coaching-card #lookImageFrame{height:27vh;max-height:27vh}.coaching-card #zoomDetail{display:none}
#lookD mark{background:#ffe7a0;color:#493328;border-bottom:2px solid #bc8122}
#bags.shake{animation:shake .6s ease-out}
#wrap{width:100%;max-width:none;height:100vh;height:100dvh}#look .card{max-height:94%;width:90%}
#end{top:150px;bottom:72px}#end .card{max-height:100%}#lookImageFrame{height:43vh;max-height:43vh}
#look .tx{padding:9px 12px;font-size:13px}#look .bt{padding-bottom:10px}
@media(orientation:landscape){#ayouFrame{width:40px;height:40px}#claim{margin-top:3px}#top{padding-top:5px}#end{top:75px;bottom:55px}#bottom{padding:8px}#lookImageFrame{height:34vh}#look .tx{font-size:12px}#look .card{width:85%}#ayouBubble{top:85px}#zhouPop{top:132px}}
`;document.head.append(coachStyle);
function saveState(){
 if(restoring||!window.levelInitialized)return;
 parent.saveLevel({bags,found:[...found],revealed:[...revealed],opened:[...opened],ended,finishing,finishedSeconds,wrongCount,elapsed:elapsedSeconds(),lastIdle:performance.now()-lastProgress,stuckStage,reviveUsed,hintTarget,hintStage,currentCard,tutorialStep,ox,entered:entranceDone,intro:$('intro').classList.contains('on'),adKind:adBusy?adKind:null,adDeadline:adBusy?adDeadline:0,tutorialFeedback,result:$('end').classList.contains('on')},window);
}
function restoreState(){
 window.levelInitialized=true;const s=parent.resumeLevel;
 if(!s||A){saveState();return;}restoring=true;
 bags=s.bags;found=new Set(s.found);revealed=new Set(s.revealed);opened=new Set(s.opened);wrongCount=s.wrongCount;reviveUsed=s.reviveUsed;hintTarget=s.hintTarget;hintStage=s.hintStage;finishedSeconds=s.finishedSeconds;
 startedAt=s.entered?performance.now()-s.elapsed*1000:null;lastProgress=performance.now()-(s.lastIdle||0);stuckStage=s.stuckStage||0;entranceDone=s.entered;ox=s.ox;
 if(s.entered)$('intro').classList.remove('on');renderBags();renderSlots();updatePortrait();layout();
 if(s.ended||s.finishing){ended=false;finishing=false;if(found.size===evidenceKeys.length)win();else{ended=false;finishFailure();}}
 else if(s.adKind==='refill'){
  // An interrupted test ad resumes its remaining wait; never grants twice.
  adBusy=true;adKind='refill';adDeadline=s.adDeadline;fail();$('endT').textContent='测试广告播放中…';$('endB').replaceChildren();$('end').classList.add('on');
  setTimeout(()=>{if(!adBusy)return;bags+=LEVEL.settings.refill;adBusy=false;adKind=null;adDeadline=0;renderBags();closeM('end');saveState();},Math.max(0,s.adDeadline-Date.now()));
 }else if(s.adKind==='hint'){
  // Resume the same hint after the outstanding duration, without a second ad.
  adBusy=true;adKind='hint';adDeadline=s.adDeadline;$('hint').disabled=true;
  setTimeout(()=>{adBusy=false;adKind=null;adDeadline=0;applyResumedHint();saveState();},Math.max(0,s.adDeadline-Date.now()));
 }else if(!bags)fail();else if(s.currentCard)look(s.currentCard);
 tutorialFeedback=s.tutorialFeedback||null;if(tutorialFeedback)scheduleTutorialRefund();tutorialStep=s.tutorialStep||0;if(tutorialActive())showTutorial();restoring=false;saveState();
}
function applyResumedHint(){
 if(!hintTarget||found.has(hintTarget)){hintTarget=evidenceKeys.find(k=>!found.has(k));hintStage=0;}
 if(!hintTarget)return;const r=Object.keys(REVEALS).find(k=>REVEALS[k].evidence===hintTarget);
 if(!hintStage){hintStage=1;layout();focusKey(!r||revealed.has(r)?hintTarget:r);}else{hintStage=2;if(r)reveal(r);focusKey(hintTarget);}$('hint').disabled=false;
}
function prepareTutorial(n){
 $('intro').classList.remove('on');sweeping=false;entranceDone=true;startGame();quiet();
 if(n===3||n===5){look('painting');}if(n>=7){reveal('boxes');}if(n===8){look('height_marks');}if(n>=9){currentCard=null;$('look').classList.remove('on');found.add('height_marks');renderSlots();}
 beginTutorial(n);
}
bg.src=LEVEL.background;setAyou('normal');updatePortrait();
$('claim').textContent=LEVEL.claim.raw||`${LEVEL.claim.speaker}：「${LEVEL.claim.text}」`;
bg.alt=LEVEL.title;
$('introText').style.whiteSpace='pre-line';$('introText').textContent=LEVEL.title+'\n\n'+LEVEL.intro;
$('slots').replaceChildren(...evidenceKeys.map(()=>{const el=document.createElement('div');el.className='slot';return el;}));renderSlots();
// Hide scene speech while reading a card and persist elapsed time before leaving.
window.addEventListener('pagehide',saveState);document.addEventListener('visibilitychange',()=>{cancelGesture();saveState();});
setInterval(()=>{saveState();positionTutorial();},1000);
window.levelSnapshot=()=>({bags,found:[...found],revealed:[...revealed],wrongCount,currentCard,ended,adBusy,tutorialStep,tutorialFeedback,finishing,hintStage,hintTarget});

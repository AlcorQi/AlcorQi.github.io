import {profileKey,loadProfile,applyTalents,record,unlocked,medals,available} from './profile.js'
import {tabs,tabName,journal} from './journal.js'
import {regions,difficulties,terrain} from './maps.js'
import {foes,bosses,bossAt,reactions} from "./bestiary.js"
import {practice,Run,types,pads,waveSize,kindAt,branches,perks,tiers} from './engine.js'
import {slot,snapshot,restore} from './save.js'
import {renderer,icon,portrait,preview} from './art.js'
import {jukebox} from './music.js'
const $=id=>document.getElementById(id)
const draw=renderer($('map')),modal=$('modal')
let game=new Run(),selected=2,pick=0,speed=1,best=0,clock=0,last=performance.now()

let elapsedSave=0,previousSave=null
let profile=loadProfile(),priorProfile=null,notices=[]
try{priorProfile=localStorage.getItem(profileKey);profile=loadProfile(priorProfile)}catch{}
function commit(){
 try{
  if(localStorage.getItem(profileKey)!==priorProfile){
   const latest=localStorage.getItem(profileKey)
   if(latest!==JSON.stringify(profile))throw Error()
   priorProfile=latest
  }
  if(!priorProfile&&!profile.stars&&!profile.built&&!profile.kills&&!profile.seen&&!profile.records.length)return
  const data=JSON.stringify(profile)
  if(data!==priorProfile)localStorage.setItem(profileKey,data)
  priorProfile=data
 }catch{
  $('save-state').textContent='手册未保存，请检查本机存储或刷新窗口'
  if(modal.open&&!modal.querySelector('[role=alert]'))modal.insertAdjacentHTML('afterbegin','<p role="alert">手册未保存，请检查本机存储或刷新窗口</p>')
 }
}
function track(retired=false){
 if(game.training)return
 const before=unlocked(profile)
 record(profile,game,retired)
 unlocked(profile).forEach((yes,i)=>{if(yes&&!before[i])notices.push(medals[i][0])})
 commit()
}
function announce(){
 if(notices.length)modal.querySelector('p')?.insertAdjacentHTML('afterend','<p class="gold">✦ 新成就　'+notices.join(' · ')+'</p>')
}
// Effects and preferences stay outside the run snapshot.
let sound=true,tunes=true,music=null,previewed=0,low=matchMedia('(prefers-reduced-motion: reduce)').matches,audio,lastShot=-1
try{
 sound=localStorage.getItem('pine-sound')!=='off'
 tunes=localStorage.getItem('pine-music')!=='off'
 low=JSON.parse(localStorage.getItem('pine-low'))??low
}catch{}
function unlock(){
 if(!sound&&!tunes)return
 try{
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
 }catch{}
}
document.addEventListener('click',unlock,true)
// Follow the chosen map, add drums in battle and tension while a boss is on the field.
function accompany(){
 if(audio?.state!=='running'||!tunes&&!music)return
 try{
  music??=jukebox(audio)
  const choosing=modal.open&&(modal.className==='atlas'||modal.className==='confirm-map')
  const fighting=!choosing&&game.phase==='battle'
  const mood=!fighting?0:game.units.some(u=>u.kind===3)?2:1
  music.update(tunes?choosing?previewed:game.region:null,mood,!modal.open?1:fighting||game.phase==='lost'?.45:.8)
 }catch{music=null}
}
setInterval(accompany,200)
function effect(start,end,duration=.12,shape='sine'){
 if(!sound||audio?.state!=='running')return
 const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain()
 osc.type=shape;osc.frequency.setValueAtTime(start,t)
 osc.frequency.exponentialRampToValueAtTime(end,t+duration)
 gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(.052,t+.006)
 gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
 osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+duration)
}
const heard=new WeakSet()
function shots(){
 if(!sound)return
 for(const f of game.fx){
  if(heard.has(f))continue
  heard.add(f)
  if(clock-lastShot<.085)continue
  lastShot=clock
  if(f.bolt)effect(840,90,.1,'sawtooth')
  else if(f.radius)effect(154,39,.21,'triangle')
  else effect(510,115,.09,'triangle')
 }
}
function preferences(parent){
 const row=document.createElement('div');row.className='prefs';parent.append(row)
 const volume=button(row,'',()=>{
  sound=!sound
  try{localStorage.setItem('pine-sound',sound?'on':'off')}catch{}
  unlock();effect(360,640);labels()
 })
 const band=button(row,'',()=>{
  tunes=!tunes
  try{localStorage.setItem('pine-music',tunes?'on':'off')}catch{}
  unlock();labels()
 })
 const detail=button(row,'',()=>{
  low=!low
  try{localStorage.setItem('pine-low',String(low))}catch{}
  labels()
 })
 function labels(){
  volume.textContent=sound?'音效 · 开':'音效 · 关'
  band.textContent=tunes?'音乐 · 开':'音乐 · 关'
  detail.textContent=low?'特效 · 精简':'特效 · 完整'
 }
 labels()
}
function bestKey(){
 return game.difficulty===1?'pine-defense-v1':'pine-defense-best-'+game.difficulty
}
function readBest(){
 try{best=Number(localStorage.getItem(bestKey()))||0}catch{best=0}
}
function ongoing(){
 return game.phase!=='lost'&&(game.started||game.phase==='battle'||game.wave>1||game.towers.some(Boolean)||game.gold!==175||game.region!==0||game.difficulty!==1)
}
function home(){
 const live=ongoing()
 show('','')
 modal.className='home'
 modal.innerHTML='<div class="hero"><strong>五境远征</strong><h2>无限塔防</h2><small>v0.7</small></div><section><p>'+(live?game.map.name+' · '+difficulties[game.difficulty].name+' · 第 '+game.wave+' 波　♥ '+game.hp:'五张地图　·　三档难度　·　无尽防守')+'</p></section>'
 const body=modal.querySelector('section')
 button(body,live?'继续游戏':'选择地图',live?close:atlas).id='resume'
 const row=document.createElement('div');row.className='prefs';body.append(row)
 if(live)button(row,'选择地图',atlas)
 button(row,'首领练习',()=>drills(true))
 const books=document.createElement('div')
 books.className='books';body.append(books)
 tabs.forEach((_,i)=>button(books,tabName(i)+(i===0&&available(profile)?' · '+available(profile):''),()=>{
  journal(modal,profile,i,home,commit,button)
 }))
 preferences(body)
 body.insertAdjacentHTML('beforeend','<a href="../../index.html#games">‹ 返回作品集</a>')
}
function atlas(){
 let id=game.region,level=game.difficulty,seed=id===4?game.seed:Math.floor(Math.random()*1000000)
 show('','')
 modal.className='atlas'
 modal.innerHTML=`
 <div class="row"><h2>选择地图</h2><button id="back">返回主菜单</button></div>
 <div class="charts"><div id="regions"></div><div>
 <canvas id="vista" width="840" height="520"></canvas>
 <div class="row"><strong id="place"></strong><button id="roll">↻ 重新生成</button></div>
 <p id="rule"></p></div></div>
 <div class="prefs" id="levels"></div><p id="detail"></p>
 <button id="resume">开始防守</button>`
 $('back').onclick=()=>game.phase==='lost'?finish():home()
 const cards=regions.map(([name],i)=>button($('regions'),'<span>0'+(i+1)+'</span>'+name,()=>{id=i;paint()}))
 const modes=difficulties.map(({name},i)=>button($('levels'),name,()=>{level=i;describe()}))
 function describe(){
  modes.forEach((b,i)=>b.setAttribute('aria-pressed',i===level))
  const d=difficulties[level]
  $('detail').textContent='敌人生命 '+Math.round(d.hp*100)+'%　·　移速 '+Math.round(d.speed*100)+'%'
 }
 function paint(){
  const map=terrain(id,seed)
  previewed=id
  cards.forEach((b,i)=>b.setAttribute('aria-pressed',i===id))
  $('place').textContent=map.name+(id===4?' #'+seed:'')
  $('rule').textContent=map.tip
  $('roll').hidden=id!==4
  $('vista').setAttribute('aria-label',map.name+'路线与塔位预览')
  preview($('vista'),map)
 }
 $('roll').onclick=()=>{seed=(seed+1+Math.floor(Math.random()*999999))%1000000;paint()}
 $('resume').onclick=()=>{
  const start=()=>reset(new Run(id,level,id===4?seed:1))
  if(!ongoing()){start();return}
  const check=document.createElement('div')
  check.innerHTML='<p>开始「'+regions[id][0]+'」将替换当前第 '+game.wave+' 波存档，最高纪录保留。</p>'
  const content=[...modal.children]
  modal.replaceChildren(check);modal.className='confirm-map'
  button(check,'确认新开局',start)
  button(check,'返回选图',()=>{modal.replaceChildren(...content);modal.className='atlas'}).id='cancel-map'
 }
 paint();describe()
}
function save(retired=false){
 if(game.training)return
 elapsedSave=0
 try{
  if(localStorage.getItem(slot)!==previousSave){
   $('save-state').textContent='其他窗口已更新存档，刷新后可继续'
   return
  }
  track(retired===true)
  if(!ongoing()){
   localStorage.removeItem(slot)
   previousSave=null
   $('save-state').textContent='本机自动存档'
  }else{
   const data=snapshot(game)
   if(previousSave!==data)localStorage.setItem(slot,data)
   previousSave=data
   $('save-state').textContent='进度已保存在本机'
  }
 }catch{$('save-state').textContent='存储不可用'}
}
window.addEventListener('pagehide',save)
let original=null
function lineup(){
 return game.training?[0,1,2,0,3]:Array.from({length:waveSize(game.wave)},(_,i)=>kindAt(game.wave,i))
}
function forecast(){
 const kinds=lineup()
 game.airRoute=kinds.includes(7)
 const counts=foes.map((_,i)=>kinds.filter(k=>k===i).length)
 const boss=bosses[bossAt(game.wave)]
 $('forecast').innerHTML=counts.map((n,k)=>n?'<span><i style="background:'+foes[k].color+'"></i>'+(k===3?boss.name:foes[k].name+' × '+n)+'</span>':'').join('')+'<span class="hint">情报 ›</span>'
 $('drill').textContent=game.training?'退出练习':'首领练习'
 $('save-state').textContent=game.training?'练习不计入纪录':'本机自动存档'
}
function report(){
 const body=[...new Set(lineup())].sort((a,b)=>(b===3?20:b)-(a===3?20:a))
 show('第 '+game.wave+' 波 · 敌情','出场阵容与应对建议。增援不计入开场预告。')
 for(const k of body){
  const f=k===3?bosses[bossAt(game.wave)]:foes[k]
  modal.insertAdjacentHTML('beforeend','<p><b style="color:'+f.color+'">'+f.name+'</b>　'+f.tip+'</p>')
 }
 modal.insertAdjacentHTML('beforeend','<h3>元素反应 · 本局触发次数</h3>')
 reactions.forEach(([label,color,tip],i)=>{
  modal.insertAdjacentHTML('beforeend','<p><b style="color:'+color+'">'+label+' × '+game.combos[i]+'</b>　'+tip+'</p>')
 })
 resume('返回战场')
}
function startPractice(i){
 if(!original){
  save()
  original={game,selected,pick,speed}
 }
 game=practice(i);selected=2;pick=0;speed=1;$('speed').textContent='1×'
 close();panel()
}
function leavePractice(){
 if(!original)return
 ;({game,selected,pick,speed}=original)
 original=null
 $('speed').textContent=speed+'×'
 close();panel();draw(game,selected,clock,low)
 if(game.phase==='battle')pause()
}
function drills(fromHome=false){
 show('首领练习','松林哨站 · 标准难度 · 单波挑战 · 4 名先遣兵后首领登场。预置 3 座塔，另有 420 金。伤害按波次调整，基地仅有 5 点生命。练习不影响正式进度。')
 bosses.forEach((boss,i)=>{
  const card=button(modal,'<canvas aria-hidden="true" width="120" height="120"></canvas><b style="color:'+boss.color+'">'+boss.name+'</b>　<em>第 '+((i+1)*5)+' 波</em><small>'+boss.tip+'</small>',()=>startPractice(i),'practice')
  portrait(card.querySelector('canvas'),i)
 })
 if(fromHome)button(modal,'返回主菜单',home).id='resume'
 else if(game.active())resume('取消')
 else button(modal,'返回正式对局',leavePractice).id='resume'
}
$('forecast').onclick=report
$('drill').onclick=()=>game.training?leavePractice():drills()
function skill(){
 const g=game
 const btn=$('frost')
 btn.disabled=g.phase!=='battle'||!!g.cooldown||!g.units.length
 const label=g.freeze>0?'❄ 冻结 '+g.freeze.toFixed(1)+'s':g.cooldown>0?'❄ 冷却 '+Math.ceil(g.cooldown)+'s':'❄ 寒潮 · '+(2.5+g.winter).toFixed(1)+'s'
 if(btn.textContent!==label)btn.textContent=label
 const boss=g.units.find(u=>u.kind===3)
 $('boss').hidden=!boss
 if(boss){
  const pct=Math.ceil(100*boss.hp/boss.max)
  const idBoss=boss.boss??0
  const unit=bosses[idBoss]
  const state=boss.shield?'举盾 · 减伤 65%':idBoss===0?'破绽 · 集火':
   idBoss===4?(boss.rewound?'已回溯':'回溯待命'):idBoss===3?'阵亡分裂':
   idBoss===5?'阶段 '+boss.phase:unit.skill+' '+Math.ceil(boss.skillIn)+'s'
  const id=unit.name+pct+state
  if($('boss').dataset.state!==id){
   $('boss').dataset.state=id
   $('boss').innerHTML=unit.name+' <meter min="0" max="100" value="'+pct+'"></meter>'+pct+'% · '+state
  }
 }
}
$('frost').onclick=()=>{if(game.cast()){effect(1300,165,.5);skill();save()}}
function button(parent,text,action,style=''){
 const b=document.createElement('button')
 b.innerHTML=text;b.className=style;b.onclick=action;parent.append(b);return b
}
const sites=pads.map(([x,y],i)=>{
 const b=button($('field'),'',()=>{selected=i;panel()},'site')
 b.style.left=x/840*100+'%';b.style.top=y/520*100+'%'
 return b
})
let previousHud=''
function hud(){
 const g=game
 $('frost').title='全场冻结 '+(2.5+g.winter).toFixed(1)+' 秒，冷却 18 秒'
 skill()
 const blocked=g.sealed(selected)
 const signature=[blocked,g.phase,g.hp,g.gold,g.wave,g.kills,g.left,g.units.length,selected,pick].join('/')
 if(previousHud===signature)return
 previousHud=signature
 $('money').textContent='● '+g.gold+' 金'
 $('health').textContent='♥ '+g.hp+(g.training?'/5':'/12')
 $('best').textContent=g.training?'不计纪录':'最佳 '+best+' 波'
 $('wave').textContent=(g.training?'练习 ':'第 ')+g.wave+' 波'
 $('kills').textContent='击败 '+g.kills
 const remaining=g.left+g.units.length+g.reinforcements.length
 $('status').textContent=g.phase==='battle'?'剩余 '+remaining+' / '+g.total+' 名敌人':g.phase==='ready'?'准备中 · '+(g.wave%5===0?bosses[bossAt(g.wave)].name+'来袭':g.wave>=4?foes[kindAt(g.wave,2)].name+'出没':g.wave>=3?'重甲混编':g.wave===2?'快跑怪出没':'普通怪'):'战斗结束'
 $('fill').style.width=(g.phase==='ready'?0:100*(1-remaining/g.total))+'%'
 const t=g.towers[selected]
 $('buy').disabled=blocked||!g.active()||(t?t.level>=5||g.gold<g.stats(t).price:g.gold<types[pick].cost)
 const cost=t?g.stats(t).price:types[pick].cost
 const action=t?'升级至 Lv.'+(t.level+1):'建造'+types[pick].name
 $('buy').textContent=blocked?'暂时封锁 · 请选择其他塔位':t?.level>=5?'已满级':action+' · '+(g.gold<cost?'还差 '+(cost-g.gold):cost)+' 金'
 $('next').disabled=g.phase!=='ready'
 $('next').textContent=g.phase==='battle'?'防守中…':'▶  开始第 '+g.wave+' 波'
}
function panel(){
 previousHud=''
 const g=game,t=g.towers[selected],opts=$('options')
 $('region').textContent=g.map.name+' · '+(g.training?'首领练习':difficulties[g.difficulty].name)
 document.title='无限塔防 · '+g.map.name
 sites.forEach((b,i)=>{
  const [x,y]=g.map.pads[i]
  b.style.left=x/840*100+'%';b.style.top=y/520*100+'%'
 })
 $('evolve').hidden=!t||t.level<3||t.branch!=null
 opts.replaceChildren()
 $('slot').textContent='塔位 '+(selected+1)+' / '+pads.length
 sites.forEach((b,i)=>{b.setAttribute('aria-label','塔位 '+(i+1)+' '+(g.towers[i]?g.stats(g.towers[i]).name:'空地'));b.setAttribute('aria-pressed',i===selected)})
 if(!t){
  $('title').textContent='选择防御塔'
  types.forEach((type,k)=>{
   const b=button(opts,'<canvas width="108" height="108"></canvas><span>'+type.name+'<small>'+type.desc+'</small></span><strong>'+type.cost+' 金</strong>',()=>{pick=k;panel()},'option'+(pick===k?' selected':''))
   b.setAttribute('aria-pressed',pick===k)
   icon(b.querySelector('canvas'),k)
  })
  g.preview=pick
  const s=g.stats({k:pick,level:1,spent:0})
  $('info').textContent=s.desc+' · 伤害 '+s.power+' · 射程 '+s.range
  const [one,two]=branches[pick]
  $('paths').textContent='三级进化  '+one[0]+' / '+two[0]
 }else{
  const s=g.stats(t)
  $('title').textContent=s.name+' · Lv.'+t.level
  $('paths').textContent=t.branch!=null?'已进化 · '+types[t.k].name+' → '+s.name:'三级进化  '+branches[t.k].map(p=>p[0]).join(' / ')
  button(opts,'换个塔位',()=>{const i=g.towers.indexOf(null);if(i!==-1){selected=i;panel()}},'option manage').disabled=g.towers.every(Boolean)
  button(opts,'出售 +'+s.sell+' 金',()=>{
   show('出售'+s.name+'？','收回 '+s.sell+' 金币。')
   button(modal,'确认出售',()=>{g.sell(selected);close();panel()})
   resume('取消')
  },'option manage')
  $('info').textContent=s.desc+' · 伤害 '+s.power+' · 射程 '+s.range+' · 每 '+s.delay.toFixed(2)+' 秒攻击一次'
  if(t.level<5){
   const next=g.stats({...t,level:t.level+1})
   $('info').textContent+='。升级后伤害 '+next.power+'，射程 '+next.range+'。'
  }
 }
 $('history').textContent=g.history.length?'本局强化':'点 ＋ 选位，建塔后开战。战斗中可用寒潮冻结全场。'
 for(const name of new Set(g.history)){
  const badge=document.createElement('span')
  const perk=perks.find(p=>p[0]===name)
  badge.className='tier'+perk[4]
  badge.title=perk[1]
  badge.textContent=name+' × '+g.history.filter(p=>p===name).length
  $('history').append(badge)
 }
 forecast()
 save()
 hud()
}
function show(title,desc){
 modal.className=''
 modal.innerHTML='<h2>'+title+'</h2><p>'+desc+'</p>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function close(){modal.close();modal.className='';last=performance.now()}
function resume(text){button(modal,text,close).id='resume'}
function evolution(){
 const tower=game.towers[selected]
 if(!tower||tower.level<3||tower.branch!=null)return
 show('选择进化方向','塔位 '+(selected+1)+' · '+types[tower.k].name+' Lv.'+tower.level+'。免费进化一次，选定后不可更换。')
 branches[tower.k].forEach(([title,desc],i)=>{
  const s=game.stats({...tower,branch:i})
  const b=button(modal,'<canvas width="108" height="108"></canvas><span><em>'+title+'</em><small>'+desc+'</small><small>伤害 '+s.power+' · 射程 '+s.range+' · '+s.delay.toFixed(2)+' 秒</small></span>',()=>{
   game.evolve(selected,i);close();panel()
  },'branch')
  icon(b.querySelector('canvas'),tower.k,i)
 })
 resume('稍后决定')
}
$('evolve').onclick=evolution
function reset(run){
 if(ongoing())save(true)
 notices=[]
 close();game=run instanceof Run?run:new Run(game.region,game.difficulty,game.seed)
 applyTalents(game,profile)
 readBest();selected=2;pick=0;speed=1;$('speed').textContent='1×';clock=0;lastShot=-1;panel()
}
function pause(){
 if(modal.open||!game.active())return
 save()
 show('已暂停','第 '+game.wave+' 波 · 已击败 '+game.kills+' 名敌人')
 resume('继续游戏')
 preferences(modal)
 if(game.training){
  button(modal,'重试本关',()=>startPractice(bossAt(game.wave)))
  button(modal,'退出练习',leavePractice)
  return
 }
 button(modal,'返回主菜单',home)
 button(modal,'重新开始',()=>{show('放弃当前进度？','本局将记入战绩，已获得的星辉和成就保留。');button(modal,'确认重开',reset);resume('继续游戏')})
}
modal.oncancel=e=>{e.preventDefault();if(modal.className==='journal')home();else if(modal.className==='confirm-map')$('cancel-map').click();else if(modal.className==='atlas')$('back').click();else if(game.active()&&!modal.className)close()}
$('pause').onclick=pause
$('help').onclick=()=>{
 show('守住'+game.map.name,game.map.tip+' 敌人从左侧进入。点选地图上的 ＋，选塔后确认建造。白圈表示射程，开战后仍能建造、升级和出售。')
 modal.insertAdjacentHTML('beforeend','<p>弓箭塔射速快，火炮塔无视重甲减伤。雷电塔能连续击中三个目标，对冰霜减速或冻结的敌人额外造成 50% 伤害。</p><p>寒潮冻结全场 2.5 秒，冷却 18 秒，每波重置。每 5 波迎战首领，6 位首领每 30 波轮换。点地图下的“情报”查看本波敌人和元素反应。</p><p>毒液塔让敌人持续中毒，召唤塔派卫兵拦截敌人。每座塔达到三级后可免费选择一次进化，出售后需要重新升级。</p><p>普通和疾行怪漏过扣 1 点生命，重甲扣 2 点，首领扣 5 点。守住一波基础奖励 30 金和一项强化，正式对局还会获得星辉。</p><p>战斗时空格暂停，F 释放寒潮。本浏览器自动保存进度。</p>')
 resume('知道了')
}
$('speed').onclick=()=>{speed=speed%3+1;$('speed').textContent=speed+'×'}
$('buy').onclick=()=>{
 const old=game.towers[selected]?.level
 if(old)game.upgrade(selected)
 else game.build(selected,pick)
 panel()
 if(old===2&&game.towers[selected].level===3)evolution()
}
$('next').onclick=()=>{
 if(game.towers.every(t=>!t)){
  show('还没建塔','没有防御塔，敌人会直接进入基地。')
  resume('返回建塔')
  button(modal,'仍然开战',()=>{close();game.start();save();hud()})
 }else{game.start();save();hud()}
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&game.phase==='battle')pause()
 if(!document.hidden)unlock()
})
document.addEventListener('keydown',e=>{
 if(e.code==='KeyF'&&!modal.open&&!e.repeat)$('frost').click()
 if(e.code!=='Space'||e.repeat)return
 if(e.target.tagName==='BUTTON'&&(game.phase!=='battle'||modal.open))return
 e.preventDefault();if(!modal.open)pause();else if(game.active()&&!modal.className)close()
})
function rewards(){
 const g=game
 const take=i=>{notices=[];g.choose(i);close();panel()}
 show('第 '+g.wave+' 波守住了！','获得 '+(g.bonus||30)+' 金币 · 现有 '+g.gold+' 金 · 任选一项强化')
 modal.className='victory'
 modal.querySelector('p').insertAdjacentHTML('beforeend','<br>✦ 星辉 +'+(g.wave%5===0?2:1)+' · 可用 '+available(profile))
 announce()
 g.choices.forEach(([title,desc,,,tier],i)=>{
  const row=document.createElement('div')
  row.className='reward-row tier'+tier+(g.locked===i?' locked':'')
  modal.append(row)
  button(row,'<b>'+tiers[tier]+'</b> '+title+'<small>'+desc+'</small>',()=>take(i),'pick')
  if(!g.rerolled){
   const lock=button(row,g.locked===i?'解锁':'锁定',()=>{
    g.locked=g.locked===i?-1:i;save();rewards()
   },'lock')
   lock.setAttribute('aria-label',(g.locked===i?'解锁':'锁定')+title)
   lock.setAttribute('aria-pressed',g.locked===i)
  }
 })
 const tools=document.createElement('div')
 tools.className='row';modal.append(tools)
 button(tools,g.rerolled?'已刷新':'刷新 · 20 金',()=>{
  if(g.reroll()){save();hud();rewards()}
 }).disabled=g.rerolled||g.gold<20
 button(tools,'跳过 +40 金',()=>take(-1))
 if(!g.rerolled)modal.insertAdjacentHTML('beforeend','<small>每波可刷新一次，锁定的选项会保留。</small>')
}
function finish(){
 const g=game
 if(g.training){
  show(g.hp?'挑战成功':'练习失守',bosses[bossAt(g.wave)].name+' · 击败 '+g.kills+' · 元素反应 '+g.combos.reduce((a,b)=>a+b,0)+' 次')
  button(modal,'重试本关',()=>startPractice(bossAt(g.wave)))
  button(modal,'更换首领',()=>drills())
  button(modal,'返回正式对局',leavePractice).id='resume'
  hud()
  return
 }
 save()
 if(g.phase==='reward'){
  best=Math.max(g.wave,best)
  try{localStorage.setItem(bestKey(),best)}catch{}
  rewards()
 }else{
  show('哨站失守','守住 '+(g.wave-1)+' 波 · 击败 '+g.kills+' 名敌人 · 最佳 '+best+' 波')
  announce()
  button(modal,'返回主菜单',()=>{game=new Run();readBest();panel();home()})
  button(modal,'再来一局',reset).id='resume'
  button(modal,'选择地图',atlas)
 }
 hud()
}
function frame(now){
 const elapsed=Math.max(0,Math.min(.1,(now-last)/1000));last=now
 if(!modal.open){
  clock+=elapsed
  if(game.phase==='battle'){
    let dt=elapsed*speed
   while(dt>0&&game.phase==='battle'){
    const slice=Math.min(dt,1/60);game.step(slice);dt-=slice
   }
   shots()
   if(game.phase!=='battle'){
    if(game.hp)effect(350,900,.32)
    else effect(190,38,.54,'triangle')
    finish()
   }
   else{
    elapsedSave+=elapsed
    if(elapsedSave>=2)save()
    hud()
   }
  }
  draw(game,selected,clock,low)
 }
 requestAnimationFrame(frame)
}
let stored
try{previousSave=localStorage.getItem(slot);stored=restore(previousSave)}catch{}
if(stored)game=stored
readBest()
panel()
draw(game,selected,clock,low)
if(game.phase==='reward')finish()
else home()
requestAnimationFrame(frame)

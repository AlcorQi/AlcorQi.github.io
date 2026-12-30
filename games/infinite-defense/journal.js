import {talents,medals,available,spent,train,unlocked} from './profile.js'
import {types,branches} from './engine.js'
import {foes,bosses,reactions} from './bestiary.js'
import {regions,difficulties} from './maps.js'
import {icon,portrait} from './art.js'

const marks=[
 'M7 4l6 1 15 15-6 6L7 11zm10 22 11-11m-3 8 7 7-3 3-7-7',
 'M19 3v6m0 20v6M3 19h6m20 0h6M8 8l5 5m12 12 5 5m0-22-5 5M13 25l-5 5M19 8a11 11 0 1 0 .01 0M19 15a4 4 0 1 0 .01 0',
 'M4 12l15-7 15 7v15l-15 7-15-7zM4 12l15 7 15-7M19 19v15M12 9l15 6v7',
 'M4 29l8-9 6 3 15-17M19 6h14v13M5 34h29',
 'M3 19Q19-3 35 19Q19 41 3 19ZM19 12a7 7 0 1 0 .01 0',
 'M19 2v34M4 10l30 18M4 28l30-18M14 6l5 5 5-5M14 32l5-5 5 5M5 16l7-1-2-7m18 22-2-7 7-1M5 22l7 1-2 7m18-22-2 7 7 1',
 'M19 3l5 10 11 2-8 8 2 11-10-6-10 6 2-11-8-8 11-2Z',
 'M4 10l8 7 7-12 7 12 8-7-4 17H8zM9 32h20',
 'M5 6h11q3 1 3 5 0-4 3-5h11v24H23l-4 3-4-3H5zM19 11v21M9 13h5m10 0h5M9 19h5m10 0h5',
 'M5 31h28M9 25v-7h4v7m4 0V5h4v20m4 0V12h4v13'
]
function glyph(i){
 return '<svg aria-hidden="true" viewBox="0 0 38 38" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="'+marks[i]+'"/></svg>'
}
export const tabs=['天赋','成就','图鉴','战绩']
export function tabName(i){return glyph([6,7,8,9][i])+tabs[i]}
const colors=['#ffc16e','#83efb3','#7adcff','#fa98bd','#cba6ff']
function seal(i){
 return '<i class="seal" style="--gem:'+colors[Math.floor(i/2)%5]+'">'+glyph(i)+'</i>'
}
export function journal(modal,p,tab,back,commit,button){
 modal.className='journal'
 modal.innerHTML='<div class="row"><h2>远征手册</h2><strong class="gold">✦ <span id="balance"></span> 星辉</strong><button id="exitBook">返回主菜单</button></div><div class="books"></div><div id="leaf"></div>'
 const leaf=modal.querySelector('#leaf'),balance=modal.querySelector('#balance')
 modal.querySelector('#exitBook').onclick=back
 const links=tabs.map((_,i)=>button(modal.querySelector('.books'),tabName(i),()=>render(i)))
 function render(i){
  links.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  balance.textContent=available(p)
  leaf.replaceChildren()
  ;[tree,achievements,guide,history][i]()
  modal.scrollTop=0
 }
 function tree(){
  leaf.innerHTML='<p>每守住一波获得 1 星辉，首领波另加 1。天赋从下一局正式防守生效。</p><div class="paths"></div><div class="row"><small>已投入 '+spent(p)+' / '+p.stars+' 星辉</small><button id="refund">免费重置</button></div>'
  const paths=leaf.querySelector('.paths')
  ;['锋刃','商队','秘法'].forEach((name,j)=>{
   const col=document.createElement('section')
   col.innerHTML='<strong>'+name+'</strong>';paths.append(col)
   col.style.setProperty('--gem',colors[j])
   for(const i of [2*j,2*j+1]){
    const [label,stat,n]=talents[i],lv=p.levels[i],lock=i%2&&p.levels[i-1]<2
    const action=lock?talents[i-1][0]+'达到 2 级':lv===3?'已满级':'升级 · '+(lv+1)+' 星辉'
    const b=button(col,seal(i)+'<span>'+label+' <em>'+lv+'/3</em><small>每级'+stat+' +'+n+'</small></span><span class="cost">'+action+'</span>',()=>{
     const top=modal.scrollTop
     if(train(p,i)){commit();render(0);modal.scrollTop=top}
    },'talent')
    b.disabled=!!lock||lv>=3||available(p)<=lv
    b.classList.toggle('sealed',!!lock)
   }
  })
  const refund=leaf.querySelector('#refund')
  refund.disabled=!spent(p)
  refund.onclick=()=>{p.levels.fill(0);commit();render(0)}
 }
 function achievements(){
  leaf.innerHTML='<p>已获得 '+unlocked(p).filter(Boolean).length+' / '+medals.length+' 枚勋章</p><div class="entries">'+medals.map(([name,desc,target,fn],i)=>{
   const n=Math.min(target,fn(p))
   return '<article class="'+(n===target?'won':'pending')+'">'+seal([6,0,7,1,4,2,5,7,3,8,6,5,7,1][i])+'<div><b>'+name+'</b> <em>'+(n===target?'已达成':n+' / '+target)+'</em><small>'+desc+'</small><progress value="'+n+'" max="'+target+'"></progress></div></article>'
  }).join('')+'</div>'
 }
 function guide(){
  leaf.innerHTML='<div class="prefs"></div><div class="entries"></div>'
  const rows=leaf.querySelector('.entries')
  function entry(name,text,status,draw,tint){
   const a=document.createElement('article')
   a.innerHTML=(draw?'<canvas width="120" height="120"></canvas>':seal(5))+'<div><b>'+name+'</b> <em>'+status+'</em><small>'+text+'</small></div>'
   rows.append(a)
   if(draw){const canvas=a.querySelector('canvas');canvas.style.setProperty('--glow',tint);draw(canvas)}
  }
  const choices=['防御塔','敌人','首领','反应'].map((label,i)=>button(leaf.querySelector('.prefs'),label,()=>list(i)))
  function list(i){
   choices.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
   rows.classList.toggle('tower-list',i===0)
   rows.replaceChildren()
   if(i===0)types.forEach((t,k)=>{
    entry(t.name,t.desc+' · '+t.cost+' 金 · 基础伤害 '+t.power+' · 射程 '+t.range,p.built&(1<<k)?'已建造':'基础',c=>icon(c,k),t.color)
    branches[k].forEach(([name,tip],j)=>entry(name,t.name+' · '+tip,p.branches&(1<<(2*k+j))?'已进化':'进化 '+(j+1),c=>icon(c,k,j),t.color))
   })
   if(i===1)foes.forEach((f,k)=>{if(k!==3)entry(f.name,f.tip,p.seen&(1<<k)?'已遭遇':'未遭遇',c=>portrait(c,null,k),f.color)})
   if(i===2)bosses.forEach((b,k)=>entry(b.name,'第 '+(k*5+5)+' 波 · '+b.skill+'。'+b.tip,p.slain&(1<<k)?'已击败':p.bosses&(1<<k)?'已遭遇':'未遭遇',c=>portrait(c,k),b.color))
   if(i===3)reactions.forEach(([name,,text],k)=>entry(name,text,p.elements&(1<<k)?'已触发':'未触发'))
  }
  list(0)
 }
 function history(){
  leaf.innerHTML='<div class="totals">'+[[p.waves,'累计守住'],[p.kills,'累计击败'],[p.best,'最高波数']].map(([n,s])=>'<div><b>'+n+'</b><small>'+s+'</small></div>').join('')+'</div><p>从 v0.7 起统计正式防守，保留最近 20 场结算。练习不计入。</p>'
  if(!p.records.length)leaf.insertAdjacentHTML('beforeend','<div class="empty">'+seal(9)+'<p>还没有结算记录。失守或中途重开后可在这里回顾。</p></div>')
  for(const r of p.records){
   leaf.insertAdjacentHTML('beforeend','<article class="match"><div><b>'+regions[r.region][0]+'</b> · '+difficulties[r.difficulty].name+' <em>'+(r.retired?'中途重开':'失守')+'</em><small>'+new Date(r.date).toLocaleDateString('zh-CN')+' · 击败 '+r.kills+' · 反应 '+r.combos+' · '+Math.floor(r.time/60)+'分'+r.time%60+'秒'+(r.region===4?' · #'+r.seed:'')+'</small></div><b class="gold">'+r.wave+' 波</b></article>')
  }
 }
 render(tab)
}

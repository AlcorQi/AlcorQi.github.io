export const road = [[-26,132],[205,132],[205,328],[408,328],[408,100],[635,100],[635,382],[833,382]]
export const pads = [[110,212],[296,80],[300,227],[130,348],[313,413],[514,175],[528,322],[714,227],[725,457]]
export const difficulties=[
 {name:'休闲',hp:.78,speed:.94},{name:'标准',hp:1,speed:1},{name:'险境',hp:1.28,speed:1.08}
]
export const regions=[
 ['松林哨站','林间溪谷 · 经典路线，弯道适合集中火力。'],
 ['黄沙遗迹','双路汇流 · 敌人交替从南北进入，优先守住交汇处。'],
 ['极寒雪原','光滑冰面 · 蓝色冰道上的地面敌人提速 40%，每波开战前 5 秒冰封一个空位。'],
 ['熔岩峡谷','地火喷发 · 每 8 秒一次，黄圈预警 2 秒，红圈封锁建造 3 秒。已建塔照常攻击。'],
 ['落樱山谷','随机山径 · 重新生成弯道与塔位，开局后地形固定。'],
 ['潮灯群岛','跨海栈桥 · 斜桥连接三座海岛，交叉火力覆盖两侧桥头。']
]
export function randomizer(seed){
 let state=seed>>>0
 return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
}
function route(road){
 const parts=road.slice(1).map(([x,y],i)=>Math.hypot(x-road[i][0],y-road[i][1]))
 const length=parts.reduce((a,b)=>a+b)
 function point(d){
  for(let i=0;i<parts.length;i++){
   if(d<=parts[i]){
    const [x,y]=road[i],[a,b]=road[i+1]
    return [x+(a-x)*d/parts[i],y+(b-y)*d/parts[i]]
   }
   d-=parts[i]
  }
  return road.at(-1)
 }
 return {road,length,point}
}
// Reject obstructed or overlapping placements before a generated trail is playable.
export function playable(map){
 return map.lanes.every(({road,length})=>length===map.length&&road[0][0]===-26&&
  road.at(-1)[0]===833&&road.at(-1)[1]===382&&road.slice(1).every(([a,b],i)=>{
   const [x,y]=road[i],dx=a-x,dy=b-y,len=dx*dx+dy*dy
   return len>0&&map.pads.every(([u,v])=>{
    const t=Math.max(0,Math.min(1,((u-x)*dx+(v-y)*dy)/len))
    return Math.hypot(x+t*dx-u,y+t*dy-v)>=62
   })
  }))&&map.pads.length===9&&map.pads.every(([x,y],i)=>x>=40&&x<=800&&y>=64&&y<=480&&
    map.pads.slice(i+1).every(([u,v])=>Math.hypot(x-u,y-v)>=95))
}
export function terrain(id=0,seed=1){
 let paths=[road],sites=pads,ice=[]
 if(id===1){
  paths=[92,392].map(y=>[[-26,y],[177,y],[177,242],[375,242],[375,95],[604,95],[604,382],[833,382]])
  sites=[[87,172],[87,310],[266,158],[267,332],[480,180],[484,323],[705,173],[685,294],[541,440]]
 }else if(id===2){
  paths=[[[-26,371],[151,371],[151,103],[347,103],[347,410],[539,410],[539,196],[682,196],[682,382],[833,382]]]
  sites=[[67,274],[69,117],[249,191],[250,330],[443,219],[443,330],[611,108],[610,291],[717,457]]
  ice=[[195,423],[700,919],[1185,1340]]
 }else if(id===3){
  paths=[[[-26,172],[120,172],[210,383],[370,383],[465,96],[610,96],[547,286],[710,382],[833,382]]]
  sites=[[87,282],[207,115],[273,286],[318,164],[405,454],[515,164],[485,345],[688,163],[695,269]]
 }else if(id===5){
  paths=[[[-26,295],[135,295],[235,95],[400,95],[300,400],[487,400],[596,100],[759,100],[620,382],[833,382]]]
  sites=[[88,190],[161,388],[279,193],[240,300],[470,159],[434,305],[634,204],[771,236],[562,458]]
 }else if(id===4){
  const rnd=randomizer(seed),between=(a,b)=>Math.floor(a+rnd()*(b-a+1))
  const x=between(156,209),y=between(380,427),z=between(600,643)
  const a=between(104,215),b=between(333,411),d=between(86,172)
  paths=[[[-26,a],[x,a],[x,b],[y,b],[y,d],[z,d],[z,382],[833,382]]]
  const mid=(u,v)=>Math.round((u+v)/2)+between(-6,6)
  sites=[[mid(0,x),a+83],[mid(0,x),a+202],[mid(x,y),b-89],[mid(x,y),b-211],[mid(y,z),d+88],[mid(y,z),d+211],[z+89,between(105,139)],[z+89,between(244,267)],[between(648,710),between(458,469)]]
 }
 const lanes=paths.map(route)
 const map={id,seed,name:regions[id][0],tip:regions[id][1],pads:sites,lanes,ice,...lanes[0]}
 // Only the ground lanes split. Air enemies use a single direct approach.
 map.air=[[-26,id===1?242:map.road[0][1]],map.road.at(-1)]
 map.flight=Math.hypot(859,382-map.air[0][1])
 if(id===4&&!playable(map))throw new Error("随机路线被阻挡")
 return map
}

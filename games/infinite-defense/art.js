import {foes,bosses} from './bestiary.js'
import {road,pads,types,point,length} from './engine.js'
import {randomizer} from './maps.js'
let c
const tau=Math.PI*2
function disk(x,y,r,fill,h=r){
 c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=fill;c.fill()
}
function poly(pts,fill){
 c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=fill;c.fill()
}
function line(pts,color,w){
 c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()
}
function word(x,y,text,col,size){
 c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px system-ui';c.fillStyle=col;c.fillText(text,x,y)
}
function rect(x,y,w,h,color){
 c.fillStyle=color;c.fillRect(x,y,w,h)
}
function tree(x,y,s){
 c.save();c.translate(x,y);c.scale(s,s)
 disk(5,2,30,'#0b392e5e',11)
 rect(-5,-28,11,30,'#533729');rect(-4,-20,4,19,'#b77441')
 for(let i=0;i<4;i++){
  const w=31-i*5,b=-9-i*16
  c.save();c.translate(0,b);c.scale(w/30,1)
  const shape=[[-30,-2],[-17,-15],[-22,-14],[0,-42],[20,-16],[16,-17],[30,-3],[17,-4],[20,1],[5,-1],[0,5],[-16,0],[-14,-4]]
  poly(shape,'#103e39')
  poly(shape.map(([a,b])=>[a*.91,b-5]),['#176053','#19795a','#239460','#49aa5c'][i])
  poly([[-25,-9],[-16,-20],[-18,-19],[0,-47],[-6,-25],[-2,-26],[-11,-13],[-10,-17]],['#31965c','#49ae61','#86c857','#c5e874'][i])
  poly([[0,-39],[18,-20],[12,-21],[24,-9],[9,-13]],'#164d444d')
  c.restore()
 }
 c.restore()
}
function fort(){
 c.save();c.translate(-16,0)
 // Gatehouse and copper roofs
 disk(797,395,62,'#263b3866',16)
 rect(758,322,82,69,'#343448')
 for(let i=0;i<5;i++)rect(763,326+10*i,73,9,i%2?'#c19070':'#ffe3ac')
 disk(799,371,18,'#372535');rect(781,371,36,23,'#372535')
 for(let j=-2;j<=2;j++)rect(798+j*6,358,2,9-Math.abs(j),'#dfad68')
 for(const x of [765,831]){
  rect(x-16,316,32,78,'#3a3442')
  for(let j=0;j<7;j++){
   rect(x-13,322+10*j,26,9,'#e7b981');rect(x-13,322+10*j,9,9,'#fff2c5')
   rect(x+8,322+10*j,5,9,'#926258')
   rect(x-6+j%2*10,322+10*j,1,8,'#a67461')
  }
  rect(x-3,341,6,15,'#363143')
  rect(x-18,385,36,9,'#61404a');rect(x-17,385,34,4,'#ffda98')
  for(let i=0;i<3;i++){
   const w=24-i*6,b=325-13*i
   poly([[x-w,b],[x,b-36],[x+w,b]],'#143247')
   poly([[x-w+3,b-4],[x,b-35],[x+w-5,b-4]],'#227b93')
   poly([[x-w+3,b-4],[x,b-35],[x-4,b-4]],'#6addcf')
   rect(x-w,b-3,w*2,3,'#ffd478')
  }
  rect(x-1,242,3,28,'#453244')
  poly([[x,244],[x-29,240],[x-21,249],[x-34,256],[x,259]],'#bd373b')
  poly([[x,244],[x-28,240],[x-16,250],[x,252]],'#ff8240')
  disk(x,241,4,'#ffdd77')
 }
 c.restore()
}
function meadow(){
 let seed=179
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 rect(0,0,840,520,'#83bc56')
 for(let i=0;i<1500;i++)disk(rnd()*840,rnd()*520,3+rnd()*42,i%2?'#36804321':'#d2ea6b33',3+rnd()*15)
 for(let i=0;i<780;i++){
  const x=rnd()*840,y=rnd()*520
  poly([[x-6,y-4],[x-2,y-2],[x,y-7],[x+2,y-3],[x+6,y-5],[x+3,y],[x-4,y]],i%3?'#367d4366':'#e2f68488')
  if(i%6===0)for(let j=0;j<3;j++)disk(x+rnd()*10,y-rnd()*9,2,i%4?'#fff4b5':'#f9a65d')
 }
 // Creek winds under the southern crossing
 const brook=[[-20,396],[82,430],[209,420],[250,399],[258,305],[293,261],[358,255],[411,259],[479,259],[529,288],[591,264],[645,245],[716,277],[850,209]]
 for(const [w,col] of [[62,'#528445'],[53,'#795535'],[45,'#ac7f46'],[40,'#175765'],[35,'#238b98'],[29,'#3bbbc0'],[18,'#4acbc1']])line(brook,col,w)
 for(let i=1;i<brook.length;i++){
  const [x,y]=brook[i-1],[a,b]=brook[i]
  for(let j=0;j<12;j++){
   const t=rnd(),u=x+(a-x)*t,v=y+(b-y)*t
   disk(u,v+rnd()*28-14,2+rnd()*6,'#d2fff686',1.4)
   if(j%4===0){
    const dy=j%8?23:-23
    disk(u,v+dy,7,'#344e41',5);disk(u-1,v+dy-2,6,'#9aa979',4);disk(u-3,v+dy-4,3,'#ebdb9c',1.6)
   }
  }
 }
 for(const [w,col] of [[79,'#644e36'],[73,'#ba7d45'],[65,'#f4d393'],[52,'#eebd77']])line(road,col,w)
 for(let i=0;i<620;i++){
  const [x,y]=point(rnd()*length),u=x+rnd()*46-23,v=y+rnd()*46-23
  disk(u,v,2+rnd()*6,i%2?'#b9713f54':'#fff4b074',1+rnd()*2)
 }
 for(const [x,y,r] of [[258,328,0],[408,257,1],[635,249,1]]){
  c.save();c.translate(x,y);c.rotate(r*Math.PI/2)
  rect(-42,-39,84,80,'#523438')
  for(let i=-4;i<=4;i++){
   rect(i*9-4,-35,8,70,i%2?'#c07c47':'#e29b57')
   rect(i*9-4,-34,2,69,'#ffd68c')
  }
  for(const side of [-1,1]){
   rect(-44,side*33-4,88,9,'#61362a')
   rect(-44,side*33-5,88,4,'#ffd27a')
   for(const a of [-40,0,40]){
    disk(a,side*33,6,'#462f2b')
    disk(a,side*33-3,5,'#fbc375')
   }
  }
  c.restore()
 }
 const trees=[]
 for(let x=-4;x<875;x+=24){
  trees.push([x,10+rnd()*42,.65+rnd()*.7])
  if(x<670||x>782)trees.push([x,549+rnd()*32,.8+rnd()*.57])
 }
 for(let y=213;y<395;y+=32)trees.push([rnd()*36,y,.7+rnd()*.4])
 for(let y=58;y<220;y+=31)trees.push([787+rnd()*62,y,.8+rnd()*.6])
 trees.push([85,78,.76],[140,77,.86],[310,172,.53],[340,184,.78],[361,197,.5],[484,245,.53],[585,231,.66],[51,378,.77],[72,390,.59],[184,492,.65],[218,480,.87],[249,493,.57],[422,456,.94],[452,466,.72],[564,435,.85],[598,464,.67],[695,147,.97],[734,163,.75],[780,184,.63],[747,534,.52])
 trees.sort((a,b)=>a[1]-b[1]).forEach(p=>tree(...p))
 for(const [x,y] of [[65,298],[342,195],[505,411],[98,72],[592,450],[690,159],[245,479],[778,202],[165,253]]){
  for(let j=0;j<3;j++){
   const a=x+j*10,b=y+rnd()*10
   disk(a,b,7,'#42582e88',3);rect(a-2,b-8,4,8,'#fff8ce')
   disk(a,b-7,7,'#993937',5);disk(a-1,b-9,6,'#fa5838',4);disk(a-3,b-10,2,'#fff')
  }
 }
 fort()
 for(const [x,y,title] of [[43,54,'入口'],[784,429,'基地']]){
  rect(x-35,y-17,70,37,'#462e2a');rect(x-32,y-14,64,29,'#815337');rect(x-32,y-14,64,3,'#dda260')
  word(x,y,title,'#fff7d9',21)
 }
}
// Weapon silhouettes are shared by map, evolution picker and field guide.
function evolvedWeapon(k,b,angle,kick){
 const edge='#27223c',gold='#ffcf6d',ice='#c8ffff'
 function jewel(x,y,s,tint){
  poly([[x,y-s],[x+s*.64,y],[x,y+s],[x-s*.64,y]],edge)
  poly([[x,y-s+3],[x+s*.54,y],[x,y+s-3],[x-s*.54,y]],tint)
  poly([[x,y-s+3],[x,y+3],[x-s*.54,y]],'#ffffffda')
 }
 if(k===0||k===2){
  c.rotate(angle);c.translate(-kick,0)
  disk(0,0,19,edge);disk(0,0,15,b?'#7368a5':'#b75937')
  if(k===0&&b){
   line([[-19,0],[31,0]],edge,13);line([[-18,-2],[32,-2]],'#a7bfea',5)
   rect(27,-8,6,16,gold);rect(-5,-12,18,8,edge);rect(9,-13,5,9,'#62ffff')
   rect(-18,-7,8,15,'#8b4536')
  }else if(k===0){
   for(const i of [-1,1]){
    line([[-7,0],[3,i*11],[-9,i*24]],edge,8)
    line([[-7,0],[3,i*11],[-9,i*24]],gold,4)
   }
   for(const i of [-9,0,9]){
    line([[-16,i],[19,i]],edge,6);line([[-13,i],[22,i]],'#fff9cf',3)
    poly([[30,i],[17,i-5],[17,i+5]],gold)
   }
  }else if(!b){
   for(const i of [-10,10]){
    line([[0,i],[26,i]],edge,17);line([[0,i-2],[26,i-2]],'#899cb2',8)
    rect(18,i-8,6,16,gold);rect(26,i-6,4,12,edge)
   }
  }else{
   line([[-3,0],[22,0]],edge,29);line([[-4,0],[23,0]],'#ac3935',21)
   for(const x of [0,11,21])line([[x-3,-10],[x+2,0],[x-3,10]],'#ff982d',4)
   rect(24,-15,7,30,edge);rect(27,-10,4,20,'#fff26e')
  }
 }else if(k===1&&b){
  for(const a of [-1,1])jewel(a*16,-9,14,'#30b4fd')
  jewel(0,-14,27,'#69eeff')
 }else if(k===1){
  disk(0,-13,23,'#195587')
  for(let j=0;j<6;j++){
   c.save();c.translate(0,-13);c.rotate(j*tau/6)
   line([[0,0],[0,-21]],ice,4);line([[-6,-16],[0,-10],[6,-16]],ice,3)
   c.restore()
  }
  disk(0,-13,6,'#6cefff')
 }else if(k===3){
  if(b){
   line([[-15,-31],[-15,-11],[0,1],[15,-11],[15,-31]],edge,15)
   line([[-15,-31],[-15,-11],[0,1],[15,-11],[15,-31]],'#aa68ec',9)
   for(const i of [-15,15])rect(i-6,-35,12,9,ice)
   line([[-9,-24],[2,-28],[-3,-19],[9,-21]],'#fff392',3)
  }else{
   disk(0,-11,19,edge);disk(0,-11,15,'#7855c6')
   for(let j=0;j<3;j++){
    const a=j*tau/3-Math.PI/2
    disk(Math.cos(a)*21,Math.sin(a)*21-11,7,gold)
   }
   poly([[4,-35],[-14,-8],[-2,-8],[-6,8],[13,-18],[3,-18]],'#fffbc5')
  }
 }else if(k===4){
  if(!b){
   for(const x of [-14,14]){disk(x,-17,10,'#42345d');disk(x,-18,7,'#abdf41')}
   disk(0,-13,16,edge);disk(0,-14,13,'#beff63')
   for(const a of [-5,5])disk(a,-15,4,edge)
   rect(-6,-5,12,7,'#efffa7')
  }else{
   poly([[0,-39],[20,-10],[16,2],[0,10],[-16,2],[-20,-10]],edge)
   disk(0,-7,14,'#94cc24');poly([[0,-33],[12,-13],[-12,-13]],'#b9ef32')
   disk(-5,-12,5,'#f5ffba');disk(8,-3,4,'#347645')
  }
 }else if(k===5){
  if(b){
   poly([[-24,-28],[0,-38],[24,-28],[18,-3],[0,11],[-18,-3]],gold)
   poly([[-18,-25],[0,-32],[18,-25],[14,-5],[0,5],[-14,-5]],'#874476')
   jewel(0,-15,16,'#ff8eac')
  }else{
   for(const [x,y] of [[-15,-21],[15,-21],[0,-7]]){
    disk(x,y,12,edge);disk(x,y,10,'#fff0c9');rect(x-5,y+5,10,7,'#fff0c9')
    for(const a of [-4,4])disk(x+a,y,2.8,edge)
   }
  }
 }
}
function tower(x,y,k,level=1,angle=-1.57,branch,kick=0){
 c.save();c.translate(x,y)
 const color=types[k].color
 if(branch!=null){
  const trim=branch===0?'#ffdd78':'#c2bdff'
  for(const side of [-1,1]){
   poly([[side*16,0],[side*34,-30],[side*29,5]],trim)
   if(branch===1)disk(side*27,-25,6,trim)
  }
  disk(0,4,35,trim,24)
 }
 const rim=level>=4?'#ffcf63':level>=2?'#ffe9b5':'#a5babe'
 const stone=['#ad7247','#5cbbdc','#747f96','#986fc0','#679c54','#b75664','#bf5039','#228897'][k]
 disk(4,10,36,'#18352e66',17)
 disk(0,5,31,'#242639',19);disk(0,1,29,rim,18)
 for(let j=-2;j<=2;j++){
  const h=9-Math.abs(j)*2
  rect(j*10-5,h-26,11,29,'#252639')
  rect(j*10-4,h-25,9,25,stone)
  rect(j*10-4,h-25,3,23,'#ffffff57')
  rect(j*10-4,h-6,9,5,'#432c4c55')
  if(j%2)rect(j*10-1,h-13,4,8,'#1c2940')
 }
 disk(0,-15,30,'#202937',17);disk(0,-19,29,rim,16)
 disk(0,-19,24,'#263448',13)
 for(let j=-2;j<=2;j++){
  const y=-14-Math.abs(j)*3
  rect(j*12-5,y,10,10,'#392d42');rect(j*12-4,y,8,7,rim)
  rect(j*12-4,y,8,2,'#fff3d5')
 }
 if(level>=3)for(const a of [-1,1]){
  rect(a*24-2,-42,4,32,'#654333')
  poly([[a*24,-41],[a*37,-39],[a*33,-34],[a*37,-27],[a*24,-29]],branch===1?'#9374ff':'#f05640')
  disk(a*24,-43,3,'#fff096')
 }
 c.translate(0,-25)
 if(k===1||k===3||k===4){
  const glow=c.createRadialGradient(0,-10,4,0,-10,32)
  glow.addColorStop(0,color);glow.addColorStop(1,color+'00')
  disk(0,-10,32,glow)
 }
 if(k===6){
  if(branch===0){
   for(let i=0;i<8;i++){
    c.save();c.translate(0,-13);c.rotate(i*tau/8)
    poly([[-5,-13],[0,-29],[5,-13]],'#ffbd45');c.restore()
   }
   disk(0,-13,17,'#bc3231');disk(0,-13,13,'#ffe574');disk(-4,-17,5,'#fffde0')
  }else{
   poly([[-20,-8],[-13,-28],[-8,-17],[0,-42],[10,-18],[18,-30],[20,-4],[11,7],[-12,7]],'#922734')
   poly([[-16,-7],[-13,-20],[-7,-14],[0,-34],[9,-11],[15,-19],[16,-4],[7,4],[-9,4]],'#ff752e')
   poly([[-8,-3],[1,-20],[8,-3],[4,4],[-6,4]],'#fff581')
   if(branch===1)for(const a of [-1,1]){disk(a*16,-6,11,'#492641');disk(a*16,-7,7,'#ed4437');disk(a*15,-9,4,'#ffdc67')}
  }
 }else if(k===7){
  disk(0,-12,20,'#173d69');disk(0,-12,16,'#2cb8ce')
  if(branch===1){
   for(const a of [-1,0,1])line([[0,5],[a*13,-9],[a*13,a?-26:-37]],'#ffe48a',5)
  }else{
   poly([[0,-41],[12,-19],[11,-7],[0,2],[-10,-6],[-13,-17]],'#6ef8ee')
   disk(-4,-14,5,'#ebffff')
   if(branch===0)for(const a of [-1,1])line([[a*6,0],[a*23,-8],[a*24,-19],[a*17,-22],[a*15,-17]],'#d2ffff',5)
  }
 }else if(branch!=null){
  evolvedWeapon(k,branch,angle,kick)
 }else if(k===4){
  disk(0,-7,19,'#29452f')
  line([[-7,-14],[-7,-30],[7,-30],[7,-14]],'#d1efce',5)
  disk(0,-6,15,'#a2df35')
  disk(-6,-10,4,'#eaffc1');disk(6,-2,3,'#599838')
  line([[-10,-30],[10,-30]],'#ffde92',6)
  disk(6,-40,4,'#cfff87');disk(-6,-37,2,'#fff')
 }else if(k===5){
  poly([[-21,-27],[0,-35],[21,-27],[17,-3],[0,12],[-17,-3]],'#512b51')
  poly([[-16,-23],[0,-30],[16,-23],[13,-5],[0,6],[-13,-5]],'#d67bae')
  disk(0,-15,11,'#fff4cc')
  for(const side of [-1,1])disk(side*4,-15,3,'#603f57')
  line([[-4,-5],[4,-5]],'#fff4cc',5)
 }else if(k===3){
  disk(0,-9,22,'#512979')
  disk(0,-9,18,'#9458ce')
  poly([[6,-40],[-17,-6],[-2,-6],[-9,13],[16,-16],[2,-16]],'#fff3ab')
 }else if(k===1){
  disk(0,-10,25,'#44ffff44')
  poly([[0,-37],[16,-11],[0,9],[-16,-11]],'#137ab0')
  poly([[0,-37],[0,9],[-16,-11]],'#91faff');poly([[0,-37],[16,-11],[2,-17]],'#fff')
 }else{
  c.rotate(angle);c.translate(-kick,0)
  if(k===0){
   disk(0,0,14,'#502f29');disk(0,0,10,'#c58138')
   line([[-18,0],[13,0]],'#713524',10)
   line([[-10,-23],[11,0],[-10,23]],'#ffc45c',10)
   line([[-9,-21],[9,0],[-9,21]],'#513b2a',7);line([[-9,-21],[-9,21]],'#fff4ce',2)
   line([[-15,0],[20,0]],'#fff9e6',4);poly([[30,0],[16,-7],[16,7]],'#fff')
  }else{
   disk(0,0,20,'#e39345');disk(0,0,17,'#313644');disk(-5,-6,7,'#748597')
   line([[0,0],[23,0]],'#252939',19);line([[0,-5],[23,-5]],'#6e7a8a',5)
   line([[22,-10],[22,10]],'#ffb657',9);line([[27,-10],[27,10]],'#32344c',5)
  }
 }
 c.restore()
 if(level>0){
  disk(x,y+13,branch==null?13:22,'#132f2d',13)
  word(x,y+13,(branch==null?'':branch===0?'Ⅰ·':'Ⅱ·')+level,color,16)
 }
}
export function icon(canvas,k,branch){
 c=canvas.getContext('2d');c.save();c.scale(canvas.width/86,canvas.height/86);tower(43,68,k,0,-.8,branch);c.restore()
}
// Scene geometry is rendered once per map. Thumbnails use the same painter.
function spire(x,y,s,id){
 c.save();c.translate(x,y);c.scale(s,s)
 const snow=id===2
 const [ink,side,face,shine]=snow?['#284882','#5578c8','#65d7ec','#ecffff']:['#241936','#523459','#875067','#ff904a']
 disk(4,2,23,'#1c1c4359',9)
 for(const [dx,h,w] of [[-13,34,12],[13,42,11],[0,63,15]]){
  const tip=dx*1.7
  poly([[dx-w,0],[tip-6,-h+14],[tip,-h],[tip+9,-h+15],[dx+w,0],[dx,6]],ink)
  poly([[dx-w+2,-2],[tip-4,-h+13],[tip,-h+3],[dx,2]],face)
  poly([[tip,-h+3],[tip+7,-h+15],[dx+w-2,-1],[dx,2]],side)
  poly([[tip,-h+2],[tip+6,-h+14],[tip-5,-h+17],[dx-w+5,-12]],shine)
  if(!snow)line([[dx-6,-1],[dx+4,-13],[dx,-22],[dx+4,-30]],'#ff5930',2)
 }
 c.restore()
}
function palm(x,y,s,ruin){
 c.save();c.translate(x,y);c.scale(s,s)
 disk(6,3,26,'#9c482353',9)
 if(ruin){
  rect(-16,-48,32,49,'#934d36')
  for(let i=0;i<4;i++){
   rect(-14,-48+i*12,21,11,'#ed9e4a');rect(-13,-48+i*12,6,11,'#ffdd81')
  }
  for(const h of [-54,-8]){
   rect(-21,h,42,10,'#914932');rect(-20,h,35,7,'#ffd074');rect(-20,h,39,3,'#fff3af')
  }
  poly([[-10,-32],[0,-44],[10,-32],[0,-20]],'#8b482d')
  poly([[-6,-32],[0,-40],[6,-32],[0,-24]],'#52e3c5')
 }else{
  line([[0,0],[6,-23],[1,-52]],'#8e4b34',10)
  line([[-3,-3],[3,-23],[0,-52]],'#efad58',4)
  for(let j=0;j<7;j++){
   c.save();c.translate(1,-50);c.rotate(j*.88)
   poly([[0,0],[8,-10],[24,-13],[40,0],[23,-4],[27,2],[12,-3]],'#18574d')
   poly([[0,0],[7,-12],[26,-15],[40,0],[24,-8],[21,-4],[17,-7]],j%2?'#589845':'#8cc649')
   c.restore()
  }
  for(const a of [-1,1])disk(a*5,-47,5,'#ae5633')
 }
 c.restore()
}
function sakura(x,y,s){
 c.save();c.translate(x,y);c.scale(s,s)
 disk(6,0,34,'#36325c55',10)
 line([[0,0],[-6,-16],[5,-41]],'#522945',10)
 line([[-4,-13],[-22,-31]],'#522945',5)
 for(const [a,b,r] of [[17,-32,22],[-18,-31,23],[1,-44,27],[-25,-48,17],[18,-52,19],[-6,-62,19]]){
  disk(a,b,r,'#8f416e',r*.78)
  disk(a-1,b-5,r,'#ed759a',r*.74)
  disk(a-4,b-9,r*.82,'#ffb2c4',r*.53)
  for(let i=0;i<7;i++)disk(a+Math.cos(i*7)*r*.59-3,b-9+Math.sin(i*7)*r*.36,3+i%3,i%2?'#fff2db':'#ffd3de')
 }
 c.restore()
}
function landmark(x,y,s,id){
 c.save();c.translate(x,y);c.scale(s,s)
 disk(3,3,27,'#19244255',10)
 if(id===1){
  for(let j=0;j<5;j++){
   const w=32-j*6
   poly([[-w,2-j*10],[0,7-j*10],[w,2-j*10],[w-4,-9-j*10],[-w+4,-9-j*10]],'#ad5231')
   poly([[-w,1-j*10],[0,6-j*10],[0,-6-j*10],[-w+4,-10-j*10]],'#ffe593')
   poly([[-w+4,-10-j*10],[0,-6-j*10],[w-4,-10-j*10],[0,-14-j*10]],'#ed9a46')
  }
  rect(-5,-9,10,15,'#542c2d')
 }else if(id===2){
  rect(-4,-28,9,28,'#533a49')
  for(let j=0;j<4;j++){
   const w=29-j*5,b=-6-j*15
   poly([[-w,b],[0,b-41],[w,b],[0,b+4]],'#214777')
   poly([[-w,b-6],[0,b-44],[w,b-6],[7,b-10],[2,b-4],[-13,b-10]],'#89cbe9')
   poly([[-w,b-6],[0,b-44],[9,b-16],[1,b-9],[-10,b-15]],'#f3ffff')
  }
 }else if(id===3){
  for(const [x,h] of [[-12,34],[11,49],[0,25]]){
   poly([[x-13,-h],[x,-h-5],[x+12,-h],[x+12,0],[x,6],[x-13,0]],'#211931')
   poly([[x-12,-h],[x,-h-5],[x+11,-h],[x,-h+6]],'#845568')
   poly([[x-12,-h],[x,-h+6],[x,3],[x-12,-2]],'#50324d')
   line([[x-9,-3],[x-4,-8],[x-8,-14]],'#ff7130',2)
  }
 }else{
  rect(-6,-23,12,23,'#4b4653')
  rect(-13,-8,26,8,'#787577')
  rect(-13,-40,26,21,'#482e48');rect(-9,-38,18,15,'#ffad55')
  rect(-6,-38,10,14,'#fff8ba');rect(-1,-38,2,16,'#8d4241')
  poly([[-23,-39],[-11,-45],[0,-57],[10,-45],[23,-39]],'#453454')
  line([[-16,-43],[0,-51],[17,-43]],'#b6a1a3',3)
  disk(0,-56,4,'#875e5e')
 }
 c.restore()
}
function shrine(id){
 // Local gate styles retain the same endpoint and hitbox.
 c.save();c.translate(781,388)
 disk(0,1,58,'#19183477',14)
 const [wall,accent,roof,light]=[
  [],['#d47c42','#ffe392','#21676b','#6cffe0'],['#82a0d4','#f2ffff','#364685','#7bffff'],
  ['#57304b','#ff9444','#271c3f','#ff5526'],['#ce433c','#ffe3a2','#323053','#ff9e7c']
 ][id]
 if(id!==4){
  rect(-48,-67,96,69,roof);rect(-44,-61,88,58,wall)
  for(let j=0;j<5;j++)rect(-41,-55+10*j,82,2,roof)
  disk(0,-21,17,'#271e33');rect(-17,-21,34,25,'#271e33')
  for(const a of [-1,1]){
   const x=34*a
   rect(x-15,-75,30,79,roof);rect(x-12,-72,21,72,wall)
   rect(x-11,-70,5,68,accent)
   rect(x-4,-46,8,22,roof);rect(x-2,-44,4,14,light)
   for(const y of [-78,-63,-9]){
    rect(x-17,y,34,10,roof);rect(x-16,y,32,4,accent)
   }
   if(id===1)poly([[x-15,-78],[x,-98],[x+15,-78]],accent)
   else spire(x,-77,.71,id)
  }
 }else{
  for(const a of [-1,1]){
   rect(a*31-6,-83,12,87,wall);rect(a*31-6,-8,12,12,roof)
   rect(a*47-1,-67,2,21,roof)
   disk(a*47,-40,9,'#bb2c44',12);disk(a*47,-40,6,light,10)
  }
  rect(-48,-65,96,7,wall)
  poly([[-60,-93],[0,-85],[58,-93],[52,-75],[-53,-75]],roof)
  line([[-56,-84],[0,-78],[54,-84]],accent,3)
 }
 poly([[-14,-65],[0,-81],[14,-65],[0,-49]],roof)
 poly([[-8,-65],[0,-75],[8,-65],[0,-55]],light)
 c.restore()
}
function coast(map){
 const rand=randomizer(651)
 const sea=c.createLinearGradient(0,0,420,520)
 sea.addColorStop(0,'#144f76');sea.addColorStop(.48,'#1d9eb1');sea.addColorStop(1,'#174771')
 rect(0,0,840,520,sea)
 for(let i=0;i<600;i++){
  const x=rand()*840,y=rand()*520,w=rand()*24+3
  line([[x,y],[x+w*.62,y-2],[x+w,y]],i%4?'#59f6e83a':'#0c46755c',rand()*4+1)
 }
 for(const [x,y] of [...map.pads,[785,375],[8,16],[475,510],[805,32],[310,529]]){
  for(const [r,col] of [[87,'#68f9d050'],[75,'#b9ffef'],[71,'#227d89'],[67,'#a46c4c'],[64,'#f4c779'],[59,'#ffe39e'],[48,'#60b572']]){
   disk(x,y+(r===67?6:0),r,col,r*.81)
  }
  for(let i=0;i<10;i++){
   const a=rand()*tau,u=x+51*Math.cos(a),v=y+40*Math.sin(a)
   disk(u,v,4,'#c19b6a',3);disk(u-1,v-2,3,'#fff8cf',2)
  }
 }
 for(const [x,y,s] of [[35,171,.85],[99,425,.77],[205,376,.57],[322,215,.65],[467,250,.71],[517,160,.62],[717,275,.7],[812,214,.9],[792,72,.87],[511,490,.67],[276,498,.85],[33,38,1]])palm(x,y,s,false)
 for(const [w,col] of [[78,'#072f4c89'],[70,'#593b34'],[62,'#ecb16e'],[56,'#c58156']])line(map.road,col,w)
 for(let d=4;d<map.length;d+=15){
  const [x,y]=map.point(d),[u,v]=map.point(d+1),dx=u-x,dy=v-y
  line([[x-30*dy,y+30*dx],[x+30*dy,y-30*dx]],'#844738',2)
  line([[x-29*dy+dx*2,y+29*dx+dy*2],[x+29*dy+dx*2,y-29*dx+dy*2]],'#ffca83',2)
  if(d%60===4)for(const a of [-32,32]){
   disk(x+dy*a,y-dx*a,6,'#583b38');disk(x+dy*a,y-dx*a-3,5,'#ffda8d')
  }
 }
 for(const [x,y] of map.road.slice(1,-1)){disk(x,y,32,'#98563e');disk(x,y,28,'#e2a063');disk(x,y,21,'#b9774b')}
 // Lighthouse
 const x=785
 disk(x,391,40,'#624847',13)
 poly([[751,391],[768,298],[802,298],[819,391]],'#703945')
 for(let j=0;j<5;j++){
  const w=14+j*3,y=300+j*18
  poly([[x-w,y],[x+w,y],[x+w+3,y+18],[x-w-3,y+18]],j%2?'#e85d40':'#fff0c5')
  poly([[x+w-9,y],[x+w,y],[x+w+3,y+18],[x+w-7,y+18]],'#692f493f')
 }
 rect(776,365,18,25,'#392842');disk(x,365,9,'#392842')
 rect(762,267,46,37,'#102d4e');rect(767,271,36,24,'#ffe570')
 for(const a of [-9,9])rect(x+a,270,3,29,'#b66c39')
 poly([[753,268],[785,239],[817,268]],'#992f37')
 poly([[755,267],[785,239],[779,267]],'#ff7644')
 disk(x,238,5,'#fff0a2')
 rect(757,299,56,7,'#1b3544')
}
function landscape(map){
 const {id,pads,lanes,ice}=map
 if(!id){meadow();return}
 if(id===5){coast(map);return}
 const rand=randomizer(737+(id===4?map.seed:id))
 const [base,dark,pale,edge,curb,surface,grain]=[
  [],['#edac57','#cf713d','#ffde84','#9b4b32','#ffe09c','#f8ca80','#c77b48'],
  ['#9fd9ed','#5491c1','#ffffff','#41669a','#efffff','#83b6da','#5981af'],
  ['#49334f','#241e36','#985360','#231c31','#df7844','#885456','#482e47'],
  ['#72ac91','#286d71','#c7dd8c','#75505c','#fdd299','#e9ac81','#ae6064']
 ][id]
 rect(0,0,840,520,base)
 for(let i=0;i<950;i++)disk(rand()*840,rand()*520,rand()*60,i%2?dark+'23':pale+'39',rand()*12)
 for(let i=0;i<110;i++){
  const x=rand()*840,y=rand()*520
  if(id===1||id===2)poly([[x-52,y+5],[x+4,y-8],[x+40,y],[x,y-3]],pale+'88')
  else for(let j=0;j<6;j++)disk(x+rand()*23,y+rand()*12,1+rand()*3,id===4?'#ffccdc':'#f68c54',2)
 }
 let pools=[]
 if(id===3){
  for(const path of [
   [[-30,400],[96,456],[195,435],[288,490],[341,461],[384,315],[503,254],[605,339],[794,199],[872,207]],
   [[265,-10],[212,44],[247,83],[139,219],[26,225],[-12,267]],
   [[525,-20],[609,32],[702,14],[749,91],[879,138]]]){
   for(const [w,col] of [[63,'#ec3e3438'],[42,'#2d1c35'],[33,'#d93231'],[20,'#ff6521'],[9,'#ffca39'],[3,'#fff692']])line(path,col,w)
  }
 }else{
  pools=id===1?[[298,456,98,42],[796,80,92,58]]:id===2?[[254,469,110,50],[591,60,194,52],[808,169,63,92]]:[[63,473,154,41],[767,69,111,76]]
  for(const [x,y,w,h] of pools){
   for(const [v,col] of [[1.1,dark],[1.06,pale],[1,'#267891'],[.91,'#32b7c6'],[.77,'#6ddfdd']])disk(x,y,w*v,col,h*v)
   for(let j=0;j<18;j++)disk(x+(rand()-.5)*w*1.4,y+(rand()-.5)*h*1.3,rand()*16,'#c7ffff',1.5)
  }
 }
 const clear=(x,y,r)=>pads.every(([a,b])=>Math.hypot(x-a,y-b)>r+36)&&
  lanes.every(l=>l.road.slice(1).every(([a,b],i)=>{
   const [u,v]=l.road[i],dx=a-u,dy=b-v
   const t=Math.max(0,Math.min(1,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)))
   return Math.hypot(x-u-t*dx,y-v-t*dy)>r+34
  }))
 const plants=[]
 for(let i=0;i<600;i++){
  const x=rand()*880-20,y=rand()*570-25,s=.53+rand()*.61
  if(pools.some(([a,b,w,h])=>Math.hypot((x-a)/(w+7),(y-b)/(h+7))<1))continue
  if(x>718&&y>227&&y<447||!clear(x,y-25*s,28*s))continue
  if(plants.some(([a,b])=>Math.hypot(a-x,b-y)<(id===1?71:id===4?47:36)))continue
  plants.push([x,y,s])
 }
 plants.sort((a,b)=>a[1]-b[1]).forEach(([x,y,s],j)=>{
  if(j%4===1||id===2&&j%3===0||id===3&&j%2===0)landmark(x,y,s*.94,id)
  else if(id===1)palm(x,y,s,j%3===1)
  else if(id===4)sakura(x,y,s)
  else spire(x,y,s,id)
 })
 for(const [w,col] of [[78,edge],[71,curb],[62,surface]])for(const l of lanes)line(l.road,col,w)
 for(const [i,l] of lanes.entries()){
  for(let d=3;d<(i?353:l.length);d+=5){
   const [x,y]=l.point(d)
   disk(x+rand()*41-20,y+rand()*41-20,2+rand()*7,rand()<.5?grain+'65':curb+'85',2)
  }
  for(let d=16;d<(i?353:l.length);d+=23){
   const [x,y]=l.point(d),[a,b]=l.point(d+1)
   for(const side of [-28,28])disk(x+(y-b)*side,y+(a-x)*side,3,edge+'88')
  }
 }
 for(const [a,b] of ice){
  line([map.point(a),map.point(b)],'#346bca',58)
  line([map.point(a),map.point(b)],'#48def8',52)
  for(let d=a+7;d<b;d+=19){
   const [x,y]=map.point(d)
   line([[x-23,y+6],[x+23,y-6]],'#caffff',5)
  }
 }
 shrine(id)
 for(const l of lanes){
  const y=l.road[0][1]
  poly([[5,y-20],[31,y],[5,y+20]],edge)
  line([[10,y-10],[21,y],[10,y+10]],'#fff9cd',5)
 }
}
export function preview(canvas,map){
 c=canvas.getContext('2d');c.save();c.scale(canvas.width/840,canvas.height/520)
 landscape(map)
 for(const [x,y] of map.pads){
  disk(x,y,27,'#222239');disk(x,y,23,'#ffe7ae');disk(x,y,18,'#285e52')
  line([[x-9,y],[x+9,y]],'#ffffdd',5);line([[x,y-9],[x,y+9]],'#ffffdd',5)
 }
 c.restore()
}

// The two depth layers drift at different speeds. Batch paths by depth.
const rainRand=randomizer(931)
const drops=Array.from({length:360},()=>[rainRand()*900,rainRand()*580,rainRand()*100])
function rain(time,storm,front,low=false){
 const count=low?(storm?52:26):front?(storm?105:62):(storm?235:136)
 const speed=low?300:front?650:410
 const wind=(storm ? .39:.22)+.065*Math.sin(.9*time)
 const len=front?(storm?39:28):(storm?24:14)
 c.save()
 c.lineCap='round'
 c.beginPath()
 for(let j=0;j<count;j++){
  const [x0,y0,extra]=drops[front?235+j:j]
  const fall=time*(speed+extra)
  const y=(y0+fall)%580-52
  const x=((x0+wind*(520-y)-time*61)%900+900)%900-30
  const h=len*(.65+(j%9)*.06)
  c.moveTo(x,y);c.lineTo(x-h*wind,y+h)
 }
 c.strokeStyle=front?'#09385766':'#0c3b5640'
 c.lineWidth=front?4:2.8;c.stroke()
 c.lineWidth=front?2.55:1.65
 c.strokeStyle=front?'#e5fbffd9':'#c1eaff94';c.stroke()
 if(!front){
  c.beginPath()
  for(let j=0;j<(storm?62:26);j++){
   const t=(time*2.2+j*.618)%1
   const x=(j*337+Math.floor(time*2.2+j*.618)*143)%840,y=(j*73+34)%520
   const r=3+t*12
   c.moveTo(x+r,y);c.ellipse(x,y,r,r*.29,0,0,tau)
   if(t<.46){
    c.moveTo(x-2,y-2);c.lineTo(x-6,y-8)
    c.moveTo(x+2,y-2);c.lineTo(x+6,y-9)
   }
  }
  c.lineWidth=2;c.strokeStyle='#e1fbffaf';c.stroke()
 }
 c.restore()
}
function weatherBadge(storm){
 c.save();c.translate(770,25)
 c.beginPath();c.roundRect(-56,-19,112,38,14);c.fillStyle='#102d45e6';c.fill()
 disk(-31,-4,13,'#d1ecff',6);disk(-30,-8,8,'#d1ecff')
 for(let i=0;i<(storm?4:2);i++)line([[-38+i*6,4],[-41+i*6,storm?13:10]],'#75eaff',2.6)
 word(15,0,storm?'大雨':'小雨','#edfcff',21)
 c.restore()
}
export function renderer(canvas){
 const bg=document.createElement('canvas');bg.width=canvas.width=1680;bg.height=canvas.height=1040
 c=bg.getContext('2d');c.scale(2,2)
 let cached
 const ctx=canvas.getContext('2d');ctx.scale(2,2)
 return (g,selected,clock,low=false)=>{
  const weatherTime=clock // 精简模式只保留雨滴的动画时钟
  if(low)clock=0
  const {pads,lanes,id,air}=g.map
  if(cached!==g.map){
   c=bg.getContext('2d');landscape(g.map);cached=g.map
  }
  c=ctx;c.drawImage(bg,0,0,840,520)
  // Each five-wave patrol ends at dusk, without tinting enemies or targeting aids.
  const dusk=(g.wave-1)%5
  if(dusk>=2){
   const sky=c.createLinearGradient(0,0,620,510)
   sky.addColorStop(0,dusk===4?'#65387655':'#ffbb4940')
   sky.addColorStop(1,dusk===4?'#1124608a':dusk===3?'#5e286047':'#63213915')
   rect(0,0,840,520,sky)
   if(dusk===4&&!id)for(const x of [749,815]){
    const glow=c.createRadialGradient(x,348,2,x,348,43)
    glow.addColorStop(0,'#ffb33299');glow.addColorStop(1,'#ff972300')
    disk(x,348,43,glow);rect(x-3,341,6,15,'#ffe681')
   }
  }
  const raining=(id===0||id===5)&&dusk>=2
  if(raining){
   rect(0,0,840,520,dusk===4?'#0e355037':'#214b6822')
   if(!low)rain(clock,dusk===4,false)
  }
  if(id===5&&!low){
   const a=Math.sin(clock*.7)*.38
   poly([[785,284],[325,284+460*a-50],[325,284+460*a+50]],'#fff0a333')
   disk(785,284,22+Math.sin(clock*4)*4,'#fff07755')
  }
  if(id&&!low)for(let j=0;j<70;j++){
   const x=(j*137+910+Math.sin(j+clock)*14+(id===1?clock*134:0))%840
   const y=((j*233+clock*[0,6,46,-39,29,10][id])%520+520)%520
   if(id===3)disk(x,y,6,'#ff752637')
   disk(x,y,id===1?9:2+j%3,['','#fff6b394','#ffffffbd','#ffcb56','#ffe1ecce','#8ff8ef99'][id],id===1?1:2)
  }
  if(!id&&!low)for(let i=0;i<35;i++){
   const x=(i*107+Math.sin(clock+i)*12+25)%840,y=(i*141+Math.cos(clock*.7+i)*9+20)%520
   c.globalAlpha=.5+.46*Math.sin(clock*2+i)
   disk(x,y,7,'#fffe7955');disk(x,y,2,'#fffdb4')
   c.globalAlpha=1
   const a=i%3,b=[75,290,479][a],h=[428,256,258][a]
   disk(b+(clock*24+i*71)%49,h+Math.sin(clock*2+i)*9,4,'#f1ffffaa',1)
  }
  for(const [i,{point,length}] of lanes.entries())
  for(let d=clock*28%126;d<(i?353:length-65);d+=126){
   const [x,y]=point(d),[a,b]=point(d+1)
   c.save();c.translate(x,y);c.rotate(Math.atan2(b-y,a-x))
   line([[-6,-8],[3,0],[-6,8]],'#fff4cfa6',5);c.restore()
  }
  for(const z of g.lava){
   disk(...z.pos,z.radius,'#d2422499')
   for(let j=0;j<12;j++){
    const a=j*2.4,r=z.radius*Math.sqrt(j/13)
    disk(z.pos[0]+r*Math.cos(a),z.pos[1]+r*Math.sin(a),5+3*Math.sin(clock*8+j),'#ffcd54',4)
   }
  }
  if(g.freeze>0){
   c.fillStyle='#57dfff40';c.fillRect(0,0,840,520)
   if(!low)for(let i=0;i<105;i++)disk(i*571%840,(i*201+clock*75)%520,1+i%3,'#dbffffcc')
  }
  if(g.airRoute){
   c.setLineDash([9,12]);line(air,'#ede3ffbb',3);c.setLineDash([])
  }
  if(selected>=0){
   const [x,y]=pads[selected],t=g.towers[selected]
   const r=t?g.stats(t).range:types[g.preview??0].range+g.reach
   disk(x,y,r,'#cdffef25');c.strokeStyle='#ecffea';c.setLineDash([8,6]);c.lineWidth=3;c.stroke();c.setLineDash([])
  }
  const hazard=g.hazard()
  pads.forEach(([x,y],i)=>{
   const t=g.towers[i],focus=i===selected
   if(focus)disk(x,y,39,'#fff292')
   if(t){
    const flash=low?null:g.fx.find(f=>f.from[0]===x&&f.from[1]===y-22)
    if(t.level===5){
     const tint=types[t.k].color
     disk(x,y+4,40,tint+'66',26)
     c.lineWidth=2;c.strokeStyle='#fff0a2';c.stroke()
     for(let j=0;j<6;j++){
      const a=clock*.8+j*tau/6
      disk(x+40*Math.cos(a),y+4+26*Math.sin(a),3,'#fff7cb')
     }
    }
    tower(x,y,t.k,t.level,t.angle,t.branch,(flash?.life||0)*29)
    if(t.web>0||t.offline>0){
     const asleep=t.offline>0
     disk(x,y-14,33,asleep?'#152554bf':'#4d2e6ac9')
     for(let j=0;j<8;j++){
      const a=j*tau/8
      line([[x,y-14],[x+31*Math.cos(a),y-14+31*Math.sin(a)]],asleep?'#9ee7ff':'#edd4ff',1.8)
     }
     if(!asleep)for(const r of [18,28]){disk(x,y-14,r,'transparent');c.stroke()}
     disk(x,y-14,15,'#16213a')
     word(x,y-14,Math.ceil(asleep?t.offline:t.web),'#ffffff',20)
    }
   }
   else{
    disk(x,y+5,32,'#263f35');disk(x,y+3,31,'#84643c')
    disk(x,y,31,focus?'#fff9c0':['#f5db9d','#ffebaa','#dcffff','#ffb870','#ffd2df','#ffefad'][id])
    disk(x,y,26,'#876438');disk(x,y+1,24,focus?'#17685a':['#417653','#266d6a','#305494','#5b3042','#894360','#1d5f84'][id])
    for(let i=0;i<8;i++)disk(x+28*Math.cos(i*tau/8),y+28*Math.sin(i*tau/8),1.6,'#875533')
    if(hazard?.i===i){
     const tint=hazard.ice?'#77eeff':hazard.warn?'#ffda4a':'#ff5537'
     if(!low)for(let j=0;j<9;j++){
      const angle=j*tau/9+clock*.6,r=39+Math.sin(clock*6+j)*4
      const a=x+r*Math.cos(angle),b=y+r*Math.sin(angle)
      if(hazard.ice)poly([[a,b-6],[a+4,b],[a,b+6],[a-4,b]],'#cfffff')
      else if(hazard.warn)disk(a,b,3,tint)
      else poly([[a-5,b+3],[a+1,b-15],[a+2,b-5],[a+6,b-8],[a+4,b+4]],j%2?'#ff712b':'#ffd44e')
     }
     disk(x,y,36,tint);disk(x,y,30,'#291e33')
     word(x,y,(hazard.warn?'! ':hazard.ice?'❄ ':'× ')+Math.ceil(hazard.left),tint,21)
     return
    }
    line([[x-10,y],[x+10,y]],'#ffffdd',5);line([[x,y-10],[x,y+10]],'#ffffdd',5)
   }
  })
  if(!low){
   for(let i=0;i<38;i++){
    const x=(i*379+Math.sin(clock+i)*18+30)%840
    const y=(i*107+clock*30)%520
    if(id===0)disk(x,y,3,'#fbef7199',1.5)
    if(id===3)disk(x,y,1.8,'#ffc38599')
   }
  }
  for(const u of g.units){
   if(!low&&u.kind===3&&u.age<1.4){
    disk(...u.pos,38+u.age*26,'#ff643532')
    c.lineWidth=4;c.strokeStyle='#ffe195';c.stroke()
   }
   enemy(u,g,clock,low)
  }
  for(const tower of g.towers){
   if(tower?.k!==5||tower.offline>0)continue
   for(const guard of tower.guards??[]){
    if(!guard.pos)continue
    const [x,y]=guard.pos
    c.save();c.translate(x+12,y+20)
    if(tower.branch===1)c.scale(1.42,1.42)
    disk(0,8,15,'#602f57',8)
    disk(0,-4,13,'#ffefd0')
    for(const side of [-1,1])disk(side*5,-5,3,'#49253f')
    line([[-13,-12],[12,-12]],'#b04f88',5)
    line([[13,6],[20,-14]],'#fff',4)
    c.restore()
   }
  }
  if(raining){
   rain(weatherTime,dusk===4,true,low)
   weatherBadge(dusk===4)
  }
  for(const f of g.fx.slice(low?-20:-64)){
   c.globalAlpha=f.life/.21
   const t=1-c.globalAlpha
   if(!low)for(let j=0;j<7;j++){
    const a=j*tau/7,r=(j%3+2)*10*t
    disk(f.to[0]+Math.cos(a)*r,f.to[1]+Math.sin(a)*r,3,j%2?f.color:'#fff6ac')
   }
   const path=[f.from]
   if(f.bolt)for(let i=1;i<8;i++){
    const dx=f.to[0]-f.from[0],dy=f.to[1]-f.from[1],z=i%2?.06:-.06
    path.push([f.from[0]+dx*i/8+dy*z,f.from[1]+dy*i/8-dx*z])
   }
   path.push(f.to)
   if(!low&&!f.bolt){
    const [x,y]=f.from,[dx,dy]=[f.to[0]-x,f.to[1]-y]
    path[0]=[x+dx*t,y+dy*t]
    disk(...path[0],6,f.color)
   }
   line(path,f.color,f.bolt?10:6)
   line(path,'#fff',f.bolt?4:2)
   disk(...f.to,7,'#fff')
   if(f.radius){disk(...f.to,f.radius*(1-c.globalAlpha),f.color+'66');c.strokeStyle=f.color;c.stroke()}
   c.globalAlpha=1
  }
  for(const p of g.pops.slice(low?-8:-20)){
   const x=p.pos[0],y=Math.max(20,p.pos[1]-19-(.75-p.life)*60)
   c.globalAlpha=Math.min(1,p.life*3)
   if(!low&&p.text.startsWith('+')){
    for(let j=0;j<4;j++){
     const t=1-p.life/.75,a=j*tau/4+t
     disk(p.pos[0]+Math.cos(a)*t*30,p.pos[1]+Math.sin(a)*t*20-t*32,9*(1-t),'#feedad88')
    }
    const drift=1-p.life/.75
    for(let j=0;j<5;j++){
     const a=j*tau/5
     disk(p.pos[0]+Math.cos(a)*drift*25,p.pos[1]+Math.sin(a)*drift*17-drift*25,10*(1-drift),'#fff2c466')
    }
    const t=1-p.life/.75
    for(let i=0;i<6;i++){
     const a=i*tau/6
     disk(p.pos[0]+Math.cos(a)*t*34,p.pos[1]+Math.sin(a)*t*26-36*t*(1-t),4*(1-t),'#ffea8d')
    }
   }
   disk(x,y,Math.max(27,11*p.text.length+4),'#162a31cc',15)
   word(x,y,p.text,p.color,20)
   c.globalAlpha=1
  }
  if(g.leak>0){c.strokeStyle='rgba(255,80,60,'+g.leak*2+')';c.lineWidth=14;c.strokeRect(0,0,840,520)}
 }
}


function enemy(u,g,clock,low,portrait=false){
   let [x,y]=u.pos
   c.save();c.translate(x,y)
   const k=u.kind,s=[1,.81,1.14,1.55,1.09,1,1.15,.93,1,1,.68,.63,.93][k]
   const boss=k===3?(u.boss??0):-1
   const color=boss>=0?bosses[boss].color:foes[k].color
   if(u.hidden&&!g.freeze)c.globalAlpha=.42
   c.scale(s,s);disk(0,8,20,'#41382d66',7)
   const step=low?0:Math.sin(u.d/6)
   if(![7,8,10,11].includes(k)&&boss!==1)for(const a of [-1,1]){
    rect(a*9-5,3+a*step*3,10,9,'#362539')
    rect(a*9-4,5+a*step*3,7,3,'#845255')
   }
   c.translate(0,step*2)
   const body=u.flash>0?'#fff':u.slow>0||g.freeze>0?'#65cfea':color
   if(k===7){
    for(const side of [-1,1]){
     const flap=8*Math.sin(clock*19)
     poly([[0,-6],[side*20,-24],[side*38,-22+flap],[side*30,-7+flap],[side*19,-10],[side*16,2]],'#482e84')
     line([[side*12,-9],[side*22,-21],[side*35,-21+flap]],'#d5bdff',3)
    }
   }
   if(boss===1||k===10){
    for(const side of [-1,1])for(let j=0;j<4;j++){
     const h=j*7-17
     line([[side*11,h],[side*(23+j%2*4),h-6],[side*(31-j),h+Math.sin(u.age*10+j)*4+4]],'#402248',3)
    }
   }
   if(k===8)poly([[-16,-6],[-19,18],[-8,11],[0,18],[8,11],[17,19],[15,-6]],color)
   if(k===6||k===11)for(const a of [-1,1])disk(a*14,2,9,color)
   if(k===12||boss===3)for(let j=0;j<6;j++)disk(Math.sin(j)*17,Math.cos(j)*14-6,8,'#913b21')
   if(u.guarded){disk(0,-5,24,'#7ad8ff44');c.strokeStyle='#c3f4ff';c.lineWidth=2;c.stroke()}
   const ink='#322338'
   if(boss>=0)for(const a of [-1,1]){
    disk(a*17,-3,10,ink);disk(a*17,-4,8,body)
    if(boss===0)line([[a*9,-20],[a*21,-23],[a*26,-32]],'#713e27',5)
    if(boss===2||boss===5)poly([[a*12,-14],[a*25,-37],[a*22,1]],body)
   }
   disk(0,-6,19,ink);disk(0,-7,16,body)
   disk(0,-4,16,'#47163d44',13)
   disk(-4,-13,11,body,9)
   disk(-7,-16,6,'#ffffff77',3)
   if(k===0||k===1||boss===1)for(const a of [-1,1]){
    poly([[a*5,-17],[a*20,-30],[a*17,-6]],ink)
    poly([[a*7,-16],[a*17,-24],[a*14,-11]],body)
   }
   if(k===1)for(const a of [-1,1])poly([[a*14,-7],[a*23,-11],[a*16,4],[a*6,9]],'#ffe5a2')
   if(k===5||boss===4)poly([[-21,-9],[-9,-24],[11,-31],[8,-23],[21,-9]],body)
   if(k===6||k===11)for(const a of [-1,1])disk(a*12,2,8,body)
   if(k===12||boss===3)for(const a of [-1,1])line([[a*14,0],[a*18,-8],[a*10,-14],[a*13,-19]],'#ffe55a',3)

   if(k===2||k===4){
    rect(-20,-14,40,7,ink);rect(-18,-14,36,4,'#eefcff')
    rect(-3,-30,6,18,'#e84948')
   }
   if(k===2)poly([[-19,-10],[-12,-25],[10,-25],[19,-10]],'#9eadc7')
   if(k===4)poly([[0,-22],[19,-18],[16,5],[0,17],[-16,5],[-19,-18]],'#98e3e9')
   if(k===5){line([[-8,-18],[8,-18]],'white',5);line([[0,-26],[0,-10]],'white',5)}
   if(k===9){line([[0,-20],[4,-27],[12,-25]],'#38313a',4);disk(13,-26,4+2*Math.sin(clock*15),'#ffeb62')}
   if(k===3){
    poly([[-14,-19],[-17,-32],[-5,-25],[0,-36],[6,-25],[16,-32],[13,-19]],'#ffdf56')
    if(boss===2)for(const a of [-1,1])poly([[a*7,-15],[a*26,-31],[a*19,-3]],'#d0faff')
    if(boss===4){disk(0,-17,9,'#522b72');word(0,-17,'∞','#fff',16)}
    if(boss===5)for(const a of [-1,1])poly([[a*9,-14],[a*31,-28],[a*20,2]],u.phase===1?'#63365c':'#f72d6c')
   }
   if(boss===0)for(const a of [-1,1])poly([[a*13,-13],[a*29,-21],[a*24,-9],[a*15,1]],'#518748')
   if(boss===2)poly([[-11,0],[0,18],[12,0]],'#ddffff')
   if(boss===3)for(const a of [-1,1])poly([[a*10,-9],[a*26,-25],[a*18,1]],'#5c313c')
   if(boss===4)for(const a of [-1,1])disk(a*23,-7,4,'#9ef5ff')
   disk(0,-5,13,'#392844',7)
   for(const a of [-1,1])disk(a*6,-5,2.6,'#fff5ba',3.8)
   if(k===2||k===4)rect(-2,-12,4,14,'#c1dbef')
   if(k===0||boss===5||boss===1)for(const a of [-1,1])poly([[a*10,-1],[a*5,-1],[a*7,5]],'#fff7d7')
   if(boss===1||k===10)for(const a of [-1,1])disk(a*10,-11,2,'#ff6375')
   if(u.wet>0)for(const a of [-1,1])disk(a*16,3+Math.sin(clock*5+a)*4,4,'#56ffff',6)
   if(u.burn>0)poly([[-19,8],[-22,-11],[-16,-6],[-12,-15],[-9,9]],'#ff9736')
   if(u.ember>0)poly([[10,9],[14,-7],[18,1],[22,-3],[20,9]],'#ff7517')
   if(u.poison>0){
    for(let j=0;j<3;j++)disk(j*9-10,-21-6*Math.sin(clock*6+j),4,'#a8ff49')
   }
   if(u.stun>0)word(0,-23,'ϟ','#ffec69',25)
   if(u.shield){
    disk(0,-10,26,'#ffd85544');c.strokeStyle='#ffda61';c.lineWidth=3;c.stroke()
   }
   if(u.chill>0){
    poly([[-23,8],[-25,-15],[-12,-29],[3,-33],[23,-18],[25,6],[11,16],[-12,16]],'#6ceaff77')
    line([[-23,8],[-25,-15],[-12,-29],[3,-33],[23,-18],[25,6],[11,16],[-12,16],[-23,8]],'#dcffff',2.5)
    poly([[-25,-15],[-12,-29],[3,-33],[-12,-12]],'#ffffffae')
    poly([[10,15],[23,-18],[25,6]],'#d6ffffbd')
   }else if(g.freeze>0){disk(0,-10,23,'#98fbff44');c.strokeStyle='#d9ffff';c.lineWidth=2;c.stroke()}
   if(!portrait&&boss<0){c.fillStyle='#362941';c.fillRect(-17,-39,34,5);c.fillStyle='#ff7463';c.fillRect(-17,-39,34*u.hp/u.max,5)}
   c.restore()
  }

export function portrait(canvas,boss,kind=3){
 c=canvas.getContext('2d')
 if(kind!==3){c.save();c.translate(60,74);c.scale(1.55,1.55);c.translate(-60,-76)}
 enemy({pos:[60,76],kind,boss,age:0,d:0,phase:1},{freeze:0},0,true,true)
 if(kind!==3)c.restore()
}

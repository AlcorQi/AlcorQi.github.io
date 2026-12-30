// Original scores, synthesised at runtime. One loop is 32 bars: A, B, A, then a quiet A that keeps only the strong beats.
// Melodies use scale degrees, one token per eighth note. "-" holds the note, "." rests.
export const layers=['calm','battle','boss']
export const themes=[
 {name:'林间哨声',bpm:96,root:62,scale:[0,2,3,5,7,9,10],lead:'flute',arp:'pluck',pad:'pad',wet:.22,level:.85,
  pattern:[0,1,2,3,2,1,2,1],
  A:[[0,6,3,0,2,6,3,4],['4 - 3 2 4 - 7 -','6 - 5 4 3 - - .','5 - 4 3 5 - 7 -','4 - - - - - . .','6 - 4 - 2 - 4 -','3 - 4 3 1 - - .','3 - 5 4 3 - 1 0','1 - - - 4 - . .']],
  B:[[2,3,0,0,2,6,3,4],['9 - 8 7 6 - 4 -','7 - - 5 7 - 8 -','9 - 7 - 4 - - -','4 3 2 - 4 - - .','6 - - 4 6 - 9 -','8 - 6 - 3 - - .','5 - 7 - 5 4 3 -','4 - - - - - . .']],
  drums:{low:'x...x.x.',high:'..x...x.',tick:'xxxxxxxx'},kit:['tom','wood','shaker']},
 {name:'双流古道',bpm:104,root:64,scale:[0,1,4,5,7,8,10],lead:'reed',arp:'pluck',pad:'drone',wet:.2,level:1.05,
  pattern:[0,3,2,3,1,3,2,1],
  A:[[0,0,1,0,3,0,1,0],['4 - 5 4 2 - 4 -','2 1 0 1 2 - - .','3 - 5 4 3 - 1 -','2 1 0 - - - . .','7 - 5 - 3 - 5 -','4 - 5 4 2 - - .','5 4 3 - 1 - 3 -','0 - - - - - . .']],
  B:[[3,3,0,0,6,1,0,0],['7 - 8 7 5 - 7 -','10 - 8 - 7 - 5 -','9 8 7 - 9 - - .','7 - 5 4 2 - 4 -','6 - 5 - 3 - 1 -','3 - 4 3 1 - 3 -','4 5 4 2 0 - 1 -','0 - - - - - . .']],
  drums:{low:'x...x...',high:'.x.x..x.',tick:'..x...xx'},kit:['doum','tek','shaker']},
 {name:'冰原微光',bpm:66,root:69,scale:[0,2,3,5,7,8,10],lead:'bell',arp:'chime',pad:'pad',wet:.5,level:1.2,
  pattern:[0,2,1,3,2,3,1,2],
  A:[[0,5,2,6,0,5,3,4],['4 - - - 7 - - -','9 - - 8 7 - - -','6 - - - 4 - - -','3 - - 4 6 - - .','7 - - 8 9 - - -','7 - - - 5 - - -','5 - - 4 3 - - -','4 - - - - - . .']],
  B:[[5,6,0,0,5,6,2,4],['9 - 7 - 5 - - -','8 - 6 - 3 - - -','7 - - - 4 - - -','. . 2 - 4 - - -','5 - 7 - 9 - - -','10 - 8 - 6 - - -','9 - - - 6 - - -','8 - - - - - . .']],
  drums:{low:'x.....x.',high:'....x...',tick:'x.x.x.x.'},kit:['tom','wood','sleigh']},
 {name:'地火脉动',bpm:126,root:60,scale:[0,1,3,5,7,8,10],lead:'horn',arp:'pulse',pad:'drone',wet:.18,level:1,
  pattern:[0,0,2,0,3,0,2,1],
  A:[[0,0,1,0,5,1,0,0],['0 - - - 2 - - -','4 - - 3 2 - 0 -','1 - - - 3 - - -','2 - 1 - 0 - - .','5 - - - 7 - - -','5 - - 4 3 - - -','4 - - 3 2 - 1 -','0 - - - - - . .']],
  B:[[5,5,3,3,6,6,1,0],['7 - - 8 9 - - -','9 - 8 - 7 - - -','7 - - - 5 - - -','3 - - 4 5 - - .','6 - - - 8 - - -','8 - 7 - 6 - - -','5 - - - 3 - - -','4 - - - - - . .']],
  drums:{low:'x..x..x.',high:'....x..x',tick:'x.xxx.xx'},kit:['taiko','tek','shaker']},
 {name:'落樱小径',bpm:80,root:69,scale:[0,2,3,7,8],lead:'koto',arp:'pluck',pad:'breath',wet:.32,level:1.12,
  // Five-note scale: stacked thirds do not apply, so its chords are spelled out.
  chords:{0:[0,3,7],3:[7,12,14],4:[8,12,15]},pattern:[0,2,3,2,1,2,3,2],
  A:[[0,4,0,3,4,0,3,0],['3 - 4 3 2 - - -','4 - 5 - 7 - 5 -','3 - - 2 0 - - -','1 - 2 1 3 - - .','5 - 7 5 4 - - -','3 - 5 - 7 - - -','6 - 5 - 3 - 1 -','0 - - - - - . .']],
  B:[[4,4,0,0,4,3,3,0],['7 - 5 - 4 - - -','5 - 7 - 9 - - -','8 - 7 6 5 - - -','3 - 5 - 3 - 2 -','4 - - 3 2 - - -','1 - 3 - 5 - - -','6 - - 5 3 - - -','5 - - - - - . .']],
  drums:{low:'x.....x.',high:'...x..x.',tick:'....x.xx'},kit:['taiko','wood','wood']}
]
export const loop=32
export function pitch(theme,degree){
 const n=theme.scale.length
 return theme.scale[(degree%n+n)%n]+12*Math.floor(degree/n)
}
export function chord(theme,degree){
 return theme.chords?.[degree]??[0,2,4].map(i=>pitch(theme,degree+i))
}
// Everything heard in one bar. Times and lengths are in eighth notes, notes are MIDI numbers.
export function bar(id,index){
 const theme=themes[id],n=index%loop,part=Math.floor(n/8),spot=n%8
 const [roots,lines]=part===1?theme.B:theme.A
 const tones=chord(theme,roots[spot]).map(v=>v%12),out=[]
 const add=(layer,voice,at,len,note,gain)=>out.push({layer,voice,at,len,note,gain})
 const low=theme.root-(theme.root>66?24:12),bass=low-(low>50?12:0)
 const ladder=[...tones].sort((a,b)=>a-b);ladder.push(ladder[0]+12)
 tones.forEach(v=>add('calm',theme.pad,0,8.4,low+v,.3))
 theme.pattern.forEach((step,i)=>{
  add('calm',theme.arp,i,1.6,low+(theme.arp==='chime'?12:0)+ladder[step],i%4===0?.5:.34)
 })
 add('calm','bass',0,3.6,bass+tones[0],.55)
 add('calm','bass',4,3.6,bass+tones[0],.42)
 const cells=lines[spot].split(' '),quiet=part===3
 if(quiet)for(let i=0;i<8;i++)if(i%4)cells[i]='-'
 cells.forEach((cell,i)=>{
  if(cell==='-'||cell==='.')return
  let len=1
  while(cells[i+len]==='-')len++
  add('calm',theme.lead,i,len,theme.root+pitch(theme,Number(cell)),quiet?.55:i%4===0?.8:.66)
 })
 const [lowDrum,highDrum,tick]=theme.kit,{drums}=theme
 for(let i=0;i<8;i++){
  if(drums.low[i]==='x')add('battle',lowDrum,i,1,0,i?.7:.95)
  if(drums.high[i]==='x')add('battle',highDrum,i,1,0,.55)
  if(drums.tick[i]==='x')add('battle',tick,i,1,0,i%2?.2:.32)
  if(i%2===0)add('battle','bass',i,1.2,bass+tones[0]+(i===6?12:0),.4)
  add('boss','pulse',i,.8,bass+12+tones[0]+(i%4===3?1:0),.3)
 }
 if(spot===7)for(let i=0;i<4;i++)add('battle',lowDrum,6+i/2,.5,0,.4+i*.12)
 add('boss','taiko',0,1,0,.95);add('boss','taiko',3,1,0,.65);add('boss','taiko',6,1,0,.75)
 add('boss','drone',0,8.4,bass+tones[0],.45)
 return out
}
const hz=note=>440*2**((note-69)/12)
const kits=new WeakMap()
// Plucked strings (Karplus-Strong), noise and the room are rendered once per audio context.
function samples(ctx){
 if(kits.has(ctx))return kits.get(ctx)
 const rate=ctx.sampleRate
 let seed=7
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1
 const make=(seconds,channels,fill)=>{
  const buffer=ctx.createBuffer(channels,Math.ceil(rate*seconds),rate)
  for(let c=0;c<channels;c++)fill(buffer.getChannelData(c))
  return buffer
 }
 const strings=[33,45,57,69,81].map(note=>{
  const period=Math.round(rate/hz(note)-.5)
  const buffer=make(2.4,1,data=>{
   let soft=0
   for(let i=0;i<period;i++)data[i]=soft+=(rnd()-soft)*.55
   const mean=data.subarray(0,period).reduce((a,b)=>a+b)/period
   for(let i=0;i<period;i++)data[i]-=mean
   for(let i=period;i<data.length;i++)data[i]=.498*(data[i-period]+data[Math.max(0,i-period-1)])
   let peak=0
   for(const v of data)peak=Math.max(peak,Math.abs(v))
   for(let i=0;i<data.length;i++)data[i]*=Math.min(1,(data.length-i)/(rate*.3))/peak
  })
  return {buffer,hz:rate/(period+.5),note}
 })
 const noise=make(1,1,data=>{for(let i=0;i<data.length;i++)data[i]=rnd()})
 const room=make(1.9,2,data=>{for(let i=0;i<data.length;i++)data[i]=rnd()*(1-i/data.length)**3})
 const kit={strings,noise,room}
 kits.set(ctx,kit)
 return kit
}
function voice(ctx,out,{voice:kind,note,gain:loud},t,len){
 const kit=samples(ctx),f=hz(note)
 const env=ctx.createGain();env.connect(out)
 const shape=(peak,attack,end)=>{
  env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(peak*loud,t+attack)
  env.gain.exponentialRampToValueAtTime(.0001,end)
 }
 // Sustained voices hold, then release after the written length.
 const hold=(peak,attack,release)=>{
  const top=t+Math.min(attack,len*.5)
  env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(peak*loud,top)
  env.gain.setValueAtTime(peak*loud,Math.max(top,t+len-release*.3))
  env.gain.linearRampToValueAtTime(.0001,t+len+release)
  return t+len+release+.02
 }
 const filter=(type,freq,q=.7)=>{
  const node=ctx.createBiquadFilter()
  node.type=type;node.frequency.value=freq;node.Q.value=q;node.connect(env)
  return node
 }
 const osc=(type,freq,to,end,detune=0)=>{
  const node=ctx.createOscillator()
  node.type=type;node.frequency.setValueAtTime(freq,t);node.detune.value=detune
  node.connect(to);node.start(t);node.stop(end)
  return node
 }
 const level=(amount,to=env)=>{const g=ctx.createGain();g.gain.value=amount;g.connect(to);return g}
 const hiss=(to,end)=>{
  const node=ctx.createBufferSource()
  node.buffer=kit.noise;node.loop=true;node.connect(to);node.start(t,(t*7.3)%.9);node.stop(end)
 }
 const vibrato=(node,depth,speed,end)=>{
  const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(depth,t+.45)
  g.connect(node.detune);osc('sine',speed,g,end)
 }
 if(kind==='pluck'||kind==='koto'){
  const string=kit.strings.reduce((a,b)=>Math.abs(b.note-note)<Math.abs(a.note-note)?b:a)
  const node=ctx.createBufferSource(),rate=f/string.hz
  node.buffer=string.buffer
  if(kind==='koto'){node.playbackRate.setValueAtTime(rate*1.03,t);node.playbackRate.linearRampToValueAtTime(rate,t+.06)}
  else node.playbackRate.value=rate
  node.connect(filter('lowpass',kind==='koto'?5200:2600));shape(kind==='koto'?1.25:.62,.003,t+2);node.start(t);node.stop(t+2.02)
 }else if(kind==='flute'||kind==='breath'){
  const soft=kind==='breath',end=hold(soft?.17:.15,soft?.7:.07,soft?.6:.12)
  const main=osc('sine',f,env,end);vibrato(main,14,5.1,end)
  osc('triangle',f,level(.25),end)
  hiss(level(soft?.22:.12,filter('bandpass',f*2,3)),end)
 }else if(kind==='reed'){
  const end=hold(.2,.04,.1),tone=filter('lowpass',1700,1.4)
  const main=osc('sawtooth',f*.945,tone,end)
  main.frequency.exponentialRampToValueAtTime(f,t+.06);vibrato(main,18,5.6,end)
  osc('square',f,level(.25,tone),end)
 }else if(kind==='bell'||kind==='chime'){
  const peak=kind==='bell'?.3:.24,end=t+(kind==='bell'?3:1.5)
  shape(peak,.004,end)
  osc('sine',f,env,end);osc('sine',f*2.01,level(.3),end)
  const spark=level(.22);spark.gain.setValueAtTime(.22,t);spark.gain.exponentialRampToValueAtTime(.001,t+.4)
  osc('sine',f*5.4,spark,t+.42)
 }else if(kind==='horn'){
  const end=hold(.15,.09,.16),tone=filter('lowpass',420,.9)
  tone.frequency.setValueAtTime(420,t);tone.frequency.linearRampToValueAtTime(1300,t+.16)
  osc('sawtooth',f,tone,end,-6);osc('sawtooth',f,tone,end,6);osc('sine',f/2,level(.5),end)
 }else if(kind==='pad'||kind==='drone'){
  const end=hold(kind==='pad'?.16:.13,.6,.7),tone=filter('lowpass',kind==='pad'?900:420)
  osc(kind==='pad'?'triangle':'sawtooth',f,tone,end,-5);osc(kind==='pad'?'triangle':'sawtooth',f,tone,end,5)
 }else if(kind==='pulse'){
  shape(.3,.006,t+Math.max(.12,len))
  osc('sawtooth',f,filter('lowpass',620,2),t+Math.max(.12,len)+.02)
 }else if(kind==='bass'){
  const end=t+Math.max(.3,len);shape(.5,.012,end)
  osc('triangle',f,env,end);osc('sine',f,level(.6),end)
 }else if(kind==='tom'||kind==='doum'||kind==='taiko'){
  const [from,to,time,peak]=kind==='taiko'?[118,46,.55,.62]:kind==='doum'?[165,74,.3,.6]:[140,68,.32,.6]
  shape(peak,.003,t+time)
  osc('sine',from,env,t+time).frequency.exponentialRampToValueAtTime(to,t+time*.4)
  const skin=level(.3);skin.gain.setValueAtTime(.3,t);skin.gain.exponentialRampToValueAtTime(.001,t+.05)
  hiss(skin,t+.06)
 }else if(kind==='tek'||kind==='shaker'||kind==='sleigh'){
  const [freq,time,peak]=kind==='tek'?[2300,.09,1.1]:kind==='shaker'?[6200,.06,.6]:[7600,.22,.5]
  shape(peak,.002,t+time);hiss(filter('bandpass',freq,kind==='sleigh'?6:1.3),t+time)
 }else if(kind==='wood'){
  shape(.42,.002,t+.09);osc('sine',880,env,t+.1);osc('sine',1310,level(.4),t+.1)
 }
}
// A deck plays one theme. Its layers are always scheduled together and only their volumes change.
export function deck(ctx,out,id,room){
 const theme=themes[id],bus=ctx.createGain(),wet=ctx.createGain(),mix={}
 wet.gain.value=theme.wet;bus.connect(out);bus.connect(wet);wet.connect(room)
 for(const layer of layers){
  mix[layer]=ctx.createGain();mix[layer].gain.value=layer==='calm'?1:0;mix[layer].connect(bus)
 }
 const beat=30/theme.bpm
 return {id,bus,mix,length:beat*8,
  play(index,t){
   for(const event of bar(id,index))voice(ctx,mix[event.layer],event,t+event.at*beat,event.len*beat)
  },
  drop(){bus.disconnect();wet.disconnect()}
 }
}
export function mixer(ctx,out=ctx.destination){
 const master=ctx.createGain(),press=ctx.createDynamicsCompressor(),room=ctx.createConvolver()
 press.threshold.value=-16;press.ratio.value=4
 room.buffer=samples(ctx).room;room.connect(master);master.connect(press).connect(out)
 return {master,room}
}
// Shared output for music and effects: phone speakers lose bass, so trim lows, lift mids, then limit to avoid clipping.
const speakers = new WeakMap()
export function speaker(ctx) {
  let input = speakers.get(ctx); if (input) return input
  const low = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter(), limit = ctx.createDynamicsCompressor(), soft = ctx.createWaveShaper()
  low.type = 'lowshelf'; low.frequency.value = 160; low.gain.value = -4
  mid.type = 'peaking'; mid.frequency.value = 2000; mid.Q.value = .5; mid.gain.value = 4
  limit.threshold.value = -8; limit.knee.value = 4; limit.ratio.value = 20; limit.attack.value = .002; limit.release.value = .15
  soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < .7 ? a : .7 + .25 * Math.tanh((a - .7) / .25)) })
  low.connect(mid).connect(limit).connect(soft).connect(ctx.destination)
  speakers.set(ctx, low); return low
}
export const volume=.5
export function jukebox(ctx){
 const {master,room}=mixer(ctx,speaker(ctx))
 master.gain.value=0
 const places={}
 let now=null,next=0,index=0,mood=-1,loud=-1
 function leave(){
  if(!now)return
  const old=now,t=ctx.currentTime
  places[old.id]=index
  old.bus.gain.cancelScheduledValues(t);old.bus.gain.setTargetAtTime(0,t,.15)
  setTimeout(()=>old.drop(),1200)
  now=null
 }
 return {
  // Call at least once a second, by timer: frames stop when the window is covered. id null means silence, mood is 0 calm, 1 battle or 2 boss.
  update(id,level=0,gain=1){
   if(id!==(now?.id??null)){
    leave()
    if(id==null)return
    now=deck(ctx,master,id,room);index=(places[id]??0)%loop
    next=ctx.currentTime+.3;mood=-1
    now.bus.gain.value=themes[id].level
   }
   if(!now)return
   const t=ctx.currentTime
   if(loud!==gain){loud=gain;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(volume*gain,t,.25)}
   if(mood!==level){
    mood=level
    layers.forEach((layer,i)=>i&&now.mix[layer].gain.setTargetAtTime(level>=i?1:0,t,i===2?.6:.35))
   }
   if(next<t)next=t+.05
   while(next<t+1.6){
    now.play(index,next);index=(index+1)%loop;next+=now.length
   }
  },
  get state(){return {id:now?.id??null,index,mood,gain:loud}}
 }
}

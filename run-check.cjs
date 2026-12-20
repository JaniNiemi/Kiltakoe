const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict')
let seed=1
const env={Math:Object.create(Math),console}
env.Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
env.window=env
for(const f of ['guard','game'])vm.runInNewContext(fs.readFileSync(f+'.js','utf8'),env)
const {newRun,act,tick}=env
for(const plan of [['knight','healer','wizard'],['archer','knight','healer'],['archer','knight','wizard'],['knight','healer','wizard']]){
 const idle=seed!==1&&plan[0]==='knight'
 seed=10
 const s=newRun()
 console.log(plan,idle?'idle':'moving')
 for(let stage=1;stage<=3;stage++){
 assert.equal(s.phase,'camp');assert.equal(s.stage,stage)
 act(s,'go');assert.equal(s.phase,'camp')
 const path=plan[0]==='knight'?['clear','survive','boss']:['collect','collect','boss']
 const job=path[stage-1]
 assert(s.jobs.some(j=>j.id===job))
 act(s,'job',job); assert.equal(s.job,job)
 console.log('contract',job,'gold',s.gold,'pack',s.bag.map(i=>i.name))
 if(stage===1){
 const i=s.shop.findIndex(x=>x.price>s.gold)
 assert(i>=0);act(s,'buy',i);assert.equal(s.gold,15);assert.equal(s.bag.length,0)
 }
 const role=s.offers.includes(plan[stage-1])?plan[stage-1]:s.offers[0]
 if(stage===2){
 const n=s.bag.findIndex(i=>i.rare&&i.role==='wizard')
 assert(n>=0);const before=JSON.stringify(s.bag);act(s,'equip',n);assert.equal(JSON.stringify(s.bag),before)
 }
 act(s,'recruit',role);assert(s.picked);assert.equal(s.party.length,stage+1)
 act(s,'recruit',s.offers[0]);assert.equal(s.party.length,stage+1)
 if(stage===3)assert(s.bag.some(i=>i.rare&&i.role==='wizard'))
 for(const a of s.party){
 if(!s.bag.some(i=>i.role===a.role)&&!a.item){
 const n=s.shop.findIndex(i=>i.role===a.role&&i.price<=s.gold)
 if(n>=0){
 const cost=s.shop[n].price,gold=s.gold,count=s.bag.length
 act(s,'buy',n);assert.equal(s.gold,gold-cost);assert.equal(s.bag.length,count+1)
 }
 }
 
 const n=s.bag.findIndex(i=>i.role===a.role)
 if(n<0)continue
 const item=s.bag[n].name
 act(s,'equip',n);assert.equal(a.item.name,item)
 act(s,'unequip',a.role);assert(!a.item)
 act(s,'equip',s.bag.findIndex(i=>i.name===item));assert.equal(a.item.name,item)
 }
 act(s,'go');assert.equal(s.phase,'fight')
 let zones=0,guard=0,heals=0,boss=false
 for(let i=0;i<60*180&&s.phase==='fight';i++){
 const a=s.party[0],t=i/60
 const dist=e=>Math.hypot(a.x-e.x,a.y-e.y)
 const priority=e=>dist(e)-(e.role==='shooter'?180:0)
 const target=s.enemies.slice().sort((a,b)=>priority(a)-priority(b))[0]||{x:560,y:315}
 let angle=Math.atan2(a.y-target.y,a.x-target.x)+.87
 let dx=target.x+Math.cos(angle)*73-a.x,dy=target.y+Math.sin(angle)*73-a.y
 if(s.zones.some(z=>Math.hypot(a.x-z.x,a.y-z.y)<z.r+15)) {dx=560-a.x;dy=315-a.y}
  if(s.relics.length){
 const r=s.relics.slice().sort((a,b)=>dist(a)-dist(b))[0]
 dx=r.x-a.x;dy=r.y-a.y
 }
 const keys=new Set()
 if(!idle){
 if(Math.abs(dx)>12)keys.add(dx>0?'KeyD':'KeyA')
 if(Math.abs(dy)>12)keys.add(dy>0?'KeyS':'KeyW')
 if(!s.skill&&s.enemies.some(e=>Math.hypot(e.x-a.x,e.y-a.y)<120))keys.add('KeyE')
 if(!s.dash&&s.zones.some(z=>Math.hypot(z.x-a.x,z.y-a.y)<z.r&&z.t<.45))keys.add('Space')
 }
 const hp=a.hp
 tick(s,1/60,keys)
 if(s.phase==='fight'&&a.hp>hp)heals++
 if(s.zones.length)zones++
 if(s.party.some(p=>p.guarding))guard++
 if(s.enemies.some(e=>e.role==='boss'))boss=true
 assert(Number.isFinite(a.x+a.hp))
 }
 console.log(stage,role,s.phase,Math.round(s.total),s.level,s.kills,s.party.map(p=>Math.ceil(p.hp)),{zones,guard,heals,boss})
 if(s.phase!=='camp')break
 }
 assert.equal(s.phase,idle?'lose':'win'); if(s.phase==='win'||s.phase==='lose'){
 tick(s,.016,new Set(['KeyR']))
 assert.equal(s.party.length,1);assert.equal(s.gold,15);assert.equal(s.stage,1);assert.equal(s.phase,'camp')
 }
}


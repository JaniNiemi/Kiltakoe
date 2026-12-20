const fs=require('node:fs'), vm=require('node:vm'),assert=require('node:assert/strict')
const src=fs.readFileSync('ui.js','utf8')
const code=src.slice(src.indexOf('function prepareCombat('),src.indexOf('function updateCooldown('))
const combat=new Proxy({}, {get:(obj,k)=>obj[k]??={children:[]}})
const state={phase:'fight',stage:1,objective:'Collect relics: 0/7',enemies:[]}
const identity=x=>x
const ctx={combat,state,party:()=>[],footerHint:{},setText:(e,t)=>e.textContent=t,stageName:identity,roman:identity,roleName:identity,formatTime:identity,updateCooldown(){},setWidth(){}}
vm.runInNewContext(code,ctx)
for(const [stage,initial,live] of [[1,'Collect relics: 0/7','Collect relics: 6/7'],[3,'Ash Wyrm 3036/3036','Ash Wyrm 370/3036']]){
 Object.assign(state,{stage,objective:initial,enemies:stage===3?[{role:'boss',hp:3036,max:3036}]:[]})
 ctx.prepareCombat()
 if(stage===3)state.enemies[0].hp=370
 state.objective=live
 ctx.updateCombatHUD()
 assert(!combat.meta.textContent.includes(initial))
 assert.equal(combat.objective.textContent,live)
 assert.equal(combat.objectiveTop.textContent,live)
 if(stage===3)assert.equal(combat.bossHp.textContent,'370 / 3036')
 console.log(combat.meta.textContent,live,'OK')
}

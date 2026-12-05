'use strict';
/* RiftArmoury v1.35: non-simulating, evidence-linked card interaction analysis.
   No network requests or collection writes. This is NOT an official rules engine. */
(function(root){
 const TYPES=['discard','draw','buff','create_unit','move_unit','attack','play_spell','play_unit','trash','ready_rune','gain_power','heal','damage','battlefield'];
 const LABELS={discard:'discarding your cards',draw:'drawing your cards',buff:'buffing your units',create_unit:'creating friendly units',move_unit:'moving your units',attack:'attacking with your units',play_spell:'playing spells',play_unit:'playing units',trash:'recovering or using the trash',ready_rune:'readying Runes',gain_power:'gaining Power',heal:'healing',damage:'dealing damage',battlefield:'contesting battlefields'};
 const norm=v=>String(v||'').trim().toLowerCase().replace(/\s+/g,' ');
 const ownTrigger=/\b(?:when(?:ever)?|after|if|each time|the first time)\b/i;
 const opp=/\b(?:your\s+opponent|an\s+opponent|the\s+opponent|opposing\s+player|enemy\s+player)\b/i;
 const generic={
  discard:/\bdiscard(?:s|ed|ing)?\b/i,draw:/\bdraw(?:s|ing)?\b/i,
  buff:/\b(?:\+\s*\d+\s*might|gets?\s+\+|gains?\s+\+|give\s+.{0,28}\+\s*\d+\s*might|buff(?:ed|ing)?)\b/i,
  create_unit:/\b(?:summon|spawn|create)\s+(?:(?:a|an|one|two|\d+)\s+)?(?:[^.,;]{0,25})?\b(?:unit|recruit|token)s?\b/i,
  move_unit:/\b(?:move|reposition|relocate)\s+(?:[^.,;]{0,48})?\b(?:unit|units|champion)\b/i,
  attack:/\battack(?:s|ed|ing)?\b/i,play_spell:/\bplay(?:s|ed|ing)?\s+(?:a|an|your|another|one|two)?\s*spell\b/i,
  play_unit:/\bplay(?:s|ed|ing)?\s+(?:a|an|your|another|one|two)?\s*unit\b/i,
  trash:/\b(?:from|in|into|to)\s+(?:your|the)\s+(?:trash|discard\s+pile)\b/i,
  ready_rune:/\bready\s+(?:a|an|one|two|\d+|your|target)?\s*runes?\b/i,
  gain_power:/\b(?:gain|generate|add)\s+(?:\d+|an?|some|extra)?\s*power\b/i,
  heal:/\b(?:heal|heals|restore\s+health)\b/i,
  damage:/\b(?:deal|deals)\s+(?:\d+|x|that\s+much)\s+damage\b/i,
  battlefield:/\b(?:capture|contest|hold|control|secure|conquer)\s+(?:[^.,;]{0,32})?\bbattlefield\b/i
 };
 const triggerPattern={
  discard:/\b(?:you|your|a friendly|an allied|another friendly)\b.{0,45}\bdiscard\b/i,
  draw:/\b(?:you|your|a friendly|an allied)\b.{0,35}\bdraw\b/i,
  buff:/\b(?:your|a friendly|an allied|another)\b.{0,36}\b(?:buffed|\+\s*\d+\s*might|gains? might)\b/i,
  create_unit:/\b(?:you|your|a friendly|an allied)\b.{0,38}\b(?:summon|create|spawn|token|recruit)\b/i,
  move_unit:/\b(?:you|your|a friendly|an allied|one of your)\b.{0,42}\b(?:move|moved|reposition)\b/i,
  attack:/\b(?:you|your|a friendly|an allied)\b.{0,35}\battack\b/i,
  play_spell:/\b(?:you|your)\b.{0,35}\b(?:play|played|cast)\b.{0,25}\bspell\b/i,
  play_unit:/\b(?:you|your)\b.{0,35}\b(?:play|played)\b.{0,25}\bunit\b/i,
  trash:/\b(?:you|your|a friendly)\b.{0,40}\b(?:trash|discard pile)\b/i,
  ready_rune:/\b(?:you|your)\b.{0,30}\b(?:ready|rune)\b/i,
  gain_power:/\b(?:you|your)\b.{0,36}\bpower\b/i,
  heal:/\b(?:your|a friendly|an allied)\b.{0,35}\bheal\b/i,
  damage:/\b(?:you|your|a friendly|an allied)\b.{0,35}\b(?:damage|deal)\b/i,
  battlefield:/\b(?:you|your|a friendly|an allied)\b.{0,38}\b(?:battlefield|conquer|capture|control)\b/i
 };
 function splitClauses(text){return String(text||'').replace(/<[^>]*>/g,' ').split(/(?:[\n\r]+|[.;]+|\s+•\s+)/).flatMap(line=>{
   const match=line.match(/^\s*(when(?:ever)?|after|if|each time|the first time)\b[^,:]{0,150}[,:]\s*(.+)$/i);
   if(match){const i=line.indexOf(match[2]);return [line.slice(0,i).replace(/[,:]\s*$/,''),match[2]];}
   return [line];
 }).map(x=>x.trim()).filter(x=>x.length>2).slice(0,55);}
 function opponentAction(clause){
   if(!opp.test(clause))return null;
   // An opponent is the actor only when the relevant verb immediately follows
   // their noun phrase. "Draw 1, then your opponent ..." remains yours.
   const m=clause.match(/\b(?:your opponent|an opponent|the opponent|opposing player|enemy player)(?:'s)?\s+(?:may\s+|must\s+|can\s+|cannot\s+|can't\s+)?(?:draws?|discards?|plays?|attacks?|moves?|gains?|creates?|summons?|readies?|deals?)\b/i);
   return m?m.index:null;
 }
 function parseEffects(text){
   const raw=String(text||'').trim();const outputs=[],triggers=[],opponentEvents=[],ambiguous=[],constraints=[];
   if(!raw)return {outputs,triggers,opponentEvents,ambiguous,constraints,available:false,clauses:0};
   let clauses=splitClauses(raw);
   for(const clause of clauses){
     const when=ownTrigger.test(clause),adversary=opponentAction(clause)!==null;
     if(when){
       let ownerTrigger=false;
       for(const type of TYPES){if(triggerPattern[type].test(clause)&& !adversary){triggers.push({type,evidence:clause.slice(0,145),confidence:'conditional'});ownerTrigger=true;}}
       if(adversary)opponentEvents.push(clause.slice(0,145));
       if(!ownerTrigger&&!adversary)ambiguous.push(clause.slice(0,100));
       // A "when you draw" clause isn't a positive draw effect by itself.
       continue;
     }
     if(adversary){opponentEvents.push(clause.slice(0,145));continue;}
     // Only explicit self restrictions qualify as conflicts; conditional wording
     // stays tentative. Opponent restrictions are not self anti-synergy.
     if(/\b(?:you|your units|your spells)\s+(?:can't|cannot|may not)\s+(?:play|cast)\s+spells?\b/i.test(clause))constraints.push({type:'no_spell',evidence:clause.slice(0,145)});
     if(/\b(?:your units|your champions|your friendly units)\s+(?:can't|cannot|may not)\s+attack\b/i.test(clause))constraints.push({type:'no_attack',evidence:clause.slice(0,145)});
     // Non-trigger clauses with "you may make your opponent draw" are not
     // card advantage; identify that recipient before awarding an output.
     const targetOpponent=/\b(?:make|have|let|allow|force|choose)\s+(?:your\s+)?opponent\s+to\s+(?:draw|discard|move)\b/i.test(clause);
     for(const type of TYPES){if(!generic[type].test(clause))continue;
       if(targetOpponent && ['draw','discard','move_unit'].includes(type))continue;
       // Restrict broad opponent-centric wording that lacks a safe subject.
       if(/\b(?:opponent's|opposing)\s+(?:card|unit|attack|damage)\b/i.test(clause)&&['draw','create_unit','heal'].includes(type))continue;
       outputs.push({type,evidence:clause.slice(0,145),confidence:'text-pattern'});
     }
   }
   // Entire one-clause conditional without punctuation: keep the conditional,
   // never misinterpret the event in it as an output.
   const uniq=arr=>arr.filter((x,i,a)=>a.findIndex(y=>y.type===x.type&&y.evidence===x.evidence)===i);
   return {outputs:uniq(outputs),triggers:uniq(triggers),opponentEvents,ambiguous,constraints,available:true,clauses:clauses.length};
 }
 const strategicPairs=[
  ['Friendly Movement','Battlefield Control','Movement may support battlefield positioning'],
  ['Unit Generation','Battlefield Control','Additional units may support battlefield presence'],
  ['Target Protection','Hold Trigger','Protection may help a unit keep holding a battlefield'],
  ['Card Draw','Discard Payoff','Card access may help enable discard-dependent actions'],
  ['Card Filtering','Deck Search','Card selection may support assembling combinations'],
  ['Rune Refresh','Cost Reduction','Resource access may make consecutive plays easier'],
  ['Unit Removal','Conquer Trigger','Removing threats may help enable a Conquer trigger'],
  ['Damage Prevention','Hold Trigger','Damage prevention may help hold objectives'],
  ['Might Buff','Conquer Trigger','Might buffs may assist combat to conquer a battlefield'],
  ['Self Discard','Discard Payoff','Self-discard may trigger discard payoffs if wording and timing align'],
  ['Unit Generation','Recruit Support','Created units may support Recruit-focused effects if their types match'],
  ['Gear / Equip','Gear Payoff','Gear use may enable gear-related payoffs']
 ];
 function makeProfile(input){
  const card=input||{},roles=Array.isArray(card.roles)?[...new Set(card.roles)]:[];
  const parsed=parseEffects(card.text||'');
  return {name:String(card.name||''),code:String(card.code||''),type:String(card.type||''),text:String(card.text||''),roles,
   energy:Number.isFinite(Number(card.energy))&&card.energy!==null&&card.energy!==''?Number(card.energy):null,
   power:Number.isFinite(Number(card.power))&&card.power!==null&&card.power!==''?Number(card.power):null,
   parsed,source:String(card.source||'Unknown ability source'),manual:Boolean(card.manual)};
 }
 function relationship(a,b){
  if(!a||!b||norm(a.name)===norm(b.name))return [];
  const result=[];
  for(const [producer,consumer] of [[a,b],[b,a]]){
   for(const out of producer.parsed.outputs){
    const matches=consumer.parsed.triggers.filter(t=>t.type===out.type);
    if(matches.length)result.push({type:'direct',confidence:'conditional',score:4,
      from:producer.name,to:consumer.name,signal:out.type,
      why:`${producer.name} can contribute ${LABELS[out.type]}; ${consumer.name} has a corresponding trigger. Check timing, targeting and conditions.`,
      evidence:[out.evidence,matches[0].evidence],source:[producer.source,consumer.source]});
   }
  }
  for(const [r1,r2,message] of strategicPairs){
   const forwards=a.roles.includes(r1)&&b.roles.includes(r2),backwards=b.roles.includes(r1)&&a.roles.includes(r2);
   if((forwards||backwards)&&!result.some(x=>x.type==='direct'))result.push({type:'strategic',confidence:'inferred',score:1,
     from:forwards?a.name:b.name,to:forwards?b.name:a.name,signal:'roles',why:message+'. This is a strategic possibility, not a confirmed card interaction.',evidence:[r1,r2],source:[a.source,b.source]});
  }
  // Report anti-synergy ONLY when explicit printed text appears to constrain
  // what a partner does. Temporal restrictions still need manual review.
  for(const [restrictor,other] of [[a,b],[b,a]])for(const rule of restrictor.parsed.constraints){
   const clashes=rule.type==='no_spell'?norm(other.type)==='spell'||other.parsed.outputs.some(x=>x.type==='play_spell'):
     rule.type==='no_attack'?(other.parsed.triggers.some(x=>x.type==='attack')||other.roles.includes('Might Buff')||other.roles.includes('Conquer Trigger')):false;
   if(clashes)result.push({type:'conflict',confidence:'conditional',score:-3,from:restrictor.name,to:other.name,signal:rule.type,
    why:`${restrictor.name} appears to restrict an action ${other.name} may need. Verify the duration and exact card wording.`,
    evidence:[rule.evidence,other.text.slice(0,130)||other.roles.join(', ')],source:[restrictor.source,other.source]});
  }
  return result.slice(0,5);
 }
 const MAIN=new Set(['MainDeck','Champion']);
 function deckRows(deck){return (deck?.entries||[]).filter(e=>MAIN.has(e.section)&&Number(e.required)>0);}
 function analyse(deck,lookup,opts={}){
   const entries=[...(deck?.entries||[]).filter(e=>e.section==='Legend'),...deckRows(deck)],profiles=[],unknown=[],missingCosts=[];
   for(const row of entries){const p=lookup(row.name,row);if(!p){unknown.push(row.name);continue;}
     profiles.push({...p,qty:Number(row.required)||1});if(!p.parsed.available)unknown.push(row.name);
     if(p.energy===null||p.power===null)missingCosts.push(row.name);
   }
   const links=[];
   for(let i=0;i<profiles.length;i++)for(let j=i+1;j<profiles.length;j++){
     for(const link of relationship(profiles[i],profiles[j])){
       links.push({...link,weightedScore:link.score*Math.min(2,Math.sqrt(profiles[i].qty*profiles[j].qty))});
     }
   }
   links.sort((a,b)=>b.weightedScore-a.weightedScore||a.from.localeCompare(b.from));
   const chains=[],chainKeys=new Set();
   const direct=links.filter(x=>x.type==='direct').slice(0,90);
   for(const first of direct)for(const second of direct){
    if(norm(first.to)!==norm(second.from)||new Set([norm(first.from),norm(first.to),norm(second.to)]).size!==3)continue;
    const key=[first.from,first.to,second.to].map(norm).join('|');if(chainKeys.has(key))continue;
    chainKeys.add(key);chains.push({cards:[first.from,first.to,second.to],evidence:[...first.evidence,...second.evidence],
      why:'Two possible enabling relationships form a three-card chain. Trigger timing and sequencing require manual verification.',confidence:'conditional'});
    if(chains.length>=12)break;
   }
   const costs=profiles.filter(p=>p.energy!==null).reduce((a,p)=>{a.count+=p.qty;a.sum+=p.energy*p.qty;if(p.energy>=6)a.expensive+=p.qty;return a;},{count:0,sum:0,expensive:0});
   const roleCounts={};for(const p of profiles)for(const role of p.roles)roleCounts[role]=(roleCounts[role]||0)+p.qty;
   const byCard=new Map();for(const link of links.filter(x=>x.score>0)){byCard.set(norm(link.from),(byCard.get(norm(link.from))||0)+link.weightedScore);byCard.set(norm(link.to),(byCard.get(norm(link.to))||0)+link.weightedScore);}
   const weak=profiles.filter(p=>!byCard.get(norm(p.name))).map(p=>p.name);
   const concerns=[];
   if(costs.expensive>8&&!profiles.some(p=>p.roles.some(r=>['Rune Channel','Rune Refresh','Cost Reduction','Energy Gain'].includes(r))))
     concerns.push('Several six-or-more Energy cards are present without detected resource-acceleration support. Check curve consistency.');
   if(links.some(x=>x.type==='conflict'))concerns.push('Potential printed-text conflicts detected. Review affected cards and effect durations.');
   return {links:links.slice(0,150),allLinks:links,chains,concerns,profiles,roleCounts,
     knownText:profiles.filter(p=>p.parsed.available).reduce((n,p)=>n+p.qty,0),
     unknown:[...new Set(unknown)],missingCosts:[...new Set(missingCosts)],
     averageEnergy:costs.count?costs.sum/costs.count:null,highEnergy:costs.expensive,
     unsupported:weak,
     notes:[unknown.length?'Some ability text is missing; synergy coverage is incomplete.':'',missingCosts.length?'Some printed costs are missing; resource assessment is incomplete.':''].filter(Boolean),
     // This is a count of recognised relationships, NOT a win rate or deck rating.
     relationshipCount:links.length};
 }
 function swapImpact(deck,fromName,toName,lookup,goal='overall'){
  const rows=[...(deck?.entries||[]).filter(e=>e.section==='Legend'),...deckRows(deck)],current=rows.filter(e=>norm(e.name)!==norm(fromName)),next=lookup(toName,{name:toName,section:'MainDeck',required:1});
  const removed=lookup(fromName,{name:fromName,section:'MainDeck',required:1});
  if(!next||!removed)return {score:-999,why:'Missing card metadata.'};
  let base=0,after=0,positives=[],losses=[];
  for(const e of current){const p=lookup(e.name,e);if(!p)continue;
   const beforeLinks=relationship(removed,p),afterLinks=relationship(next,p);
   const b=beforeLinks.reduce((n,x)=>n+x.score,0),a=afterLinks.reduce((n,x)=>n+x.score,0);
   base+=b;after+=a;
   if(a>b)positives.push(...afterLinks.filter(x=>x.score>=2));
   if(b>a)losses.push(...beforeLinks.filter(x=>x.score>=2));
  }
  let score=Math.max(-18,Math.min(18,(after-base)*1.5));
  // The resource change is small by design; no inference when cost missing.
  const costDelta=next.energy!==null&&removed.energy!==null?removed.energy-next.energy:null;
  if(costDelta!==null&&goal==='consistent')score+=Math.max(-2,Math.min(2,costDelta));
  if(goal==='synergy')score*=1.25;
  const reasons=[];
  if(positives.length)reasons.push('Potential new interaction: '+positives[0].why);
  if(losses.length)reasons.push('Possible lost interaction: '+losses[0].why);
  if(costDelta!==null&&costDelta!==0)reasons.push(`Energy cost ${costDelta>0?'decreases':'increases'} by ${Math.abs(costDelta)}.`);
  if(!next.parsed.available)reasons.push('Replacement ability text unavailable; confidence is low.');
  if(!reasons.length)reasons.push('No supported card-to-card improvement identified from the available data.');
  return {score,why:reasons.join(' '),gained:positives.length,lost:losses.length,confidence:next.parsed.available&&removed.parsed.available?'text-informed':'limited',costDelta};
 }
 root.RiftArmourySynergy={version:'1.35',parseEffects,makeProfile,relationship,analyse,swapImpact,labels:LABELS};
 if(typeof module!=='undefined'&&module.exports)module.exports=root.RiftArmourySynergy;
})(typeof window!=='undefined'?window:globalThis);

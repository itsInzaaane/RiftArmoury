'use strict';
/* RiftArmoury v1.35.1: conservative, non-authoritative Riftbound effect classifier.
   Read-only: no inventory, decks, allocation, or manual-role writes.
   Public card feeds are not independently verified official errata. */
(function(root,factory){
 const api=factory(); if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.RiftArmouryTags=api;
})(typeof window!=='undefined'?window:null,function(){
 const groups={
  'Battlefield & Scoring':['Conquer Trigger','Hold Trigger','Battlefield Entry','Friendly Movement','Forced Movement','Battlefield Control','Scoring Effect','Battlefield Gear'],
  'Combat & Interaction':['Might Buff','Might Debuff','Direct Damage','Damage Prevention','Healing','Unit Removal','Banish','Stun / Exhaust','Ready','Target Protection'],
  'Hand & Main Deck':['Card Draw','Card Filtering','Deck Search','Self Discard','Opponent Discard','Discard Payoff','Hand Size Condition','Burn','Burn Payoff','Reveal / Show Off'],
  'Trash & Recursion':['Trash Retrieval','Play From Trash','Death Trigger','Trash Count','Trash Banish'],
  'Runes, Energy & Power':['Rune Channel','Rune Recycle','Rune Refresh','Energy Gain','Power Gain','Cost Reduction','Resource Denial'],
  'Units, Tokens & Gear':['Unit Generation','Recruit Support','Unit Trait Support','Gear / Equip','Gear Payoff','Unit Recall','Copy Effect','Unit Sacrifice'],
  'Special Mechanics & Triggers':['XP Gain','Level / XP Payoff','Empower','Empowered Payoff','Hunt Trigger','Spellcast Payoff','Repeat Effects','Keyword Manipulation']
 };
 const KEYWORDS=['Accelerate','Action','Ambush','Assault','Backline','Deathknell','Deflect','Deploy','Disarm','Empower','Empowered','Equip','Flow','Ganking','Hidden','Hunt','Legion','Level','Quick-Draw','Reaction','Repeat','Shield','Show Off','Tank','Temporary','Unique','Vision','Weaponmaster'];
 const CONTEXT=['Legend Enabler','Legend Payoff','Combo Enabler','Combo Payoff','Core Engine','Aggressive Pressure','Conquer Specialist','Hold Specialist','Reactive Tech','Flexible Support','Anti-Synergy'];
 const rs={
  'Conquer Trigger':/\b(?:when(?:ever)?|after|if|the first time)\b[^\n.;]{0,90}\b(?:you|your units?|a friendly unit|an allied unit)\b[^\n.;]{0,50}\bconquer\b|\bconquer\s*:/i,
  'Hold Trigger':/\b(?:when(?:ever)?|after|if|the first time)\b[^\n.;]{0,80}\b(?:you|your units?|a friendly unit|an allied unit)\b[^\n.;]{0,45}\bhold\b|\bhold\s*:/i,
  'Battlefield Entry':/\b(?:when(?:ever)?|after|if)\b[^\n.;]{0,70}\b(?:enter|enters|entered|arrive|arrives|deploy)\b[^\n.;]{0,42}\bbattlefield\b/i,
  'Friendly Movement':/\b(?:move|reposition|relocate)\b[^\n.;]{0,65}\b(?:your|friendly|allied|one of your)\s+(?:units?|champions?)\b|\b(?:your|friendly|allied)\s+(?:units?|champions?)\b[^\n.;]{0,32}\bmove\b/i,
  'Forced Movement':/\b(?:move|reposition|relocate|push|pull)\b[^\n.;]{0,60}\b(?:enemy|opposing|opponent'?s?)\s+(?:units?|champions?)\b/i,
  'Battlefield Control':/\b(?:control|controlling|contest|contesting|capture|capturing)\b[^\n.;]{0,42}\bbattlefields?\b|\bbattlefields?\b[^\n.;]{0,34}\byou\s+control\b/i,
  'Scoring Effect':/\b(?:score|scoring|scores)\b[^\n.;]{0,35}\b(?:points?|battlefields?)\b|\b(?:gain|lose)\s+\d+\s+(?:victory\s+)?points?\b/i,
  'Battlefield Gear':/\bgear\b[^\n.;]{0,70}\bbattlefield\b|\bbattlefield\b[^\n.;]{0,70}\bgear\b/i,
  'Might Buff':/\+\s*\d+\s*might\b|\b(?:gain|gets?|grant|give|increase|boost)\b[^\n.;]{0,45}\bmight\b/i,
  'Might Debuff':/-\s*\d+\s*might\b|\b(?:lose|loses|reduce|reduces|decrease|decreases)\b[^\n.;]{0,45}\bmight\b/i,
  'Direct Damage':/\bdeal(?:s)?\s+(?:\d+|x|that\s+much|this\s+much)(?:\s+damage)?\s+(?:to|among|divided|each|all)\b|\bdeal(?:s)?\s+(?:\d+|x|that\s+much)\s+damage\b/i,
  'Damage Prevention':/\b(?:prevent|reduce|ignore)\b[^\n.;]{0,55}\bdamage\b|\b(?:take|takes)\s+\d+\s+less\s+damage\b/i,
  'Healing':/\b(?:heal|heals|healed|healing)\b|\b(?:remove|restore|recover)\b[^\n.;]{0,36}\b(?:damage|health)\b/i,
  'Unit Removal':/\b(?:kill|kills|destroy|destroys|defeat|defeats)\b[^\n.;]{0,50}\b(?:unit|units|enemy|opposing|target|champion)\b|\b(?:kill|destroy|defeat)\s+(?:a|an|target|that|this|each|all)\b/i,
  'Banish':/\bbanish(?:es|ed|ing)?\b/i,
  'Stun / Exhaust':/\b(?:stun|stuns|stunned|exhaust|exhausts)\b/i,
  'Ready':/\bready\b[^\n.;]{0,30}\b(?:units?|champions?|target|it|them)\b|\bready\s+(?:a|an|one|another|that|this)\s+unit\b/i,
  'Target Protection':/\b(?:can't|cannot|can not|may not)\s+be\s+(?:targeted|chosen)\b|\b(?:prevent|protect)\b[^\n.;]{0,42}\btarget(?:ed|ing)?\b/i,
  'Card Draw':/\bdraw\s+(?:up\s+to\s+)?(?:(?:a|one|two|three|four|\d+)\s+cards?\b|(?:a|one|two|three|four|\d+)\b|cards?\b)/i,
  'Card Filtering':/\blook\s+at\b[^\n.;]{0,70}\b(?:top|cards?)\b|\b(?:scry|filter|choose)\b[^\n.;]{0,42}\b(?:card|cards|deck)\b/i,
  'Deck Search':/\bsearch\b[^\n.;]{0,45}\b(?:your|the)\s+(?:main\s+)?deck\b/i,
  'Self Discard':/\b(?:you\s+(?:may\s+|must\s+)?discard|discard\s+(?:one|two|\d+|a|any|up\s+to)\s+cards?\b|discard\s+(?:a|one|\d+)\s+card\s+from\s+your\s+hand)\b/i,
  'Opponent Discard':/\b(?:opponent|opposing\s+player)\b[^\n.;]{0,35}\bdiscards?\b|\b(?:make|have|force|choose)\b[^\n.;]{0,33}\bopponent\b[^\n.;]{0,20}\bdiscards?\b/i,
  'Discard Payoff':/\b(?:when(?:ever)?|after|if)\b[^\n.;]{0,55}\b(?:you|your)\b[^\n.;]{0,38}\bdiscard\b|\bfor\s+each\b[^\n.;]{0,40}\bdiscarded\b/i,
  'Hand Size Condition':/\b(?:cards?\s+in\s+your\s+hand|your\s+hand\s+(?:is|has|contains)|(?:have|having)\s+(?:\d+|fewer|more|no|less)\s+cards?\s+in\s+(?:your\s+)?hand)\b/i,
  'Burn':/\b(?:burn|burns|burned|burning)\b[^\n.;]{0,40}\b(?:cards?|deck|top|\d+)\b|\bburn\s+\d+\b/i,
  'Burn Payoff':/\b(?:when(?:ever)?|after|if|for\s+each)\b[^\n.;]{0,65}\b(?:burn|burned|burning|burns)\b/i,
  'Reveal / Show Off':/\b(?:show\s+off|reveal|reveals|revealed)\b/i,
  'Trash Retrieval':/\b(?:return|returns|put|puts|retrieve|recover)\b[^\n.;]{0,75}\bfrom\s+(?:your|the)\s+trash\b/i,
  'Play From Trash':/\b(?:play|cast)\b[^\n.;]{0,75}\bfrom\s+(?:your|the)\s+trash\b/i,
  'Death Trigger':/\b(?:when(?:ever)?|after|if|deathknell)\b[^\n.;]{0,60}\b(?:dies?|died|killed|destroyed)\b|\bdeathknell\b/i,
  'Trash Count':/\b(?:for\s+each|number\s+of|if\s+you\s+have|equal\s+to)\b[^\n.;]{0,60}\b(?:cards?|units?|spells?)\b[^\n.;]{0,45}\btrash\b/i,
  'Trash Banish':/\bbanish\b[^\n.;]{0,65}\b(?:from|in)\s+(?:your|the|an\s+opponent'?s?)\s+trash\b/i,
  'Rune Channel':/\bchannel\b[^\n.;]{0,45}\brunes?\b|\bchannel\s+(?:an?|one|another|additional|\d+)\b/i,
  'Rune Recycle':/\brecycle\b[^\n.;]{0,42}\brunes?\b|\brecycle\s+(?:an?|one|another|\d+)\b/i,
  'Rune Refresh':/\b(?:ready|refresh|unexhaust)\b[^\n.;]{0,42}\brunes?\b/i,
  'Energy Gain':/\b(?:gain|generate|add|produce)\b[^\n.;]{0,32}\benergy\b/i,
  'Power Gain':/\b(?:gain|generate|add|produce)\b[^\n.;]{0,32}\bpower\b/i,
  'Cost Reduction':/\b(?:costs?|costing)\b[^\n.;]{0,20}\b(?:less|fewer)\b|\b(?:reduce|reduces|lower|lowers)\b[^\n.;]{0,40}\bcost\b|\bwithout\s+paying\b[^\n.;]{0,28}\bcost\b/i,
  'Resource Denial':/\b(?:opponent|opposing\s+player)\b[^\n.;]{0,55}\b(?:cannot|can't|lose|loses|exhaust|tax)\b[^\n.;]{0,45}\b(?:runes?|energy|power|cost)\b/i,
  'Unit Generation':/\b(?:create|summon|spawn)\b[^\n.;]{0,60}\b(?:units?|recruits?|tokens?)\b/i,
  'Recruit Support':/\brecruits?\b[^\n.;]{0,60}\b(?:get|gets|gain|gains|have|create|summon|\+)\b|\b(?:your|friendly)\s+recruits?\b/i,
  'Unit Trait Support':/\b(?:for\s+each|when(?:ever)?|if\s+you\s+control)\b[^\n.;]{0,55}\b(?:units?|champions?)\s+(?:with|that\s+have)\b/i,
  'Gear / Equip':/\b(?:equip|equips|equipped|unequip|attach|attached)\b[^\n.;]{0,50}\b(?:gear|unit|champion|item)\b|\bequip\s*:/i,
  'Gear Payoff':/\b(?:when(?:ever)?|after|if|for\s+each)\b[^\n.;]{0,75}\bgear\b/i,
  'Unit Recall':/\breturn\b[^\n.;]{0,55}\b(?:unit|champion|friendly|allied)\b[^\n.;]{0,60}\b(?:hand|owner'?s\s+hand)\b/i,
  'Copy Effect':/\bcopy\b[^\n.;]{0,35}\b(?:spell|ability|card|unit|it|that)\b|\b(?:copies|copied)\b[^\n.;]{0,25}\b(?:spell|ability|card)\b/i,
  'Unit Sacrifice':/\b(?:kill|sacrifice|destroy)\b[^\n.;]{0,45}\b(?:one\s+of\s+)?(?:your|friendly|allied)\s+units?\b/i,
  'XP Gain':/\b(?:gain|generate|earn|add)\b[^\n.;]{0,30}\bxp\b/i,
  'Level / XP Payoff':/\b(?:level\s+\d+|(?:if|when|after|at)\b[^\n.;]{0,42}\b(?:level|xp)\b)/i,
  'Empower':/\b(?:empower|disempower)\s+(?:an?|one|a\s+target|target|your|this|that|\d+)?\s*(?:card|unit|champion|spell|it|them|another|[A-Z][a-z]+)?\b/i,
  'Empowered Payoff':/\bempowered\s*[:—-]|\b(?:if|when(?:ever)?|after|for\s+each)\b[^\n.;]{0,48}\bempowered\b/i,
  'Hunt Trigger':/\bhunt\s*[:—-]|\b(?:when(?:ever)?|after|if)\b[^\n.;]{0,55}\bhunt\b/i,
  'Spellcast Payoff':/\b(?:when(?:ever)?|after|if)\b[^\n.;]{0,65}\b(?:you|your\s+opponent|a\s+player)\b[^\n.;]{0,40}\b(?:play|cast|played|casts?)\b[^\n.;]{0,25}\bspell\b/i,
  'Repeat Effects':/\b(?:repeat|repeats)\b[^\n.;]{0,65}\b(?:effect|ability|spell|this|that|it)\b/i,
  'Keyword Manipulation':/\b(?:gain|gains|grant|grants|give|gives|lose|loses|remove|removes)\b[^\n.;]{0,40}\b(?:accelerate|ambush|assault|backline|deathknell|deflect|ganking|hidden|legion|shield|tank|vision|weaponmaster|deploy|disarm|flow)\b/i
 };
 const categoryOf=Object.fromEntries(Object.entries(groups).flatMap(([g,tags])=>tags.map(t=>[t,g])));
 const riskySelf=['Card Draw','Card Filtering','Deck Search','Self Discard','Discard Payoff','Hand Size Condition','Energy Gain','Power Gain','Rune Channel','Rune Recycle','Rune Refresh','Unit Generation','XP Gain'];
 const triggerNames=new Set(['Conquer Trigger','Hold Trigger','Death Trigger','Discard Payoff','Burn Payoff','Gear Payoff','Hunt Trigger','Spellcast Payoff','Level / XP Payoff','Empowered Payoff']);
 function clean(txt){return String(txt||'').replace(/<\s*br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\r/g,'').replace(/[ \t]+/g,' ').trim().slice(0,4500);}
 function sections(text){const output=[];for(const line of clean(text).split(/\n+|(?<=[.;])\s+/)){
   const c=line.trim();if(!c)continue;const m=c.match(/^((?:when(?:ever)?|after|if|for each)\b[^:,]{0,170})\s*[:,]\s*(.+)$/i);
   if(m){output.push({text:m[1],kind:'trigger'});output.push({text:m[2],kind:'effect'});}else output.push({text:c,kind:/^(?:when(?:ever)?|after|if|for each)\b/i.test(c)?'trigger':'effect'});
 }return output.slice(0,80);}
 function opponentActs(text){return /\b(?:your|the|an?)\s+opponent(?:'s)?\s+(?:(?:may|must|can|cannot|can't)\s+)?(?:draws?|discards?|gains?|channels?|recycles?|readies?|plays?|creates?|summons?)\b|\b(?:make|force|allow|let|have)\s+(?:your\s+)?opponent\s+(?:to\s+)?(?:draw|discard|gain|channel|recycle|ready|play|create|summon)\b/i.test(text);}
 function classify(input){const raw=typeof input==='string'?input:input?.text||'',text=clean(raw),parts=sections(raw),effectTags=[];
  if(text){for(const [name,pattern] of Object.entries(rs)){
   for(const part of parts){if(!pattern.test(part.text))continue;
    if(riskySelf.includes(name)&&opponentActs(part.text))continue;
    // A printed negative Might change is a debuff, not a Might Buff.
    if(name==='Might Buff'&&/(?:gets?|gain|grant|give)\b[^\n.;]{0,12}-\s*\d+\s*might\b/i.test(part.text)&&!/(?:\+\s*\d+\s*might|\b(?:increase|boost)\b)/i.test(part.text))continue;
    if(name==='Card Draw'&&part.kind==='trigger')continue;
    if(name==='Self Discard'&&part.kind==='trigger')continue;
    if(name==='Unit Generation'&&part.kind==='trigger')continue;
    if(name==='Spellcast Payoff'&&/\b(?:your|the|an?)\s+opponent\b/i.test(part.text))continue;
    if(triggerNames.has(name)&&part.kind==='effect'&&!/(?:trigger|conquer\s*:|hold\s*:|hunt\s*[:—–-]|empowered\s*[:—–-]|deathknell)/i.test(part.text))continue;
    if(name==='Empower'&&/^empowered\b/i.test(part.text))continue;
    const evidence=part.text.slice(0,195), conditional=part.kind==='trigger'||/\b(?:if|when|after|may|can|up to)\b/i.test(part.text);
    effectTags.push({name,category:categoryOf[name],evidence,confidence:conditional?'conditional':'text-linked'});break;
   }
  }}
  const keywords=readKeywords(input,text);
  return {effectTags,keywords,unclassified:!text,available:!!text,source:input?.source||'Available card text (unverified)',text};
 }
 function readKeywords(input,text){const declared=Array.isArray(input?.keywords)?input.keywords.map(String):typeof input?.keywords==='string'?input.keywords.split(/[;,]/).map(s=>s.trim()):[];
  const lines=text.split(/\n|[.;]\s+/);const found=[];
  for(const word of KEYWORDS){const escaped=word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),rx=new RegExp('^\\s*(?:\\[)?'+escaped+'(?:\\])?(?=\\s*(?:[:—–•]|\\(|\\d|$))','i');
   if(declared.some(w=>w.toLowerCase()===word.toLowerCase())||lines.some(line=>rx.test(line)))found.push(word);
  }return found;}
 function contextual(result,deck,relationships=[],name=''){
  if(!deck||!name)return [];
  const tags=new Set(result?.effectTags?.map(t=>t.name)||[]),links=relationships.filter(x=>[x.from,x.to].some(v=>String(v||'').toLowerCase()===name.toLowerCase()));const out=[];
  if(tags.has('Conquer Trigger'))out.push({name:'Conquer Specialist',confidence:'inferred',reason:'Explicit Conquer trigger in ability text'});
  if(tags.has('Hold Trigger'))out.push({name:'Hold Specialist',confidence:'inferred',reason:'Explicit Hold trigger in ability text'});
  if(links.some(x=>x.type==='direct'||x.type==='conditional'))out.push({name:'Combo Enabler',confidence:'inferred',reason:'Potential effect-level partner in this deck'});
  if(links.some(x=>x.type==='conflict'))out.push({name:'Anti-Synergy',confidence:'inferred',reason:'Potential interaction conflict; review required'});
  if(tags.has('Damage Prevention')||tags.has('Target Protection')||tags.has('Unit Removal'))out.push({name:'Reactive Tech',confidence:'inferred',reason:'Possible protective or interactive effect'});
  return out;
 }
 const ALL=Object.values(groups).flat();
 return Object.freeze({version:'1.35.2',groups,ALL,KEYWORDS,CONTEXT,classify,readKeywords,contextual,sections});
});

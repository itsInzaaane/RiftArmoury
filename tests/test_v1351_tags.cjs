'use strict';
const assert=require('node:assert/strict');
const Tags=require('../riftbound-tags-v1351.js');
assert.equal(Tags.ALL.length,56,'56 functional tags');
assert.equal(Tags.KEYWORDS.length,28,'28 keyword candidates');
assert.equal(Tags.CONTEXT.length,11,'11 contextual tags');
const names=s=>Tags.classify({text:s}).effectTags.map(x=>x.name);
const cases=[
 ['Draw 1.',['Card Draw']],
 ['Draw 1 card.',['Card Draw']],
 ['Your opponent draws 1 card.',[]],
 ['Your opponent may draw 1 card.',[]],
 ['When you draw a card: gain 1 Energy.',['Energy Gain']],
 ['When you conquer a battlefield: Draw 1.',['Conquer Trigger','Card Draw']],
 ['When you hold a battlefield: Draw 2.',['Hold Trigger','Card Draw']],
 ['When you play a spell: Draw 1.',['Spellcast Payoff','Card Draw']],
 ['On play: You may play a spell from your trash without paying its cost.',['Play From Trash','Cost Reduction']],
 ['Empowered — Draw 1.',['Empowered Payoff','Card Draw']],
 ['Ready a rune.',['Rune Refresh']],
 ['Deal 3 to a unit.',['Direct Damage']],
 ['Deal 3 damage to an enemy.',['Direct Damage']],
 ['You may banish a unit.',['Banish']],
 ['Create a 1/1 Recruit unit token.',['Unit Generation']],
 ['Search your deck for a unit.',['Deck Search']],
 ['Draw a card, then discard a card.',['Card Draw','Self Discard']],
 ['Your opponent discards 1 card.',['Opponent Discard']],
 ['When you discard a card: Gain 1 Power.',['Discard Payoff','Power Gain']],
 ['If you have 1 card in your hand, draw a card.',['Hand Size Condition','Card Draw']],
 ['Recycle 1 rune.',['Rune Recycle']],
 ['Channel an additional rune.',['Rune Channel']],
 ['Reduce its cost by 2.',['Cost Reduction']],
 ['Move a friendly unit to a battlefield.',['Friendly Movement']],
 ['Move an enemy unit to its base.',['Forced Movement']],
 ['Banish a card from the trash.',['Trash Banish']],
 ['Return a spell from your trash to your hand.',['Trash Retrieval']],
 ['When your unit dies, draw a card.',['Death Trigger','Card Draw']],
 ['This unit gets +2 Might.',['Might Buff']],
 ['An enemy unit gets -2 Might.',['Might Debuff']],
 ['Repeat this effect.',['Repeat Effects']],
 ['Grant a friendly unit Shield.',['Keyword Manipulation']],
 ['On play: you may play a spell.',['Spellcast Payoff',false]],
 ['Your opponent must draw 2 cards.',['Card Draw',false]],
 ['When your opponent plays a spell: Draw a card.',['Spellcast Payoff',false]],
 ['When you play a spell: Draw a card.',['Spellcast Payoff',true]],
];
for(const [text,expected] of cases){const got=names(text);for(const value of (typeof expected.at(-1)==='boolean'?expected.slice(0,-2):expected)){if(typeof value==='string')assert.ok(got.includes(value),`${JSON.stringify(text)} should have ${value}, got ${got}`);}
 const [last,yes]=expected.slice(-2);if(typeof yes==='boolean'){if(yes)assert.ok(got.includes(last),text);else assert.ok(!got.includes(last),text+' false positive: '+got);}
 if(expected.length===0)assert.equal(got.length,0,text);
}
const got=Tags.classify({text:'Assault 2\nShield\nReady a rune.'});assert.deepEqual(got.keywords,['Assault','Shield']);
assert.equal(Tags.classify({text:''}).unclassified,true);
assert.equal(Tags.contextual(Tags.classify({text:'When you conquer a battlefield: draw 1.'}),null,[],'Example').length,0);
console.log(`PASS v1.35.1: ${cases.length} matching/negative cases, keyword extraction, all 56 tags present`);

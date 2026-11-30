import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseTransaction } from '../parser.js';
import { dayKey, totals, tallyTotal, validateEntry, warnings } from '../rules.js';

const html = await readFile(new URL('./parser.test.html', import.meta.url), 'utf8');
const caseBlock = html.match(/const tests=\[([\s\S]*?)\n\];/);
assert.ok(caseBlock, 'parser test cases are present');
const cases = Function(`return [${caseBlock[1]}]`)();
// Browser page's two added full-field cases are validated explicitly below.
let parserPassed = 0;
for (const [sentence, type, amount, customer, bank, identifier] of cases) {
  const got = parseTransaction(sentence);
  const ok = got.type === type && got.amount === amount && (!customer || got.customer === customer) && (!bank || got.bank === bank) && (!identifier || got.identifier === identifier);
  assert.ok(ok, `Parser failed: ${sentence}; got ${JSON.stringify(got)}`);
  parserPassed++;
}
const spoken = parseTransaction('Withdrawal five thousand Ramesh SBI fingerprint Aadhaar four eight two one');
assert.equal(spoken.amount, 5000); assert.equal(spoken.identifier, '4821'); assert.equal(spoken.customer, 'Ramesh');
const telugu = parseTransaction('రమేష్ SBI నుంచి ఐదు వేలు విత్‌డ్రా చేయండి ఆధార్ చివరి నాలుగు 4821');
assert.equal(telugu.amount, 5000); assert.equal(telugu.identifier, '4821'); assert.equal(telugu.customer, 'రమేష్');
const spokenAccount = parseTransaction('Savings deposit two thousand Lakshmi SBI account number one two three four five six seven eight nine zero one two');
assert.equal(spokenAccount.amount, 2000); assert.equal(spokenAccount.identifier, '123456789012');

assert.equal(dayKey(new Date(2026,10,28,0,15)), '2026-11-28');
const t=totals([{type:'savings',amount:2000},{type:'withdrawal',amount:5000},{type:'loan',amount:3000}]);
assert.deepEqual(t,{cashOut:5000,cashIn:5000,count:3});
assert.equal(tallyTotal([{type:'savings',amount:2000},{type:'withdrawal',amount:5000}]),7000);
assert.ok(validateEntry({type:'savings',amount:1000,customer:'Ravi',bank:'SBI',identifier:'1234'},{entries:[],settings:{}}).some(x=>x.includes('9–18 digit')));
assert.equal(validateEntry({type:'withdrawal',method:'atm',amount:1000,customer:'Ravi',bank:'SBI',identifier:''},{entries:[],settings:{}}).length,0);
assert.ok(validateEntry({type:'withdrawal',method:'fingerprint',amount:1000,customer:'Ravi',bank:'SBI',identifier:'12345'},{entries:[],settings:{}}).some(x=>x.includes('four Aadhaar')));
assert.equal(validateEntry({type:'savings',amount:1000,customer:'Ravi',bank:'SBI',identifier:'123456789'},{entries:[],settings:{}}).length,0);
const entry={id:'same',type:'withdrawal',method:'fingerprint',amount:1000,customer:'Ravi',bank:'SBI',identifier:'1234',timestamp:new Date().toISOString(),date:new Date().toISOString().slice(0,10),deleted:false};
const settings={atmLimit:10000,fingerLimit:10000,monthlyLimit:20,depositLimit:50000,sharedCount:false};
assert.ok(!warnings(entry,{entries:[entry],settings},'same').some(x=>x.includes('Possible duplicate')));
assert.ok(warnings({...entry,id:'new'},{entries:[entry],settings},'new').some(x=>x.includes('Possible duplicate')));
console.log(`PASS: ${parserPassed + 3} parser cases (including full-field spoken-digit cases) + 9 logic assertions`);

// ---- Guided-flow understanding (English / Telugu / Hindi / mixed) ----
globalThis.window=globalThis.window||{};
const {detect,interpretAmount,cleanName,toEntry,typeKey}=await import('../guide.js');
{
 const eq=(a,b,m)=>assert.deepEqual(a,b,m);
 eq(detect('withdrawal'),{mode:'withdrawal',sub:null});
 eq(detect('deposit'),{mode:'deposit',sub:null});
 eq(detect('విత్‌డ్రా'),{mode:'withdrawal',sub:null},'telugu withdraw');
 eq(detect('డిపాజిట్'),{mode:'deposit',sub:null},'telugu deposit');
 eq(detect('వేలిముద్ర'),{mode:'withdrawal',sub:'fingerprint'},'telugu fingerprint');
 eq(detect('ఏటీఎం కార్డ్'),{mode:'withdrawal',sub:'atm'},'telugu atm');
 eq(detect('సేవింగ్స్'),{mode:'deposit',sub:'savings'},'telugu savings');
 eq(detect('లోన్'),{mode:'deposit',sub:'loan'},'telugu loan');
 eq(detect('ఎస్ బి'),{mode:'deposit',sub:'sb'},'telugu sb');
 eq(detect('निकासी'),{mode:'withdrawal',sub:null},'hindi withdraw');
 eq(detect('जमा'),{mode:'deposit',sub:null},'hindi deposit');
 eq(detect('फिंगरप्रिंट'),{mode:'withdrawal',sub:'fingerprint'},'hindi finger');
 eq(detect('एटीएम कार्ड'),{mode:'withdrawal',sub:'atm'},'hindi atm');
 eq(detect('savings deposit'),{mode:'deposit',sub:'savings'});
 eq(detect('SB deposit'),{mode:'deposit',sub:'sb'});
 eq(detect('hello'),{mode:null,sub:null});
 assert.equal(interpretAmount('5000'),5000);assert.equal(interpretAmount('five thousand'),5000);assert.equal(interpretAmount('ఐదు వేలు'),5000);assert.equal(interpretAmount('blah'),0);
 assert.equal(cleanName('my name is ramesh'),'Ramesh');assert.equal(cleanName('పేరు రమేష్'),'రమేష్');assert.equal(cleanName('123'),'');
 eq(toEntry('withdrawal','atm',3000,'Suresh'),{type:'withdrawal',method:'atm',amount:3000,customer:'Suresh',bank:'',identifier:''});
 assert.equal(typeKey(toEntry('deposit','loan',100,'A')),'loan');
 assert.equal(validateEntry({type:'withdrawal',method:'fingerprint',amount:1000,customer:'Ravi',bank:'',identifier:''},{entries:[],settings:{}}).length,0,'bank and identifier are optional');
 console.log('PASS: guided-flow keyword, amount, name and optional-field checks');
}

// ---- v0.5: digits, identifiers, ATM rule, tally hints ----
{
 const {parseDigits,interpretId,groupDigits}=await import('../guide.js');
 const {tallySuggestions}=await import('../rules.js');
 assert.equal(parseDigits('4 8 2 1'),'4821');assert.equal(parseDigits('నాలుగు ఎనిమిది రెండు ఒకటి'),'4821');
 assert.equal(parseDigits('चार आठ दो एक'),'4821');assert.equal(parseDigits('four eight two one'),'4821');assert.equal(parseDigits('౪౮౨౧'),'4821');assert.equal(parseDigits('४८२१'),'4821');
 assert.deepEqual(interpretId('aadhaar','123456'),{value:'3456',trimmed:true});assert.equal(interpretId('atm','12'),null);
 assert.deepEqual(interpretId('account','123456789012'),{value:'123456789012',trimmed:true});assert.equal(interpretId('account','1234'),null);
 assert.equal(groupDigits('123456789012'),'1234 5678 9012');
 assert.ok(validateEntry({type:'withdrawal',method:'atm',amount:1000,customer:'A',bank:'',identifier:'12345'},{entries:[],settings:{}}).length>0,'ATM identifier must be 4 digits');
 assert.equal(validateEntry({type:'withdrawal',method:'atm',amount:1000,customer:'A',bank:'',identifier:'1234'},{entries:[],settings:{}}).length,0);
 const hint=tallySuggestions([{customer:'A',amount:500,timestamp:'2026-11-29T10:00:00Z'}],8000).join(' ');assert.ok(/MORE than your entries/.test(hint)&&/missing/.test(hint));
 assert.ok(/duplicate/.test(tallySuggestions([{customer:'A',amount:500,timestamp:'2026-11-29T10:00:00Z'}],-500).join(' ')));
 console.log('PASS: digit words (en/te/hi), identifier rules, ATM last-4 rule, tally hints');
}

// ---- v0.6 privacy regression tests: current storage, drafts, held items, audit, migration ----
{
 const mem=new Map();
 globalThis.localStorage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
 globalThis.CustomEvent=class CustomEvent{constructor(type){this.type=type;}};
 globalThis.window={addEventListener(){},dispatchEvent(){}};
 const account='123456789012',heldAccount='555566667777',draftAccount='888899990000',auditAccount='222233334444';
 localStorage.setItem('voicebahi.v2',JSON.stringify({entries:[{id:'e1',type:'savings',identifier:account}],held:[{identifier:heldAccount}],draft:{identifier:draftAccount},audit:[{before:{identifier:auditAccount},after:{identifier:'999988887777'}}]}));
 const storage=await import('../storage.js?privacy=v06');
 const loaded=storage.getState();
 assert.equal(loaded.entries[0].identifier,'9012');assert.equal(loaded.held[0].identifier,'7777');assert.equal(loaded.draft.identifier,'0000');assert.equal(loaded.audit[0].before.identifier,'4444');
 assert.ok(!localStorage.getItem('voicebahi.v2').includes(account),'existing v2 full account data is scrubbed on load');
 storage.updateState(s=>{s.entries.push({id:'e2',identifier:'111122223333'});s.held.push({identifier:'444455556666'});s.draft={identifier:'777788889999'};s.audit.push({before:{identifier:'333344445555'}});});
 const saved=storage.getState(),raw=localStorage.getItem('voicebahi.v2');
 assert.equal(saved.entries[1].identifier,'3333');assert.equal(saved.held[1].identifier,'6666');assert.equal(saved.draft.identifier,'9999');assert.equal(saved.audit[1].before.identifier,'5555');
 for(const full of ['111122223333','444455556666','777788889999','333344445555'])assert.ok(!raw.includes(full),`full identifier ${full} must never persist`);
 localStorage.removeItem('voicebahi.v2');localStorage.setItem('voicebahi.v1',JSON.stringify({entries:[{identifier:'123456789012'}],held:[{identifier:'345678901234'}],draft:{identifier:'456789012345'},audit:[{original:{identifier:'567890123456'}}]}));
 const migrated=storage.loadState();
 assert.equal(migrated.entries[0].identifier,'9012');assert.equal(migrated.held[0].identifier,'1234');assert.equal(migrated.draft.identifier,'2345');assert.equal(migrated.audit[0].original.identifier,'3456');
 assert.ok(!localStorage.getItem('voicebahi.v1'),'legacy key removed after scrubbed migration');
 assert.ok(!localStorage.getItem('voicebahi.v2').includes('123456789012'),'legacy full identifier not copied into v2');
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.ok(!app.includes('data-full=')&&!app.includes('closest(".reveal")'),'history cannot reveal a full identifier');
 const guide=await readFile(new URL('../guide.js',import.meta.url),'utf8');
 assert.ok(guide.includes('lastFourEntry')&&guide.includes('speakPrivateAsync'),'guided review uses last-four display and local-only private speech');
 console.log('PASS: v0.6 privacy — v2/v1 migration, entries, drafts, held items, audit, history and private speech');
}

// ---- v0.7: editing a saved deposit keeps its masked account digits ----
{
 const {validateEntry:v}=await import('../rules.js');
 const dep={type:'savings',method:'',amount:2100,customer:'Lakshmi',bank:'',identifier:'9012'};
 assert.ok(v(dep,{entries:[],settings:{}}).length>0,'a new deposit still needs the full 9-18 digit number');
 assert.equal(v(dep,{entries:[],settings:{}},{keepMasked:true}).length,0,'unchanged masked digits are accepted when editing');
 assert.ok(v({...dep,identifier:'90'},{entries:[],settings:{}},{keepMasked:true}).length>0,'garbage still rejected');
 console.log('PASS: v0.7 deposit edit keeps masked digits');
}

// ---- v0.7.1: a withdrawal turned into a deposit must not keep its 4 Aadhaar digits as an account number ----
// (covered end to end in the browser test; here: rules alone must reject 4 digits without keepMasked)
{
 const {validateEntry:v}=await import('../rules.js');
 assert.ok(v({type:'savings',method:'',amount:100,customer:'A',bank:'',identifier:'4821'},{entries:[],settings:{}}).length>0);
 console.log('PASS: v0.7.1 rule check (browser test covers the full edit path)');
}

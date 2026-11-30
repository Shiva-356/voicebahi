const BANKS = [
 ["SBI",/\b(s\s*b\s*i|ess\s*bee\s*eye|state bank|sbi)\b/i],
 ["HDFC",/\b(hdfc|h d f c)\b/i],["ICICI",/\b(icici|i c i c i)\b/i],["Axis",/\b(axis)\b/i],
 ["Canara",/\b(canara)\b/i],["Union Bank",/\b(union bank|union)\b/i],["Bank of Baroda",/\b(bank of baroda|bob)\b/i],
 ["PNB",/\b(pnb|punjab national)\b/i],["Indian Bank",/\b(indian bank)\b/i],["Andhra Pragathi",/\b(andhra pragathi)\b/i],
 ["Telangana Grameena",/\b(telangana grameena)\b/i]
];
const DIGITS={zero:0,oh:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,shunya:0,ek:1,do:2,teen:3,char:4,paanch:5,panch:5,chhe:6,che:6,saat:7,aath:8,nau:9,
 "शून्य":0,"एक":1,"दो":2,"तीन":3,"चार":4,"पांच":5,"पाँच":5,"छह":6,"सात":7,"आठ":8,"नौ":9,
 "సున్నా":0,"ఒకటి":1,"రెండు":2,"మూడు":3,"నాలుగు":4,"ఐదు":5,"ఆరు":6,"ఏడు":7,"ఎనిమిది":8,"తొమ్మిది":9};
const SMALL={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,
 ek:1,do:2,teen:3,char:4,paanch:5,panch:5,chhe:6,che:6,saat:7,aath:8,nau:9,das:10,gyarah:11,barah:12,terah:13,chaudah:14,pandrah:15,bees:20,tees:30,chaalis:40,pachaas:50,aidu:5,padi:10,
 "एक":1,"दो":2,"तीन":3,"चार":4,"पांच":5,"पाँच":5,"छह":6,"सात":7,"आठ":8,"नौ":9,"दस":10,"बीस":20,"तीस":30,"चालीस":40,"पचास":50,
 "ఒకటి":1,"రెండు":2,"మూడు":3,"నాలుగు":4,"ఐదు":5,"ఆరు":6,"ఏడు":7,"ఎనిమిది":8,"తొమ్మిది":9,"పది":10,"ఇరవై":20,"ముప్పై":30,"నలభై":40,"యాభై":50};
const HUNDRED=new Set(["hundred","sau","सौ","వంద"]),THOUSAND=new Set(["thousand","hazaar","hazar","వేలు","వేల","వేలా","వేలూ","velu","vela","వేలూ","हजार","हज़ार"]),LAKH=new Set(["lakh","lac","లక్ష","लाख"]);
function normalizeDigits(text){
 const keys=Object.keys(DIGITS).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
 const re=new RegExp(`(?:^|[\\s,])(${keys.join("|")})(?=$|[\\s,])`,"giu");
 return text.replace(re,(m,w)=>m.slice(0,m.length-w.length)+DIGITS[w]);
}
function parseWordAmount(text){
 const tokens=text.toLowerCase().replace(/[.,]/g," ").split(/\s+/).filter(Boolean);
 let best=null;
 for(let start=0;start<tokens.length;start++){
   let total=0,current=0,used=0;
   for(let i=start;i<Math.min(tokens.length,start+9);i++){
     const t=tokens[i];
     if(Object.hasOwn(SMALL,t)){current+=SMALL[t];used++;continue;}
     if(HUNDRED.has(t)){current=Math.max(1,current)*100;used++;continue;}
     if(THOUSAND.has(t)){total+=Math.max(1,current)*1000;current=0;used++;continue;}
     if(LAKH.has(t)){total+=Math.max(1,current)*100000;current=0;used++;continue;}
     if(used && ["rupees","rupee","rs","only","రూపాయలు","रुपये"].includes(t)){used++;continue;}
     break;
   }
   const value=total+current;
   if(used>=2&&value>0&&value<=10000000&&(!best||used>best.used))best={value,used};
 }
 return best?best.value:null;
}
function spokenWordPattern(){return Object.keys(DIGITS).sort((a,b)=>b.length-a.length).join("|");}
function parseAmount(text){
 const amountText=text
  .replace(/(?:aadhaar|aadhar|आधार|ఆధార్|last\s*(?:four|4)|చివరి\s*(?:నాలుగు|4))[^,;]*/giu," ")
  .replace(/(?:account(?:\s*(?:number|no))?|a\/c|खाता(?:\s*नंबर)?|ఖాతా(?:\s*నంబర్)?)[^0-9]{0,24}[0-9\s]{6,24}/ig," ");
 const digit=amountText.match(/(?:₹|rs\.?\s*)?\b\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?\b|\b\d{1,9}\b/i);
 if(digit){const n=Number(digit[0].replace(/[^\d.]/g,""));if(Number.isFinite(n)&&n>0)return Math.round(n);}
 return parseWordAmount(amountText);
}
function findBank(text){for(const [name,re] of BANKS)if(re.test(text))return name;return "";}
function extractSpokenDigits(text){
 const words=spokenWordPattern();
 const sequence=new RegExp(`(?:${words})(?:\\s+(?:${words})){3,17}`,'giu');
 const cue=new RegExp(`((?:aadhaar|aadhar|आधार|ఆధార్|last\\s*(?:four|4)|చివరి\\s*(?:నాలుగు|4))[^,;]{0,24}?)(${sequence.source})`,'giu');
 let out=text.replace(cue,(all,prefix,digits)=>prefix+digits.trim().split(/\s+/).map(w=>DIGITS[w.toLowerCase()]??"").join(""));
 return out.replace(new RegExp(`(?:${words})(?:\\s+(?:${words})){7,17}`,'giu'),seqText=>seqText.trim().split(/\s+/).map(w=>DIGITS[w.toLowerCase()]??"").join(""));
}
function cleanCustomer(text){
 let s=text;
 for(const [,re] of BANKS)s=s.replace(re," ");
 s=s.replace(/(?:account(?:\s*(?:number|no))?|a\/c|ఖాతా(?:\s*నంబర్)?|खाता(?:\s*नंबर)?)[^\d]{0,20}[\d\s]{6,24}/ig," ");
 s=s.replace(/(?:aadhaar|aadhar|आधार|ఆధార్|last\s*(?:four|4)|fingerprint|finger|angutha|వేలు|వ్రేలి|atm\s*card|atm|card|withdrawal|withdraw|withdraw|निकासी|निकालना|निकाल|జమ|డిపాజిట్|విత్‌డ్రా|డ్రా|deposit|jama|loan|karz|రుణ|లొన్|savings|saving|పొదుపు|సేవింగ్స్|sb|rupees?|rs\.?|only|please|customer|account|number|नकद|जमा|हज़ार|हजार|రూపాయలు)/giu," ");
 s=s.replace(/\b(?:zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|lakh|paanch|panch|hazaar|hazar|das|ek|do|teen|char|chhe|che|saat|aath|nau|bees|tees|chaalis|pachaas|aidu|padi|velu|vela)\b/giu," ");
 s=s.replace(/(?:शून्य|एक|दो|तीन|चार|पांच|पाँच|छह|सात|आठ|नौ|दस|बीस|तीस|चालीस|पचास|सौ|हजार|हज़ार|लाख|సున్నా|ఒకటి|రెండు|మూడు|నాలుగు|ఐదు|ఆరు|ఏడు|ఎనిమిది|తొమ్మిది|పది|ఇరవై|ముప్పై|నలభై|యాభై|వంద|వేలు|వేల)/g," ");
 s=s.replace(/(?:నుంచి|నుండి|కు|కి|యొక్క|లో|పై|దగ్గర|చివరి|నంబర్లు?|చేయండి|చెయ్యండి|చేయి|చెయ్యి)/g," ");
 s=s.replace(/[0-9₹,]+/g," ").replace(/[.,]/g," ").replace(/\s+/g," ").trim();
 const words=s.split(" ").filter(Boolean);
 return words.length?words.slice(0,2).join(" ").replace(/[^\p{L}\p{M} ]/gu,"").trim():"";
}
function normalizeLocaleDigits(value){return String(value).replace(/[०-९]/g,ch=>String(ch.charCodeAt(0)-0x0966)).replace(/[౦-౯]/g,ch=>String(ch.charCodeAt(0)-0x0C66));}
export function parseTransaction(transcript){
 const raw=String(transcript||"").trim();const text=extractSpokenDigits(normalizeLocaleDigits(raw));const lower=text.toLowerCase();
 const out={type:"",method:"",amount:"",customer:"",identifier:"",bank:"",transcript:raw,confidence:null,missing:[]};
 if(/loan|karz|ऋण|रुण|లొన్|రుణ/i.test(lower))out.type="loan";
 else if(/\bsb\b|ఎస్.?బి/i.test(lower))out.type="sb";
 else if(/savings|saving|పొదుపు|సేవింగ్స్/i.test(lower))out.type="savings";
 else if(/deposit|jama|जमा|జమ|డిపాజిట్/i.test(lower))out.type="savings";
 else if(/withdraw|निकास|निकाल|nikal|విత్.?డ్రా|డ్రా/i.test(lower))out.type="withdrawal";
 if(/atm\s*card|\batm\b|card|एटीएम/i.test(lower))out.method="atm";
 else if(/finger|अंगूठा|अंगुली|అంగుళి|వేలు|వ్రేలి|angutha|vrelu/i.test(lower))out.method="fingerprint";
 if(out.type==="withdrawal"&&!out.method)out.method="fingerprint";
 out.amount=parseAmount(text)??"";
 const aadhaar=lower.match(/(?:last\s*(?:four|4)|aadhaar|aadhar|आधार|ఆధార్)[^0-9]{0,24}(\d{4,})/i);
 if(aadhaar&&aadhaar[1].length>=4)out.identifier=aadhaar[1].slice(-4);
 const account=lower.match(/(?:account(?:\s*(?:number|no))?|a\/c|ఖాతా(?:\s*నంబర్)?|खाता(?:\s*नंबर)?)[^0-9]{0,24}([0-9\s]{9,24})/i);
 if(account)out.identifier=account[1].replace(/\s/g,""); // transient form value; persistence layer stores only the final four
 if(out.method==="atm")out.identifier="";
 out.bank=findBank(text);
 out.customer=cleanCustomer(text);
 if(out.type==="withdrawal"&&out.method==="fingerprint"&&out.identifier.length!==4)out.missing.push("identifier");
 if(out.type!=="withdrawal"&&!out.identifier)out.missing.push("identifier");
 for(const key of ["type","amount","customer","bank"])if(!out[key])out.missing.push(key);
 return out;
}
export function maskAccount(value){const s=String(value||"");return s.length>4?"•".repeat(s.length-4)+s.slice(-4):s;}

export function parseSpokenAmount(text){const r=parseTransaction("withdrawal "+String(text||""));return Number(r.amount)||0;}

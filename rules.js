export const money = n => "₹" + Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits: 0});
// Business dates must follow the device's local timezone (India for the intended demo), not UTC.
export function dayKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
export function monthKey(date = new Date()) { return dayKey(date).slice(0,7); }
export function activeEntries(state, day = dayKey()) { return state.entries.filter(e => !e.deleted && e.date === day); }
export function totals(entries) {
  return entries.reduce((a,e) => {
    const amount = Number(e.amount) || 0;
    if (e.type === "withdrawal") a.cashOut += amount; else a.cashIn += amount;
    a.count++;
    return a;
  }, {cashOut:0,cashIn:0,count:0});
}
export function tallyTotal(entries) { const t=totals(entries); return t.cashIn+t.cashOut; }
export function validateEntry(e, state, opts = {}) {
  const errors=[];
  if (!["withdrawal","savings","sb","loan"].includes(e.type)) errors.push("Choose a transaction type.");
  if (!Number.isSafeInteger(Number(e.amount)) || Number(e.amount) <= 0) errors.push("Enter a valid whole-rupee amount.");
  if (!String(e.customer||"").trim()) errors.push("Enter customer name.");
  if (e.type === "withdrawal" && e.method === "fingerprint" && String(e.identifier||"") && !/^\d{4}$/.test(String(e.identifier||""))) errors.push("Enter exactly the last four Aadhaar digits only.");
  if (e.type === "withdrawal" && e.method === "atm" && String(e.identifier||"") && !/^\d{4}$/.test(String(e.identifier||""))) errors.push("Enter exactly the last four ATM card digits only.");
  if (e.type !== "withdrawal" && !(opts.keepMasked && /^\d{4}$/.test(String(e.identifier||""))) && String(e.identifier||"") && !/^\d{9,18}$/.test(String(e.identifier||""))) errors.push("Enter a 9–18 digit account number.");
  return errors;
}
export function warnings(e,state,editingId=null) {
  const s=state.settings,w=[];
  if(e.type==="withdrawal") {
    const limit=e.method==="atm"?s.atmLimit:s.fingerLimit;
    if(Number(e.amount)>=limit*.8) w.push("Approaching the configured withdrawal limit.");
    const month=monthKey();
    const count=state.entries.filter(x=>!x.deleted&&x.id!==editingId&&x.type==="withdrawal"&&x.customer.toLowerCase()===e.customer.toLowerCase()&&x.date.startsWith(month)&&(s.sharedCount||x.method===e.method)).length;
    if(count>=s.monthlyLimit-1) w.push(`Monthly withdrawal count: ${count+1} of ${s.monthlyLimit}.`);
  } else if(Number(e.amount)>s.depositLimit) w.push("Amount exceeds the configured deposit limit.");
  const dup=state.entries.some(x=>!x.deleted&&x.id!==editingId&&x.amount==e.amount&&x.customer.toLowerCase()===e.customer.toLowerCase()&&x.type===e.type&&Math.abs(Date.now()-new Date(x.timestamp).getTime())<120000);
  if(dup) w.push("Possible duplicate: an identical entry exists within two minutes.");
  return w;
}
export function tallySuggestions(entries,gap) {
  const suggestions=[];
  if(gap>0) suggestions.push(`The company app shows ${money(gap)} MORE than your entries. An entry of about ${money(gap)} may be missing, or an amount was typed too low.`);
  if(gap<0) suggestions.push(`Your entries are ${money(-gap)} MORE than the company app. A duplicate entry, or an amount typed too high, may be the cause.`);
  const match=entries.filter(e=>Number(e.amount)===Math.abs(gap));
  if(gap<0) for(const e of match) suggestions.push(`Check this entry: ${e.customer}, ${money(e.amount)}. It equals the difference.`);
  for(let i=0;i<entries.length;i++) for(let j=i+1;j<entries.length;j++) {
    if(Number(entries[i].amount)===Number(entries[j].amount)&&entries[i].customer===entries[j].customer&&Math.abs(new Date(entries[i].timestamp)-new Date(entries[j].timestamp))<120000) suggestions.push(`Possible duplicate: ${entries[i].customer}, ${money(entries[i].amount)}.`);
  }
  if(gap!==0) suggestions.push("These are hints to help you search, not proof of an error.");
  return [...new Set(suggestions)];
}
export function bankStatus(attempts) {
  const banks={};
  for(const a of attempts) (banks[a.bank.toUpperCase()]??=[]).push(a);
  return Object.entries(banks).map(([bank,list])=>{
    const ordered=[...list].sort((a,b)=>new Date(a.timestamp)-new Date(b.timestamp));
    let streak=0; for(let i=ordered.length-1;i>=0&&ordered[i].status==="failed";i--) streak++;
    return {bank,streak,downEstimate:streak>=3,attempts:ordered.length};
  });
}

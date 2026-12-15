/* Purview Gurukul — scenario quiz.
   Each generator builds one case with fresh numbers and returns
   {q, options, correct, ex, whyNot, cat}. Money is kept to whole dollars so the
   arithmetic can be done in the head. Uses esc()/shuffle()/pick() from the
   app script at call time. */
"use strict";
const SCEN_FAMS=["Payment math","In vs out of network","HMO, PPO, POS, EPO","Primary & secondary (COB)","Medicare & Medicaid","Work & accident claims"];
const $m=n=>"$"+Math.round(n).toLocaleString("en-US");
const rint=(a,b,step)=>{ step=step||1; return a+step*Math.floor(Math.random()*(Math.floor((b-a)/step)+1)); };
/* the "Why not" line for a filler option that only moves the right amount up a little */
const PAD_WHY="This amount does not come from the right steps. Follow the working below.";
function sOpts(correct,wrongs,fmt){
  // keep options distinct; pad with nearby distractors if needed.
  // A wrong option may be [value, why]: the why names the mistake behind it and shows as "Why not" after a miss.
  fmt=fmt||(x=>x); const seen=new Set([fmt(correct)]), out=[], whyNot={};
  wrongs.forEach(w=>{ const pair=Array.isArray(w), f=fmt(pair?w[0]:w); if(!seen.has(f)&&out.length<3){ seen.add(f); out.push(f); if(pair&&w[1]) whyNot[f]=w[1]; } });
  // a number is bumped; a text answer has its first dollar amount bumped (never a filler word)
  let bump=5; while(out.length<3&&bump<=500){ const f=fmt(typeof correct==="number"?correct+bump:String(correct).replace(/\$([\d,]+)/,(m,v)=>$m(+v.replace(/,/g,"")+bump))); if(!seen.has(f)){ seen.add(f); out.push(f); } bump+=5; }
  out.forEach(f=>{ if(!whyNot[f]) whyNot[f]=PAD_WHY; });
  const options=shuffle([fmt(correct)].concat(out));
  return {options:options,correct:options.indexOf(fmt(correct)),whyNot:whyNot};
}
function pmSetup(){ const A=rint(60,400,10), B=A+rint(20,200,10), D=rint(0,Math.max(0,A-30),10), c=pick([10,20,20,20,30,40]); return {A:A,B:B,D:D,c:c}; }
const DOW_M=["January","February","March","April","May","June","July","August","September","October","November","December"];
const SCEN_GEN=[
/* ── payment math (in-network) ── */
{fam:"Payment math",make(){ const s=pmSetup(), rem=s.A-s.D, coins=rem*s.c/100, pat=s.D+coins, ins=rem-coins;
  const o=sOpts(pat,[[s.D+s.A*s.c/100,"This applies coinsurance to the whole allowed amount. Take the deductible off first, then apply coinsurance to what is left."],
    [s.D+(s.B-s.D)*s.c/100,"This uses the billed amount. Cost sharing is always worked out on the allowed amount."],
    [coins,"This is only the coinsurance. The patient also pays the deductible that is still unmet."],
    [s.B-s.A,"This is billed minus allowed. An in-network provider writes that off; the patient never pays it."]],$m);
  return Object.assign(o,{q:"In-network claim. Billed <b>"+$m(s.B)+"</b>, allowed <b>"+$m(s.A)+"</b>. The plan pays "+(100-s.c)+"% / patient "+s.c+"% after the deductible, and <b>"+$m(s.D)+"</b> of the deductible is still unmet. What is the <b>patient's responsibility</b>?",
    ex:"Everything is calculated on the allowed amount, never the billed amount. Allowed "+$m(s.A)+" − deductible "+$m(s.D)+" = "+$m(rem)+". Patient coinsurance "+s.c+"% of "+$m(rem)+" = "+$m(coins)+". Patient = "+$m(s.D)+" + "+$m(coins)+" = "+$m(pat)+". Plan pays "+$m(ins)+". The "+$m(s.B-s.A)+" above the allowed is a contractual adjustment the provider writes off."}); }},
{fam:"Payment math",make(){ const s=pmSetup(), rem=s.A-s.D, coins=rem*s.c/100, ins=rem-coins;
  const o=sOpts(ins,[[s.A*(100-s.c)/100,"This forgets the deductible. The plan pays its share only on what is left after the deductible."],
    [s.B*(100-s.c)/100,"This uses the billed amount. The plan pays on the allowed amount, after the deductible."],
    [rem,"This is allowed minus the deductible, before coinsurance. The patient still pays a coinsurance share of it."],
    [s.A-s.D-s.c,"This takes the coinsurance percent off as dollars. Coinsurance is a percent of what is left, not a dollar amount."]],$m);
  return Object.assign(o,{q:"In-network. Billed "+$m(s.B)+", allowed <b>"+$m(s.A)+"</b>, deductible remaining <b>"+$m(s.D)+"</b>, plan pays "+(100-s.c)+"% after the deductible. How much does the <b>plan pay</b>?",
    ex:"Allowed "+$m(s.A)+" − deductible "+$m(s.D)+" = "+$m(rem)+". Plan share "+(100-s.c)+"% of "+$m(rem)+" = "+$m(ins)+". Patient owes "+$m(s.D)+" + "+$m(coins)+" = "+$m(s.D+coins)+"."}); }},
{fam:"Payment math",make(){ const s=pmSetup(), rem=s.A-s.D, coins=rem*s.c/100, pat=s.D+coins, ins=rem-coins, w=s.B-s.A;
  const o=sOpts(w,[[s.B-ins,"This is billed minus the plan payment. The patient's share is still owed, so it is not written off."],
    [pat,"This is what the patient owes, not the write-off."],
    [0,"An in-network provider must write off the amount above the allowed amount, so the write-off is not zero."]],$m);
  return Object.assign(o,{q:"In-network provider. Billed <b>"+$m(s.B)+"</b>, allowed <b>"+$m(s.A)+"</b>, plan paid "+$m(ins)+", patient owes "+$m(pat)+". What is the <b>contractual adjustment</b> the provider writes off?",
    ex:"Contractual adjustment = billed − allowed = "+$m(s.B)+" − "+$m(s.A)+" = "+$m(w)+". It appears on the remittance as CO-45 and is never billed to the patient. Allowed = plan paid + patient responsibility ("+$m(ins)+" + "+$m(pat)+" = "+$m(s.A)+")."}); }},
{fam:"Payment math",make(){ const A=rint(90,250,10), C=pick([20,25,30,40,50]);
  const o=sOpts("Patient "+$m(C)+"; plan "+$m(A-C),[["Patient "+$m(A-C)+"; plan "+$m(C),"This swaps the two amounts. The patient pays only the flat copay."],
    ["Patient "+$m(C)+"; plan "+$m(A),"The plan does not pay the full allowed amount. It pays the allowed amount minus the copay."],
    ["Patient "+$m(C+A*0.2)+"; plan "+$m(A*0.8-C),"This adds 20% coinsurance. This plan waives coinsurance for office visits, so the patient pays only the copay."],
    ["Patient $0; plan "+$m(A),"This forgets the copay. The patient pays the copay at the visit."]]);
  return Object.assign(o,{q:"In-network office visit, allowed <b>"+$m(A)+"</b>. The plan has a <b>"+$m(C)+" copay</b> for office visits and waives the deductible and coinsurance for them. Who pays what?",
    ex:"A copay is a flat amount collected at the visit. Patient pays the "+$m(C)+" copay; the plan pays the rest of the allowed amount, "+$m(A)+" − "+$m(C)+" = "+$m(A-C)+". Billed charges above the allowed are written off."}); }},
{fam:"Payment math",make(){ const A=rint(60,200,10), D=A+rint(50,400,10), B=A+rint(20,120,10);
  const o=sOpts(A,[[D,"This is all the deductible that is left. On this claim the patient pays toward it only up to the allowed amount."],
    [B,"This uses the billed amount. The deductible is taken from the allowed amount, and the rest is written off."],
    [A*0.2,"This applies coinsurance. The deductible is not met yet, so the whole allowed amount goes to the deductible."]],$m);
  return Object.assign(o,{q:"In-network. Billed "+$m(B)+", allowed <b>"+$m(A)+"</b>. The patient still has <b>"+$m(D)+"</b> of deductible to meet this year. What does the patient owe on this claim?",
    ex:"The deductible is taken from the allowed amount, and it cannot exceed the allowed amount. The whole "+$m(A)+" goes to the deductible, the plan pays $0, the provider writes off "+$m(B-A)+", and the patient's remaining deductible drops to "+$m(D-A)+"."}); }},
{fam:"Payment math",make(){ const s=pmSetup(); const rem=s.A-s.D, coins=rem*s.c/100, P=s.D+coins; const R=Math.max(5,P-rint(5,Math.max(5,P-5),5));
  const o=sOpts(R,[[P,"This is the normal cost sharing. It forgets the out-of-pocket maximum, which stops the patient's share at what is left."],
    [s.A-R,"This is what the plan pays, not the patient."],
    [s.D,"This is only the deductible. The out-of-pocket maximum caps the patient's share at the amount left before the maximum."]],$m);
  return Object.assign(o,{q:"In-network. Allowed <b>"+$m(s.A)+"</b>, deductible remaining "+$m(s.D)+", patient coinsurance "+s.c+"%. The patient has only <b>"+$m(R)+"</b> left before reaching the annual out-of-pocket maximum. What does the patient owe?",
    ex:"Normally the patient would owe "+$m(s.D)+" + "+s.c+"% of "+$m(rem)+" = "+$m(P)+". But cost sharing stops at the out-of-pocket maximum, so the patient pays only the remaining "+$m(R)+" and the plan pays "+$m(s.A-R)+". After this claim the plan pays 100% of allowed amounts for the rest of the year."}); }},
{fam:"Payment math",make(){ const s=pmSetup(), rem=s.A-s.D, coins=rem*s.c/100, pat=s.D+coins, ins=rem-coins, w=s.B-s.A;
  const line=(a,p,i,x)=>"Allowed "+$m(a)+" · patient "+$m(p)+" · plan "+$m(i)+" · write-off "+$m(x);
  const o=sOpts(line(s.A,pat,ins,w),[[line(s.B,pat,ins,w),"This shows the billed amount as the allowed amount. The plan sets a lower allowed amount."],
    [line(s.A,ins,pat,w),"This swaps the patient and plan shares."],
    [line(s.A,pat+w,ins,0),"This bills the patient the amount above allowed. In network, that amount is a write-off."],
    [line(s.A,pat,ins+w,0),"This has the plan pay the amount above allowed. The plan pays only on the allowed amount; the rest is a write-off."]]);
  return Object.assign(o,{q:"Billed <b>"+$m(s.B)+"</b>, allowed <b>"+$m(s.A)+"</b>, in-network, deductible remaining "+$m(s.D)+", patient coinsurance "+s.c+"%. Which EOB breakdown is correct?",
    ex:"Allowed "+$m(s.A)+" splits into patient "+$m(pat)+" ("+$m(s.D)+" deductible + "+$m(coins)+" coinsurance) and plan "+$m(ins)+". Billed − allowed = "+$m(w)+" is the contractual write-off. The allowed amount, not the billed amount, is the base for every split."}); }},
/* ── in vs out of network ── */
{fam:"In vs out of network",make(){ const A=rint(80,300,10), B=A+rint(40,250,10), D=rint(0,A-30,10), c=pick([30,40,50]); const rem=A-D, coins=rem*c/100, inNet=D+coins, total=inNet+(B-A);
  const o=sOpts(total,[[inNet,"This is only the cost sharing. With no contract and no surprise-billing rule, the provider may also bill the amount above allowed."],
    [B-A,"This is only the balance bill. The patient also owes the deductible and coinsurance."],
    [D+B*c/100,"This applies coinsurance to the billed amount and leaves out the balance bill. Coinsurance is on the allowed amount, and the balance bill is added on top."]],$m);
  return Object.assign(o,{q:"<b>Out-of-network</b> (non-participating) provider. Billed <b>"+$m(B)+"</b>, plan's allowed <b>"+$m(A)+"</b>, out-of-network coinsurance "+c+"%, deductible remaining "+$m(D)+". No surprise-billing protection applies. What is the <b>most the patient can be billed</b>?",
    ex:"Cost sharing on the allowed amount: "+$m(D)+" + "+c+"% of "+$m(rem)+" = "+$m(inNet)+". Because there is no contract, the provider may also balance bill the difference between billed and allowed, "+$m(B)+" − "+$m(A)+" = "+$m(B-A)+". Total "+$m(inNet)+" + "+$m(B-A)+" = "+$m(total)+". An in-network provider would have written that "+$m(B-A)+" off."}); }},
{fam:"In vs out of network",make(){ const A=rint(80,300,10), B=A+rint(40,250,10), par=Math.random()<0.5;
  const right=par?"The provider writes it off as a contractual adjustment (CO-45)":"The patient — a non-participating provider may balance bill it, where the law allows";
  const wrong=par?"The patient — the provider may balance bill it":"The provider must write it off as a contractual adjustment";
  const o=sOpts(right,[[wrong,par?"An in-network provider agreed to take the allowed amount as payment in full, so it cannot bill the patient the difference.":"Only an in-network provider has to write it off. A provider with no contract may balance bill, where the law allows."],
    ["The payer pays it as an out-of-network allowance","The payer pays only on its allowed amount. It never pays the amount above it."],
    ["The secondary payer picks it up automatically","No second plan is named here, and a secondary payer does not pay the amount above allowed by itself."]]);
  return Object.assign(o,{q:"Billed <b>"+$m(B)+"</b>, allowed <b>"+$m(A)+"</b>. The provider is <b>"+(par?"in-network (participating)":"out-of-network (non-participating)")+"</b>. Who is responsible for the "+$m(B-A)+" difference?",
    ex:par?"A participating provider's contract makes the allowed amount payment in full. The "+$m(B-A)+" is a contractual adjustment, written off and never billed to the patient.":"With no contract, the allowed amount is only what the plan pays on. The "+$m(B-A)+" can be balance billed to the patient, unless Medicare limits, Medicaid rules or the No Surprises Act apply."}); }},
{fam:"In vs out of network",make(){ const A=rint(400,2000,50), B=A+rint(300,2500,50), c=20;
  const o=sOpts("No — the patient owes only in-network cost sharing ("+c+"% of "+$m(A)+" = "+$m(A*c/100)+"); the "+$m(B-A)+" is settled between the hospital and the plan",[["Yes — the full "+$m(B-A)+" because the hospital is out of network","The No Surprises Act bans balance billing for emergency care, even at an out-of-network hospital."],
    ["Yes, but only half of the "+$m(B-A),"There is no half rule. The No Surprises Act bans any balance bill for emergency care."],
    ["No — the plan must pay the full billed "+$m(B),"The plan does not have to pay the billed amount. The hospital and the plan settle the rest between them."]]);
  return Object.assign(o,{q:"A PPO patient is treated in an <b>out-of-network emergency room</b>. Billed <b>"+$m(B)+"</b>, plan allowed <b>"+$m(A)+"</b>, in-network coinsurance "+c+"%, deductible met. Can the hospital balance bill the patient the difference?",
    ex:"The federal No Surprises Act (2022) bans balance billing for emergency care and for out-of-network providers at in-network facilities. The patient pays what they would have paid in network; the provider and plan resolve the rest through negotiation or arbitration."}); }},
{fam:"In vs out of network",make(){ const A=rint(100,400,10), B=A+rint(40,250,10), c=pick([30,40,50]); const plan=A*(100-c)/100, pat=A*c/100;
  const o=sOpts(plan,[[B*(100-c)/100,"This uses the billed amount. The plan pays only on its allowed amount, even out of network."],
    [A,"This forgets the coinsurance. Out of network the patient still pays "+c+"% of the allowed amount."],
    [pat,"This is the patient's "+c+"% coinsurance, not what the plan pays."]],$m);
  return Object.assign(o,{q:"<b>Out-of-network</b> provider. Billed <b>"+$m(B)+"</b>, plan allowed <b>"+$m(A)+"</b>, deductible met, out-of-network coinsurance "+c+"%. How much does the <b>plan pay</b>?",
    ex:"Out of network the plan still pays only on its own allowed amount. Plan pays "+(100-c)+"% of "+$m(A)+" = "+$m(plan)+". The patient owes "+c+"% = "+$m(pat)+", and with no contract the provider may also bill the "+$m(B-A)+" above the allowed amount."}); }},
{fam:"In vs out of network",make(){ const A=rint(400,1500,50), B=A+rint(300,2000,50), pat=A*0.2;
  const o=sOpts("Only the in-network cost sharing: 20% of "+$m(A)+" = "+$m(pat),[["The full billed "+$m(B),"The No Surprises Act protects the patient here. They owe only what they would pay in network."],
    [$m(pat)+" plus the "+$m(B-A)+" above the allowed amount","Balance billing is banned when an out-of-network doctor works at an in-network hospital and the patient did not choose them."],
    ["$0; the hospital pays the anesthesiologist","The patient still owes the normal in-network cost sharing. Only the balance bill is banned."]]);
  return Object.assign(o,{q:"A patient has surgery at an <b>in-network hospital</b>. The anesthesiologist is <b>out of network</b>, and the patient did not choose them. Billed <b>"+$m(B)+"</b>, plan allowed <b>"+$m(A)+"</b>, in-network coinsurance 20%, deductible met. What can the anesthesiologist bill the patient?",
    ex:"The No Surprises Act covers out-of-network doctors at in-network hospitals when the patient did not choose them. The patient pays only in-network cost sharing, 20% of "+$m(A)+" = "+$m(pat)+". The "+$m(B-A)+" above the allowed amount is settled between the doctor and the plan."}); }},
/* ── plan types ── */
{fam:"HMO, PPO, POS, EPO",make(){ const o=sOpts("Denied — an HMO requires a PCP referral; request a retro referral from the PCP, otherwise the balance follows the plan's rules",[["Paid at the in-network rate — referrals are only needed for surgery","An HMO needs a PCP referral for specialist visits, not only for surgery."],
    ["Paid at the out-of-network rate","The dermatologist is in network, and an HMO has no out-of-network benefit anyway. Without a referral the claim denies."],
    ["Denied for timely filing","Nothing says the claim was filed late. The problem is the missing referral."]]);
  return Object.assign(o,{q:"An <b>HMO</b> member books directly with an in-network dermatologist. No referral is on file. How does the claim adjudicate?",ex:"HMO plans gate specialist care through the primary care physician. Without a referral the specialist claim denies. Eligibility verification should have caught the plan type and the referral requirement before the visit."}); }},
{fam:"HMO, PPO, POS, EPO",make(){ const A=rint(100,400,10), B=A+rint(50,300,10), c=pick([30,40]); const plan=A*(100-c)/100, pat=A*c/100;
  const o=sOpts("Covered at the out-of-network level: plan pays "+$m(plan)+", patient owes "+$m(pat)+" plus up to "+$m(B-A)+" balance bill",[["Not covered — PPO plans are in-network only","PPO plans do cover out-of-network care, at a lower benefit level."],
    ["Plan pays the full "+$m(A)+"; patient owes nothing","Out-of-network care still has cost sharing. The patient owes the coinsurance."],
    ["Patient owes only "+$m(pat)+"; the "+$m(B-A)+" is written off","Only an in-network provider must write off the amount above allowed. This provider has no contract, so it may balance bill."]]);
  return Object.assign(o,{q:"A <b>PPO</b> member sees an <b>out-of-network</b> orthopaedist. Billed "+$m(B)+", plan allowed "+$m(A)+", out-of-network coinsurance "+c+"%, deductible met. What happens?",ex:"PPOs cover out-of-network care at a lower benefit level. The plan pays "+(100-c)+"% of its allowed "+$m(A)+" = "+$m(plan)+"; the patient owes "+c+"% = "+$m(pat)+", and because the provider has no contract it may balance bill the remaining "+$m(B-A)+"."}); }},
{fam:"HMO, PPO, POS, EPO",make(){ const o=sOpts("Not covered — HMOs have no out-of-network benefit for non-emergency care; the patient is responsible if they were told in advance",[["Covered at 50%","An HMO has no out-of-network benefit for routine care, so there is no part payment."],
    ["Covered in full after the deductible","An HMO does not pay out-of-network providers for care that is not an emergency."],
    ["Covered if the provider sends records","Records do not change the plan rules. Routine out-of-network care is not covered by an HMO."]]);
  return Object.assign(o,{q:"An <b>HMO</b> member chooses an out-of-network physical therapist for routine therapy. How is the claim handled?",ex:"HMO plans pay only in-network providers, except for emergencies. Non-emergency out-of-network care is the patient's responsibility, so the office should tell the patient before the first visit and get a signed acknowledgment."}); }},
{fam:"HMO, PPO, POS, EPO",make(){ const o=sOpts("Paid — EPOs do not require referrals, but the provider must be in network",[["Denied — referral required","EPO plans do not need referrals."],
    ["Paid at the out-of-network rate","The cardiologist is in network, so the in-network benefit applies."],
    ["Pended for a PCP assignment","EPO plans do not need a PCP, so nothing waits on one."]]);
  return Object.assign(o,{q:"An <b>EPO</b> member sees an in-network cardiologist without a referral. Result?",ex:"EPO = Exclusive Provider Organization: no PCP or referral requirement like a PPO, but no out-of-network coverage like an HMO. In-network without a referral is fine."}); }},
{fam:"HMO, PPO, POS, EPO",make(){ const o=sOpts("Covered at the plan's out-of-network level, with higher cost sharing than in network",[["Not covered — POS plans are in-network only","POS plans do cover out-of-network care, at a higher cost to the patient."],
    ["Covered at the in-network level because a referral exists","A referral does not make an out-of-network centre in network. The out-of-network level applies."],
    ["Denied — POS plans never cover imaging","POS plans cover imaging. Only the benefit level changes out of network."]]);
  return Object.assign(o,{q:"A <b>POS</b> member gets a PCP referral and has a knee MRI at an out-of-network imaging centre. Coverage?",ex:"Point-of-Service plans require a PCP and referrals like an HMO, but cover out-of-network care like a PPO, at a higher deductible or coinsurance."}); }},
{fam:"HMO, PPO, POS, EPO",make(){ const o=sOpts("Usually the provider — a contracted provider that skipped a required authorization cannot bill the patient; appeal with medical necessity or request a retro-authorization",[["The patient, always","An in-network provider that skipped a required authorization usually cannot bill the patient for it."],
    ["The payer must still pay the claim","Without the required authorization the payer may deny. It pays only if a retro-authorization or appeal succeeds."],
    ["Medicare, as payer of last resort","Medicare is not part of this case, and Medicaid, not Medicare, is the payer of last resort."]]);
  return Object.assign(o,{q:"A PPO patient has an MRI at an in-network imaging centre. The plan requires <b>prior authorization</b> for MRIs and none was obtained. The claim denies CO-197. Who bears the cost?",ex:"Most contracts make authorization the provider's duty; the denial is a contractual write-off unless a retro-auth or appeal succeeds. Prior authorization applies to any plan type, not only HMOs."}); }},
{fam:"HMO, PPO, POS, EPO",make(){ const o=sOpts("Paid — routine OB/GYN care is exempt from the HMO referral requirement",[["Denied — no referral","Routine OB/GYN care does not need a referral, even on an HMO plan."],
    ["Paid at the out-of-network level","The OB/GYN is in network, so the in-network level applies."],
    ["Pended until the PCP confirms","No PCP sign-off is needed for routine OB/GYN care."]]);
  return Object.assign(o,{q:"An <b>HMO</b> member sees an in-network OB/GYN for an annual well-woman visit with no referral. Result?",ex:"Federal rules let women see an in-network OB/GYN for routine care (Pap tests, well-woman visits, obstetric care) without a referral, even on HMO plans."}); }},
{fam:"HMO, PPO, POS, EPO",make(){ const rows={HMO:["Yes","Yes","Emergencies only"],PPO:["No","No","Yes"],POS:["Yes","Yes","Yes"],EPO:["No","No","Emergencies only"]}; const t=pick(Object.keys(rows)); const r=rows[t];
  const fmt=x=>"PCP "+x[0]+" · referrals "+x[1]+" · out-of-network "+x[2], an=k=>(/^[AEIOU]/.test(k)?"an ":"a ")+k;
  const others=Object.keys(rows).filter(k=>k!==t).map(k=>[fmt(rows[k]),"This is the rule set for "+an(k)+" plan, not "+an(t)+" plan."]);
  const o=sOpts(fmt(r),others);
  return Object.assign(o,{q:"Which rule set describes a <b>"+t+"</b> plan? (PCP required · referrals required · out-of-network coverage)",ex:"HMO: PCP yes, referrals yes, OON emergencies only. PPO: no, no, yes. POS: yes, yes, yes (at higher cost). EPO: no, no, emergencies only."}); }},
/* ── COB ── */
{fam:"Primary & secondary (COB)",make(){ let m1=rint(1,12), m2=rint(1,12); while(m2===m1) m2=rint(1,12); const d1=rint(1,28), d2=rint(1,28), y1=rint(1978,1992), y2=rint(1978,1992);
  const momFirst=(m1<m2); const mom="Mother (born "+DOW_M[m1-1]+" "+d1+", "+y1+")", dad="Father (born "+DOW_M[m2-1]+" "+d2+", "+y2+")";
  const o=sOpts(momFirst?"Mother's plan":"Father's plan",[[momFirst?"Father's plan":"Mother's plan","This parent's birthday comes later in the year. The birthday rule picks the parent whose birthday comes first."],
    ["The older parent's plan","Age does not matter. Only the month and day of birth count."],
    ["Whichever plan the parents choose","Parents cannot choose. The birthday rule decides which plan is primary."]]);
  return Object.assign(o,{q:"A child is covered by both parents' employer plans. "+mom+". "+dad+". Which plan is <b>primary</b> for the child?",ex:"Birthday rule: the parent whose birthday (month and day) comes first in the calendar year is primary. "+(momFirst?DOW_M[m1-1]:DOW_M[m2-1])+" comes before "+(momFirst?DOW_M[m2-1]:DOW_M[m1-1])+". The year of birth and who is older do not matter."}); }},
{fam:"Primary & secondary (COB)",make(){ const y1=rint(2008,2016), y2=y1+rint(1,6); const m=rint(1,12), d=rint(1,28);
  const o=sOpts("The mother's plan — it has covered its parent longer (since "+y1+")",[["The father's plan — it is newer","When birthdays match, the plan that has covered its parent longer pays first, not the newer one."],
    ["The older parent's plan","Age does not matter. When birthdays match, the plan that has covered its parent longer is primary."],
    ["Both plans pay 50%","Plans do not split a claim. One plan is primary and the other is secondary."]]);
  return Object.assign(o,{q:"Both parents were born on "+DOW_M[m-1]+" "+d+" (different years). The mother's plan has covered her since "+y1+", the father's plan since "+y2+". Which is primary for their child?",ex:"When parents share a birthday, the plan that has covered a parent for the longer time is primary."}); }},
{fam:"Primary & secondary (COB)",make(){ const o=sOpts("Plan A — the plan that covers the patient as the subscriber (employee) is primary",[["Plan B — dependent coverage pays first","It is the other way round. The plan that covers the patient as the employee pays first."],
    ["Whichever plan has the lower deductible","The deductible does not decide the order. The plan that covers the patient as the employee pays first."],
    ["The plan that received the claim first","The order the claims arrive does not decide who is primary. The COB rules do."]]);
  return Object.assign(o,{q:"The patient is the <b>employee/subscriber</b> on Plan A and a <b>dependent</b> on a spouse's Plan B. Which plan is primary for the patient?",ex:"COB rule: your own employer coverage is primary over coverage you hold as someone's dependent. Bill Plan A first and send Plan B the claim with Plan A's EOB."}); }},
{fam:"Primary & secondary (COB)",make(){
  // Both plans allow the same amount. The primary applies its deductible and 20% coinsurance; the secondary has met its deductible.
  const A=rint(150,500,50), D1=pick([0,0,50,100]), c2=pick([10,20,20,30]);
  const left=D1+(A-D1)*0.2, P1=A-left, alone=A*(100-c2)/100;
  const std=Math.min(left,alone), nondup=Math.max(0,alone-P1), mob=left*(100-c2)/100;
  const method=pick(["standard","nondup","mob"]), pay=method==="standard"?std:method==="nondup"?nondup:mob;
  const name={standard:"standard COB",nondup:"non-duplication of benefits",mob:"maintenance of benefits"}[method];
  const also=" This secondary uses "+name+".";
  const o=sOpts(pay,[[std,"This is the standard COB amount."+also],[nondup,"This is the non-duplication amount."+also],[mob,"This is the maintenance of benefits amount."+also],
    [left,"This is all that the primary left. The secondary's own rule can make it pay less."],
    [alone,"This is what the secondary would pay as the only plan. It must take the primary payment into account."]],$m);
  const why=method==="standard"?"Standard COB: the secondary pays what the primary left ("+$m(left)+"), but never more than it would have paid alone ("+(100-c2)+"% of "+$m(A)+" = "+$m(alone)+"). The smaller is "+$m(std)+"."
    :method==="nondup"?"Non-duplication: what the secondary would have paid alone ("+(100-c2)+"% of "+$m(A)+" = "+$m(alone)+") minus what the primary paid ("+$m(P1)+") = "+(alone-P1>0?$m(alone-P1):"nothing")+". It never pays less than $0, so it pays "+$m(nondup)+"."
    :"Maintenance of benefits: the allowed amount minus the primary payment leaves "+$m(left)+"; the secondary applies its own "+(100-c2)+"% and pays "+$m(mob)+".";
  return Object.assign(o,{q:"Both plans allow <b>"+$m(A)+"</b>. The primary applies "+(D1?$m(D1)+" of deductible and ":"")+"20% coinsurance, so it pays <b>"+$m(P1)+"</b> and leaves <b>"+$m(left)+"</b>. The secondary’s deductible is met and, as the only plan, it would pay "+(100-c2)+"%. It coordinates by <b>"+name+"</b>. How much does the <b>secondary</b> pay?",
    ex:why+" The patient owes "+$m(left-pay)+". Same claim under the other rules: standard COB "+$m(std)+", non-duplication "+$m(nondup)+", maintenance of benefits "+$m(mob)+"."}); }},
{fam:"Primary & secondary (COB)",make(){ const o=sOpts("Resubmit the secondary claim with the primary's EOB/remittance attached (or the primary's payment data in the 837)",[["Appeal with medical records","Medical need is not in question. The payer needs the primary payer's payment details."],
    ["Bill the patient the full balance","The secondary has not processed the claim yet, so the balance is not the patient's."],
    ["Resubmit to the primary","The primary has already paid. The secondary needs the primary's EOB."]]);
  return Object.assign(o,{q:"A secondary claim returns with remark <b>MA04: secondary payment cannot be considered without the identity and payment information of the primary payer</b>. What is the fix?",ex:"Secondary payers adjudicate from the primary's adjudication. Send the primary EOB (or the COB segments of the electronic claim) showing allowed, paid and patient responsibility."}); }},
{fam:"Primary & secondary (COB)",make(){ const o=sOpts("Aetna is primary; Medicaid pays last, and the patient cannot be balance billed",[["Medicaid is primary because it is government coverage","Medicaid always pays last, after any other coverage."],
    ["Both pay 50%","Plans do not split a claim. Aetna pays first and Medicaid pays last."],
    ["Medicaid only, since the patient qualifies for it","Other coverage must be billed first. Medicaid pays only what is left."]]);
  return Object.assign(o,{q:"A patient has <b>Aetna</b> through their employer and also <b>Medicaid</b>. How do you bill?",ex:"Medicaid is always the payer of last resort. Bill Aetna first, then Medicaid with the Aetna EOB. Medicaid patients may not be balance billed."}); }},
{fam:"Primary & secondary (COB)",make(){ const o=sOpts("Medicare is primary; TRICARE For Life pays second",[["TRICARE For Life is primary","TRICARE For Life pays after Medicare. It wraps around Medicare."],
    ["Medicare only — TRICARE does not cover retirees","TRICARE For Life is made for retirees 65 and over who have Medicare."],
    ["The patient chooses","The patient cannot choose. Medicare pays first by rule."]]);
  return Object.assign(o,{q:"A 72-year-old military retiree has <b>Medicare Parts A and B</b> and <b>TRICARE For Life</b>. Order of payment?",ex:"TRICARE For Life is the Medicare wraparound for retirees 65 and over: Medicare pays first, TFL pays the remaining cost sharing. If Medicare benefits are exhausted, TFL becomes primary."}); }},
/* ── Medicare & Medicaid ── */
{fam:"Medicare & Medicaid",make(){ const A=rint(60,400,5)*1; const AA=Math.round(A/5)*5; const mc=AA*0.8, pt=AA*0.2;
  const o=sOpts("Medicare "+$m(mc)+"; patient "+$m(pt),[["Medicare "+$m(AA)+"; patient $0","Medicare pays 80%, not 100%. The patient owes the 20% coinsurance."],
    ["Medicare "+$m(pt)+"; patient "+$m(mc),"This swaps the two shares. Medicare pays 80% and the patient 20%."],
    ["Medicare "+$m(mc)+"; patient "+$m(pt+20),"This adds a $20 copay. Part B has a 20% coinsurance, with no copay on top."]]);
  return Object.assign(o,{q:"Medicare <b>Part B</b> patient, no secondary coverage, Part B deductible already met. Medicare fee schedule allowed <b>"+$m(AA)+"</b>. Who pays what?",ex:"Part B pays 80% of the fee schedule amount after the deductible: 80% of "+$m(AA)+" = "+$m(mc)+". The patient owes the 20% coinsurance, "+$m(pt)+". A participating provider writes off anything billed above "+$m(AA)+"."}); }},
{fam:"Medicare & Medicaid",make(){ const A=rint(150,500,5)+3, D=pick([283,183,83,53]); /* A and every D end in 3 or 8, so A-D and its 20% are whole dollars */ const rem=Math.max(0,A-D), mc=rem*0.8, pt=Math.min(A,D)+rem*0.2;
  // the deductible can never take more than the allowed amount, and no option is above the allowed amount
  const o=sOpts(pt,(rem?[[A*0.2,"This forgets the deductible. The patient pays the deductible first, then 20% of what is left."],
      [D,"This is only the deductible. The patient also owes 20% of what is left after it."],
      [A*0.2+D,"This takes 20% of the whole allowed amount. Take the deductible off first, then take 20% of what is left."],
      [rem*0.2,"This is only the 20% coinsurance. The patient also pays the deductible."],
      [A,"This is the whole allowed amount. Medicare pays 80% of what is left after the deductible."]]
    :[[A*0.2,"This applies coinsurance. The deductible is not met, so the whole allowed amount goes to it."],
      [A*0.8,"This is the 80% Medicare pays once the deductible is met. Here the deductible takes all of the allowed amount."],
      [0,"The deductible is not met yet, so the patient pays the allowed amount toward it."]]).filter(w=>w[0]<=A),$m);
  return Object.assign(o,{q:"Medicare Part B allowed <b>"+$m(A)+"</b>. The patient still has <b>"+$m(D)+"</b> of the 2026 Part B deductible ($283) to meet and has no Medigap. What does the patient owe?",ex:rem?"Deductible first: "+$m(D)+". Remaining "+$m(A)+" − "+$m(D)+" = "+$m(rem)+". Medicare pays 80% = "+$m(mc)+"; the patient owes 20% = "+$m(rem*0.2)+". Total patient = "+$m(D)+" + "+$m(rem*0.2)+" = "+$m(pt)+"."
    :"Deductible first, and it can never take more than the allowed amount. The allowed "+$m(A)+" is not more than the "+$m(D)+" deductible left, so all of it goes to the deductible: Medicare pays $0 and the patient owes "+$m(pt)+". The deductible still left drops to "+$m(D-A)+"."}); }},
{fam:"Medicare & Medicaid",make(){ const A=rint(60,400,5); const o=sOpts(0,[[A*0.2,"This is the 20% coinsurance. Medigap Plan G pays it, so the patient owes nothing."],
    [A*0.8,"This is what Medicare pays, not the patient."],
    [20,"This is a copay. Part B uses coinsurance, and Plan G pays it."]],$m);
  return Object.assign(o,{q:"Medicare Part B allowed <b>"+$m(A)+"</b>, deductible met. The patient has a <b>Medigap Plan G</b> policy. What does the <b>patient</b> owe?",ex:"Medicare pays 80% ("+$m(A*0.8)+"). The claim crosses over automatically to the Medigap plan, which pays the 20% coinsurance ("+$m(A*0.2)+"). Patient owes $0. Medigap exists to cover Original Medicare's cost sharing."}); }},
{fam:"Medicare & Medicaid",make(){ const n=pick([12,18,45,120,350]); const big=n>=20;
  const o=sOpts(big?"The employer group health plan is primary; Medicare is secondary":"Medicare is primary; the employer plan is secondary",[[big?"Medicare is primary; the employer plan is secondary":"The employer plan is primary; Medicare is secondary",big?"The employer has 20 or more employees, so the group plan pays first.":"The employer has fewer than 20 employees, so Medicare pays first."],
    ["Medicare only — working people cannot use employer coverage","Working people can keep employer coverage. The rules only set who pays first."],
    ["The patient chooses each year","The patient cannot choose. Medicare rules set the order."]]);
  return Object.assign(o,{q:"A 68-year-old is <b>still working</b> and covered by the employer's group health plan. The employer has <b>"+n+" employees</b>. The patient also has Medicare. Who is primary?",ex:"Medicare Secondary Payer rule for age: when the beneficiary (or spouse) is actively employed and the employer has <b>20 or more</b> employees, the group plan is primary. With fewer than 20 employees, or retiree coverage, Medicare is primary. This employer has "+n+" employees, so "+(big?"the group plan":"Medicare")+" pays first."}); }},
{fam:"Medicare & Medicaid",make(){ const n=pick([40,80,99,100,250,1200]); const big=n>=100; const via=pick(["her own","her husband’s"]);
  const o=sOpts(big?"The employer plan is primary; Medicare is secondary":"Medicare is primary; the employer plan is secondary",[[big?"Medicare is primary; the employer plan is secondary":"The employer plan is primary; Medicare is secondary",big?"The employer has 100 or more employees, so the employer plan pays first.":"For disability, the employer needs 100 or more employees to pay first. This one has fewer, so Medicare pays first."],
    ["Medicare only; disabled people cannot use employer coverage","People with disability Medicare can keep employer coverage. The rules only set who pays first."],
    ["The plan with the lower deductible","The deductible does not decide the order. Employer size and current work do."]]);
  return Object.assign(o,{q:"A <b>58-year-old on Social Security disability</b> has Medicare and is covered through "+via+" <b>current</b> employer’s plan. The employer has <b>"+n+" employees</b>. Who pays first?",ex:"For disability-based Medicare the group plan is primary only when it comes through current employment and the employer has <b>100 or more</b> employees (a large group health plan). This employer has "+n+", so "+(big?"the employer plan":"Medicare")+" pays first."}); }},
{fam:"Medicare & Medicaid",make(){ const m=pick([3,12,24,29,30,31,36,48]); const inWin=m<=30; const n=pick([6,15,60,900]);
  const o=sOpts(inWin?"The group health plan is primary for the whole 30-month coordination period":"Medicare is primary; the coordination period has ended",[[inWin?"Medicare is primary; the coordination period has ended":"The group health plan is primary for the whole 30-month coordination period",inWin?"Month "+m+" is still inside the 30-month period, so the group plan pays first.":"The 30-month period has ended, so Medicare now pays first."],
    ["Medicare, because the employer has "+n+" employees","For ESRD, employer size does not matter. Only the 30-month period does."],
    ["The dialysis provider chooses","The provider cannot choose. The 30-month rule sets the order."]]);
  return Object.assign(o,{q:"A patient has Medicare <b>because of ESRD</b> and a group health plan through an employer with <b>"+n+" employees</b>. This is <b>month "+m+"</b> of ESRD-based Medicare entitlement. Who pays first?",ex:"ESRD ignores employer size and employment status: the group plan pays first for 30 months, Medicare from month 31. Month "+m+" is "+(inWin?"inside":"after")+" the window."}); }},
{fam:"Medicare & Medicaid",make(){ const kind=pick([["COBRA from a former employer of 400 people",false],["a retiree plan from a 2,000-employee company",false],["a spouse’s current employer plan at a 150-employee firm",true],["a spouse’s current employer plan at a 15-employee firm",false],["a Medigap policy",false]]);
  const o=sOpts(kind[1]?"The other plan is primary; Medicare is secondary":"Medicare is primary; the other plan is secondary",[[kind[1]?"Medicare is primary; the other plan is secondary":"The other plan is primary; Medicare is secondary",kind[1]?"A spouse's current job at an employer with 20 or more employees pays before Medicare.":"Only a plan through current work at an employer with 20 or more employees pays before Medicare. This one pays after Medicare."],
    ["Both pay half of the allowed amount","Plans do not split a claim. One pays first and the other second."],
    ["Medicaid","Medicaid is not part of this case, and it always pays last."]]);
  return Object.assign(o,{q:"A <b>68-year-old</b> has Medicare and "+kind[0]+". Who pays first?",ex:"Only a group plan through <b>current employment</b> at an employer with 20 or more employees comes before Medicare for someone 65 or over. COBRA, retiree plans, small-employer plans and Medigap all pay after Medicare."}); }},
{fam:"Medicare & Medicaid",make(){ const plan=pick(["Humana Medicare Advantage PPO","Aetna Medicare HMO","UnitedHealthcare Medicare Advantage"]);
  const o=sOpts("To "+plan.split(" ")[0]+" — a Medicare Advantage plan replaces Original Medicare; Medicare itself will deny the claim",[["To the Medicare Administrative Contractor","The MAC handles Original Medicare. A Medicare Advantage member's claims go to the plan."],
    ["To Medicare first, then "+plan.split(" ")[0]+" as secondary","A Medicare Advantage plan replaces Original Medicare. It is not a secondary plan."],
    ["To Medicaid","Nothing shows Medicaid coverage. The claim goes to the Medicare Advantage plan."]]);
  return Object.assign(o,{q:"The patient's card reads <b>"+plan+"</b>. Where does the claim go?",ex:"Part C plans administer the member's Medicare benefits. Bill the plan at its payer ID; Original Medicare rejects claims for members enrolled in Medicare Advantage."}); }},
{fam:"Medicare & Medicaid",make(){ const A=rint(50,300,10), B=A+rint(30,200,10);
  const o=sOpts("No — balance billing Medicaid patients is prohibited; the "+$m(B-A)+" is written off",[["Yes — any provider can bill the difference","A provider that accepts Medicaid must take its payment as payment in full."],
    ["Yes, if the patient signs a waiver","A waiver does not allow balance billing a Medicaid patient."],
    ["Only half of it","There is no half rule. None of the difference can be billed."]]);
  return Object.assign(o,{q:"<b>Medicaid</b> patient. Billed <b>"+$m(B)+"</b>, Medicaid allowed and paid <b>"+$m(A)+"</b>. Can the provider bill the patient the remaining "+$m(B-A)+"?",ex:"Providers who accept Medicaid must accept its payment as payment in full. The difference is a write-off; billing the patient violates the Medicaid participation agreement."}); }},
{fam:"Medicare & Medicaid",make(){ const A=rint(60,400,5);
  const o=sOpts("No — bill Medicaid as secondary; QMB patients cannot be billed any Medicare cost sharing",[["Yes — the 20% is always the patient's","QMB patients are protected from all Medicare cost sharing, including the 20%."],
    ["Yes, after three statements","Statements do not change the rule. A QMB patient is never billed Medicare cost sharing."],
    ["Only if Medicaid denies","Even if Medicaid pays nothing, the rest is written off, never billed to a QMB patient."]]);
  return Object.assign(o,{q:"A dual-eligible patient (Medicare + Medicaid, QMB). Medicare allowed <b>"+$m(A)+"</b> and paid <b>"+$m(A*0.8)+"</b>. Can you bill the patient the remaining "+$m(A*0.2)+"?",ex:"Qualified Medicare Beneficiaries are protected from all Medicare deductibles, coinsurance and copays. Submit the claim to Medicaid as secondary; whatever Medicaid does not pay is written off, never billed to the patient."}); }},
/* ── work & accident ── */
{fam:"Work & accident claims",make(){ const o=sOpts("Workers' compensation pays in full; the patient owes nothing; the claim needs the date of injury and the WC claim number",[["BCBS is primary; workers' comp pays the copay","For a work injury, workers' comp is primary, not the health plan."],
    ["The patient pays the deductible, workers' comp pays the rest","Workers' comp has no patient cost sharing. The patient owes nothing."],
    ["Medicare, because it was an injury","An injury alone does not make Medicare pay. Workers' comp pays for work injuries first."]]);
  return Object.assign(o,{q:"An employee hurts their back <b>lifting at work</b>. They also have employer BCBS coverage. Who pays, and what does the patient owe?",ex:"Work-related injury: the employer's workers' compensation carrier is primary and pays in full with no patient cost sharing. The health plan is billed only for care unrelated to the injury. Complete box 10a and box 14 (date of injury)."}); }},
{fam:"Work & accident claims",make(){ const o=sOpts("Auto no-fault / PIP coverage is primary up to its limit; UnitedHealthcare is secondary",[["UnitedHealthcare is primary because it is health insurance","For a car accident, the auto no-fault coverage pays first. The health plan is secondary."],
    ["The patient pays and claims from the auto insurer","The provider bills the auto carrier directly. The patient does not pay first."],
    ["The other driver's insurer pays first","With PIP, the patient's own auto coverage pays first, whoever caused the accident."]]);
  return Object.assign(o,{q:"A patient is injured in a <b>car accident</b>. They have UnitedHealthcare through work and personal injury protection (PIP) on their auto policy. Order of payment?",ex:"Accident-related care goes first to the liability or no-fault carrier. The health plan is secondary and may deny with 'other payer responsible' until the auto claim is exhausted or denied. Document the date of accident, carrier, claim number and adjuster."}); }},
{fam:"Work & accident claims",make(){ const o=sOpts("The store's liability insurer is primary; Medicare may pay conditionally and recovers from the settlement",[["Medicare is primary because the patient is 70","Age does not make Medicare primary here. Liability insurance pays first for the accident."],
    ["Medicaid pays first","Medicaid always pays last, and nothing shows this patient has it."],
    ["The patient must pay until the lawsuit ends","The patient does not have to wait. Medicare can pay for now and get paid back from the settlement."]]);
  return Object.assign(o,{q:"A 70-year-old Medicare patient <b>slips in a store</b> and the store's liability insurer accepts responsibility. Who pays the ER claim?",ex:"Under Medicare Secondary Payer rules, liability insurance is primary for accident-related care. Medicare can make a conditional payment so care is not delayed, then recovers it from the settlement. The case must be reported to Medicare."}); }},
{fam:"Work & accident claims",make(){ const o=sOpts("Bill the health plan — workers' compensation covers only the work injury",[["Bill workers' compensation — the patient has an open claim","Workers' comp pays only for the work injury, not for the flu."],
    ["Bill both and let them coordinate","Only the health plan covers the flu visit. Workers' comp is not part of it."],
    ["The patient pays cash","The patient has a health plan, so bill it. They owe only their normal cost sharing."]]);
  return Object.assign(o,{q:"A patient has an <b>open workers' compensation claim</b> for a shoulder injury and comes in with the flu. Which payer do you bill for the flu visit?",ex:"Workers' compensation pays only for treatment of the accepted work injury. Unrelated care goes to the patient's regular health plan with the patient's normal cost sharing."}); }}
];
function buildScenarioRound(filter,n){
  n=n||10;
  const gens=SCEN_GEN.filter(g=>filter==="All"||g.fam===filter);
  const qs=[]; const seen=new Set(); let guard=0;
  // each template is used at most ceil(n / templates) times, so a round spreads its templates evenly
  const cap=Math.ceil(n/Math.max(1,gens.length)), used=new Map();
  const order=[]; while(order.length<n*5){ order.push.apply(order,shuffle(gens)); }
  for(const g of order){ if(qs.length>=n||guard++>200) break; if((used.get(g)||0)>=cap) continue; const x=g.make(); const key=x.q.replace(/\d/g,"#"); if(filter==="All"&&seen.has(key)) continue; if(qs.some(y=>y.q===x.q)) continue; seen.add(key); used.set(g,(used.get(g)||0)+1); x.cat=g.fam; x.tpl=SCEN_GEN.indexOf(g); qs.push(x); }
  return qs;
}

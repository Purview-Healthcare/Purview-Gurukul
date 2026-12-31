/* Purview Gurukul: joining assessments, removing data, extra Dashboard blocks. Rules: tools/code-notes.md. The options are NOT shuffled.
   Left out (waiting for the trainer): second attempt, up to 1 year: questions 3, 4 and 6 of the sheet;
   second attempt, more than 1 year: questions 3 and 4. */
const JOINING={ver:1,pass:80,
 kinds:[
  {id:"fresher",name:"Fresher",who:"No work experience in RCM",flow:[["Training","First assessment","Pass: next stage of training"],["Fail","Refresher training","Second assessment","Pass: next stage of training"]]},
  {id:"exp1",name:"Experienced: up to 1 year",who:"Worked in RCM for 1 year or less",flow:[["First assessment on joining","Pass: project training starts"],["Fail","Refresher training","Second assessment","Pass: project training starts"]]},
  {id:"exp1p",name:"Experienced: more than 1 year",who:"Worked in RCM for more than 1 year",flow:[["First assessment on joining","Pass: project training starts"],["Fail","Refresher training","Second assessment","Pass: project training starts"]]}],
 /* the next step: [not passed, passed] */
 next:{
  fresher:{
   first:["You did not pass this time. Next step: refresher training. After it, you take the second assessment (after refresher training).","You passed. Next step: you move forward to the next stage of your training. Your trainer will tell you when it starts."],
   second:["You did not pass the second assessment. Next step: talk to your trainer. Your trainer and manager will decide what happens next.","You passed after refresher training. Next step: you move forward to the next stage of your training."]},
  exp:{
   first:["You did not pass this time. Next step: refresher training. After it, you take the second assessment (after refresher training).","You passed. Next step: your project training starts. Your trainer will plan it with you."],
   second:["You did not pass the second assessment. Next step: talk to your trainer. Your trainer and manager will decide if you can work on a project.","You passed after refresher training. Next step: your project training starts."]}},
 papers:[
  {id:"fresher-first",kind:"fresher",attempt:"first",title:"Fresher: first assessment",sections:[
   {name:"RCM Fundamentals",qs:[
    ["What does RCM stand for?",["Revenue Claim Management","Revenue Cycle Management","Revenue Cost Management","Reimbursement Cycle Management"],1],
    ["Which three parties are commonly referred to as the 3 P's of RCM?",["Patient, Provider, Payor","Patient, Pharmacy, Physician","Provider, Pharmacy, Payor","Patient, Payment, Process"],0],
    ["What is the primary objective of Revenue Cycle Management?",["To manage employee attendance","To manage the financial process of healthcare services","To schedule employee shifts","To manage hospital inventory"],1],
    ["Who is responsible for providing medical services to the patient?",["Payor","Clearinghouse","Provider","Insurance broker"],2],
    ["Who generally reimburses the provider for covered medical services?",["Patient's employer","Insurance company (Payor)","Pharmacy","Medical coder"],1]]},
   {name:"Patient and Provider Fundamentals",qs:[
    ["Who is considered a new patient according to the provided training material?",["A patient visiting the same provider within one year","A patient visiting the same provider after three years from the last visit","A patient visiting the same provider every month","A patient visiting a different provider on the same day"],1],
    ["Who is considered an established patient?",["A patient visiting the same provider within three years","A patient visiting a provider for the first time","A patient visiting after five years","A patient who has no insurance"],0],
    ["What does PCP stand for?",["Patient Care Provider","Primary Care Physician","Private Care Plan","Primary Claim Process"],1],
    ["What is a referring provider?",["A provider who processes insurance payments","A provider who refers a patient to another provider","A provider who verifies insurance","A provider who submits claims"],1],
    ["What is a rendering provider?",["The provider who actually performs the medical service","The provider who pays the insurance premium","The insurance company representative","The provider who collects patient payments only"],0],
    ["What does NPI stand for?",["National Patient Information","National Provider Identifier","New Provider Insurance","National Payment Identification"],1],
    ["How many digits are there in an NPI number?",["8","9","10","12"],2],
    ["What is the primary purpose of a TIN?",["To identify the billing entity for claims and financial documents","To identify the patient's diagnosis","To identify the insurance policy","To identify the date of service"],0]]},
   {name:"Types of Services and Healthcare Facilities",qs:[
    ["What is an inpatient service?",["A service lasting less than one hour","A service lasting more than 24 hours","A routine pharmacy visit","A consultation conducted over the phone"],1],
    ["What is an outpatient service?",["A service lasting less than 24 hours","A service lasting more than 48 hours","A service requiring permanent admission","A service provided only at home"],0],
    ["What does ASC stand for?",["Advanced Surgical Clinic","Ambulatory Surgery Center","Authorized Service Center","Ambulatory Specialist Care"],1],
    ["Which facility provides 24-hour medical care and rehabilitation services by licensed nurses and trained professionals?",["Hospice","Ambulatory Surgery Center","Skilled Nursing Facility","Pharmacy"],2],
    ["What is the primary focus of hospice care?",["Routine dental treatment","Comfort and palliative care for terminally ill patients","Emergency surgical procedures","Preventive healthcare"],1]]},
   {name:"Insurance Fundamentals",qs:[
    ["Who is a subscriber?",["The person who purchases the health insurance policy","The doctor who treats the patient","The person who processes claims","The insurance company"],0],
    ["Who is considered a dependent under an insurance policy?",["Only the insurance agent","Eligible spouse and children of the subscriber","The treating physician","The billing department employee"],1],
    ["What is an insurance premium?",["Amount paid by the insurance company to the provider","Amount paid periodically to keep the insurance policy active","Amount paid only after claim denial","Amount charged by the provider for treatment"],1],
    ["What is the effective date of an insurance policy?",["The date when the policy is cancelled","The date when insurance coverage begins","The date when the claim is submitted","The date when the patient visits the provider"],1],
    ["What is a termination date?",["The date when the policy expires or closes","The date when the policy is purchased","The date when the claim is approved","The date when treatment begins"],0],
    ["What is a pre-existing condition?",["An illness developed after insurance termination","An illness the patient had before taking the insurance policy","A condition that does not require treatment","A condition caused by medical billing errors"],1],
    ["What is a waiting period in health insurance?",["Time between claim submission and payment","Time between effective date and coverage of pre-existing conditions","Time between appointment and consultation","Time between claim generation and clearinghouse processing"],1],
    ["Which of the following is an example of federal health insurance in the USA?",["Private employer-sponsored insurance","Medicare","Commercial PPO","Private HMO"],1],
    ["What does HMO stand for?",["Health Management Organization","Health Maintenance Organization","Hospital Medical Organization","Healthcare Member Option"],1],
    ["What does PPO stand for?",["Preferred Provider Organization","Primary Patient Organization","Private Payment Option","Preferred Patient Operation"],0],
    ["Which insurance plan generally requires a PCP and referrals to specialists?",["PPO","HMO","POS","Medicare Part B"],1],
    ["What is an in-network provider?",["A provider who has a contract with the insurance company","A provider who does not accept insurance","A provider who works for the government","A provider who processes insurance claims"],0]]},
   {name:"RCM Terminology and Claim Fundamentals",qs:[
    ["What does DOS stand for?",["Date of Submission","Date of Service","Department of Services","Date of Settlement"],1],
    ["What does CPT stand for?",["Current Procedural Terminology","Clinical Payment Transaction","Claim Processing Technique","Current Patient Treatment"],0],
    ["What does an ICD diagnosis code represent?",["The amount paid by insurance","The patient's illness or medical diagnosis","The provider's identification number","The insurance policy number"],1],
    ["What is the purpose of a medical modifier?",["To provide additional information about the treatment or procedure","To identify the insurance subscriber","To calculate the premium","To identify the patient's address"],0],
    ["What does EOB stand for?",["Explanation of Benefits","Evidence of Billing","Electronic Office Billing","Explanation of Balance"],0],
    ["What is a deductible?",["A fixed amount the patient pays before insurance starts paying","An amount paid by the provider to the insurance company","A monthly insurance premium","An amount written off by the provider"],0],
    ["What is a copayment (Copay)?",["A percentage paid by the insurance company","A small fixed amount paid by the patient for a visit","The total amount billed by the provider","An amount paid by the employer"],1],
    ["What is coinsurance?",["A fixed ratio or percentage of costs shared by insurance and patient after the deductible is met","A fixed monthly premium","The total billed amount","An amount refunded to the provider"],0],
    ["What is the purpose of Coordination of Benefits (COB)?",["To determine the order in which multiple insurance policies pay claims","To determine the patient's diagnosis","To calculate the provider's NPI","To schedule patient appointments"],0],
    ["What is HIPAA primarily designed to protect?",["Provider salary information","Sensitive patient health information","Hospital inventory","Insurance company profits"],1]]}]},
  {id:"fresher-second",kind:"fresher",attempt:"second",title:"Fresher: second assessment (after refresher training)",sections:[
   {name:"",qs:[
    ["Which of the following is the correct sequence of the RCM cycle?",["Registration > Appointment > Claim Submission > Eligibility > Payment","Appointment Scheduling > Registration > Eligibility Verification > Encounter > Medical Transcription > Medical Coding > Charge Entry > Claim Generation and Submission > Clearinghouse > Insurance Company > Payment/AR/Denial Management","Appointment > Medical Coding > Registration > Payment > Claim Submission","Registration > Payment > Appointment > Medical Coding > Claim Submission"],1],
    ["What is the first step in the RCM cycle?",["Medical Coding","Charge Entry","Appointment Scheduling","Claim Submission"],2],
    ["What is the primary function of a clearinghouse in RCM?",["To provide medical treatment","To receive and check electronic claims before forwarding them to insurance companies","To determine patient diagnosis","To collect insurance premiums"],1],
    ["What happens after an insurance company processes a claim?",["The claim is automatically deleted","Payment or denial information is generated, and further follow-up may be required","The patient must register again","The provider's NPI is changed"],1],
    ["What does AOB stand for?",["Authorization of Billing","Assignment of Benefits","Account of Benefits","Approval of Billing"],1],
    ["What is the purpose of ROI (Release of Information)?",["To authorize the provider to release medical records for billing purposes","To authorize insurance payment","To approve a medical procedure","To verify the patient's insurance coverage"],0],
    ["What does NPI stand for, and how many digits does it contain?",["National Patient Information, 9 digits","National Provider Identifier, 10 digits","National Payment Identifier, 12 digits","National Provider Insurance, 8 digits"],1],
    ["What is a rendering provider?",["The provider who refers the patient to another doctor","The provider who actually performs the medical service","The provider who processes insurance claims","The provider who pays the insurance premium"],1],
    ["What is a TIN used to identify?",["Patient diagnosis","Billing entity or provider for claims and financial documents","Insurance effective date","Patient's medical history"],1],
    ["What is a pre-existing condition?",["An illness developed after the insurance policy expires","An illness that the patient had before taking the insurance policy","A condition that does not require treatment","A condition caused by insurance denial"],1],
    ["What is a waiting period?",["Time between appointment and treatment","Time between the effective date and the date when pre-existing conditions become covered","Time between claim submission and payment","Time between registration and eligibility verification"],1],
    ["Medicare is primarily a federal health insurance program for which category of individuals?",["Only children below 18 years","Individuals aged 65 or older and certain eligible younger individuals with disabilities or specific conditions","Only pregnant women","Only individuals below the poverty line"],1],
    ["Which of the following is a qualifying condition for Medicare eligibility before age 65?",["Common cold","End-Stage Renal Disease (ESRD)","Seasonal allergies","Minor injuries"],1],
    ["Which Medicare part primarily covers inpatient hospital services?",["Part A","Part B","Part C","Part D"],0],
    ["Which Medicare part primarily covers outpatient medical services?",["Part A","Part B","Part C","Part D"],1],
    ["What is Medicare crossover?",["Transferring a patient from one hospital to another","Automatic passing of Medicare claim information to the patient's secondary insurance","Changing the patient's primary insurance","Transferring the claim from provider to clearinghouse"],1],
    ["What is Medicaid primarily designed to provide?",["Health coverage for eligible low-income individuals and certain other eligible groups","Health insurance exclusively for senior citizens","Insurance for private company employees only","Coverage exclusively for military personnel"],0],
    ["What is the payment position of Medicaid when multiple insurance coverages are involved, according to the training material?",["Primary","Secondary","Last resort","Tertiary"],2],
    ["According to the training material, can a provider bill a Medicaid patient for the remaining patient responsibility (PTR) on a covered service?",["Yes, always","No, Medicaid patients generally cannot be billed for covered amounts beyond applicable permitted cost-sharing","Only if the provider requests it","Only if the claim is submitted electronically"],1],
    ["What does Medicaid Spend Down mean?",["The patient pays the full insurance premium","A person with income above the eligibility limit may qualify after meeting specified medical expense requirements","The insurance company writes off all claims","The provider reduces the billed amount"],1],
    ["Which claim form is generally used for inpatient hospital billing?",["CMS-1500","UB-04 (CMS-1450)","EOB","Superbill"],1],
    ["What does CPT represent?",["Diagnosis of the patient","Procedure or treatment performed by the provider","Insurance policy number","Provider identification number"],1],
    ["What is the purpose of an ICD diagnosis code?",["To identify the medical condition or illness of the patient","To identify the provider's payment details","To identify the insurance company","To calculate the insurance premium"],0],
    ["What is prior authorization?",["Taking approval after the service is completed","Obtaining insurance approval before providing a particular medical service","Submitting a claim without checking insurance","Collecting payment from the patient"],1],
    ["What is an EOB (Explanation of Benefits)?",["A statement explaining how an insurance company processed a claim, including covered amounts, payments and patient responsibility","A document used for patient registration","A medical prescription","A provider's tax document"],0],
    ["How is Patient Responsibility (PTR) generally calculated according to the RCM training material?",["Premium + Paid Amount","Copay + Deductible + Coinsurance","Billed Amount + Paid Amount","Allowed Amount + Contractual Adjustment"],1],
    ["What is the primary purpose of HIPAA?",["To increase insurance premiums","To protect sensitive patient health information and standardize electronic healthcare transactions","To determine provider salaries","To manage hospital appointments"],1],
    ["What is a Superbill?",["A document containing coded services and charges used for billing","An insurance policy","A patient's medical insurance card","A payment receipt"],0],
    ["What is the purpose of denial management?",["To identify, analyze and resolve denied insurance claims","To register new patients","To schedule appointments","To calculate employee productivity"],0],
    ["What is the purpose of a fee schedule?",["To determine the maximum allowable reimbursement for medical services under a payer's fee arrangement","To determine employee salaries","To calculate patient age","To determine insurance enrollment dates"],0],
    ["If the primary insurance processes a claim, what information may be transferred to the secondary insurance?",["Primary insurance payment and adjustment details","Employee attendance details","Provider salary details","Patient appointment schedule"],0],
    ["What is an out-of-network provider?",["A provider contracted with the insurance company","A provider who does not have a contract with the insurance company","A provider working for Medicare","A provider who does not submit claims"],1],
    ["Which commercial insurance plan generally offers out-of-network coverage?",["HMO only","PPO","Medicaid only","Medicare Part A only"],1],
    ["Which plan generally requires a referral to visit a specialist?",["HMO","PPO","Traditional Medicare","All commercial plans"],0],
    ["What does POS stand for in health insurance?",["Point of Service","Payment of Service","Provider Operating System","Patient Outpatient Service"],0],
    ["Which organization administers Medicare and Medicaid at the federal level?",["AMA","CMS","WHO","FDA"],1],
    ["What does CMS stand for?",["Central Medical Services","Centers for Medicare & Medicaid Services","Clinical Management System","Central Medicare Society"],1],
    ["Which organization maintains ICD classification standards internationally?",["American Medical Association (AMA)","World Health Organization (WHO)","Centers for Medicare & Medicaid Services (CMS)","Food and Drug Administration (FDA)"],1],
    ["Which organization maintains CPT codes in the United States?",["WHO","CMS","American Medical Association (AMA)","FDA"],2]]}]},
  {id:"exp1-first",kind:"exp1",attempt:"first",title:"Experienced, up to 1 year: first assessment",sections:[
   {name:"",qs:[
    ["What are the 3 Ps commonly associated with the RCM (Revenue Cycle Management) process?",["Pre-Authorization, Payment Posting, Patient Collection","Provider, Procedure, Payment","Patient, Provider, Payer","Patient Registration, Payment Posting, Payer Follow-up"],2],
    ["Which of the following best describes the types of patient out-of-pocket (OOP) expenses in medical billing?",["Copayment, Premium, Out-of-Pocket Maximum","Deductible, Premium, Coinsurance","Deductible, Allowed Amount, Copayment","Deductible, Copayment, Coinsurance"],3],
    ["A healthcare provider submits a claim to the insurance company with the following details:\n- Billed Amount: $250\n- Allowed Amount (AA): $180\n- Insurance Payment (PA): $120\n- Patient Responsibility (PTR): ?\nWhat is the correct patient responsibility?",["$70","$130","$60","$80"],2],
    ["A provider submits a claim with the following details:\n- Billed Amount: $300\n- Allowed Amount (AA): $240\n- Patient Responsibility (PTR): $75\n- Contractual Adjustment: $60\nWhat is the correct Insurance Payment (PA)?",["$225","$165","$240","$180"],1],
    ["A claim has the following details:\n- Allowed Amount (AA): $200\n- Insurance Payment (PA): $140\n- Patient Responsibility (PTR): $60\n- Contractual Adjustment (CA): $50\nWhat is the original Billed Amount (BA)?",["$250","$200","$190","$310"],0],
    ["Which of the following is NOT considered a part of the standard RCM process?",["Patient Registration, Insurance Verification, and Prior Authorization","Charge Entry, Medical Coding, and Claim Submission","Payment Posting, Denial Management, and AR Follow-up","Provider Scheduling, Clinical Documentation, and Treatment Planning"],3],
    ["Which of the following information should be verified during the patient registration process?",["Patient's Full Name, Date of Birth, Contact Details, and Address","Insurance ID, Group Number, Policyholder Details, and Insurance Effective Date","Both A and B","Only Patient Name and Insurance ID"],2],
    ["When verifying a patient's insurance eligibility, which of the following details should be checked?",["Whether the insurance policy is active on the date of service.","Whether the patient's benefits cover the services being provided.","Whether copay, deductible, coinsurance, and authorization requirements apply.","All of the above."],3],
    ["What does COB stand for in Medical Billing?",["Coordination of Billing","Coverage of Benefits","Coordination of Benefits","Confirmation of Billing"],2],
    ["What does CMS stand for in US Healthcare?",["Central Medical Services","Centers for Medical Standards","Center for Medicare Services","Centers for Medicare & Medicaid Services"],3],
    ["What is the difference between a Claim Rejection and a Claim Denial?",["A rejected claim is returned due to missing or incorrect information, while a denied claim is processed by the payer but not approved for payment.","A rejected claim is always related to eligibility issues, while a denied claim is always related to authorization issues.","A rejected claim requires an appeal, while a denied claim can only be corrected and resubmitted.","A rejected claim is processed during adjudication, while a denied claim is returned before adjudication."],0],
    ["Which insurance plan generally allows patients to visit out-of-network providers without requiring a PCP referral, although higher out-of-pocket costs may apply?",["HMO","PPO","POS","EPO"],1],
    ["Which of the following individuals is generally eligible for Medicare coverage in the United States?",["Any individual who is 55 years or older, regardless of work history or disability status.","Individuals aged 65 or older who meet applicable eligibility requirements, or certain younger individuals with qualifying disabilities or medical conditions.","Only individuals who are currently employed and have employer-sponsored insurance.","Any individual who has a low annual income, regardless of age or disability status."],1],
    ["Which of the following is NOT considered a federal healthcare payer in the United States?",["Medicare","TRICARE","Medicaid","Blue Cross Blue Shield"],3],
    ["A claim was denied due to timely filing. The payer's filing limit is 90 days from the Date of Service (DOS). The claim was initially submitted within 90 days, but the clearinghouse rejected it due to an incorrect member ID. The corrected claim was resubmitted after 90 days. What should the AR representative do?",["Immediately transfer the balance to patient responsibility because the corrected claim was submitted after 90 days.","Write off the balance because the original claim was rejected.","Review the original submission date and clearinghouse rejection details, gather proof of timely submission, and check the payer's corrected-claim and timely filing policies.","Submit the claim to a different insurance company to avoid the timely filing denial."],2],
    ["A claim is denied due to \"Authorization Not Obtained.\" The patient was eligible on the Date of Service, and the procedure was covered under the insurance plan. What should the AR representative check FIRST?",["Transfer the denied amount to patient responsibility because authorization was not obtained.","Verify whether prior authorization was required, check authorization records, and confirm whether an authorization was obtained for the correct service, provider, and Date of Service.","Resubmit the claim with the same information because active insurance coverage guarantees payment.","Write off the claim as a contractual adjustment because authorization denials cannot be appealed."],1],
    ["In which box of the CMS-1500 claim form is the Prior Authorization Number reported?",["Box 17","Box 23","Box 24D","Box 11"],1],
    ["What is the primary purpose of using modifiers with CPT codes in medical billing?",["To indicate that a procedure was performed on a different date of service than originally reported.","To provide additional information about a service or procedure, such as a distinct service, professional component, or anatomical location, without changing the basic CPT code.","To indicate that the provider is participating in the patient's insurance network and is eligible for reimbursement.","To identify whether a procedure is covered under the patient's primary or secondary insurance policy."],1],
    ["What is the primary difference between CMS-1500 and UB-04 claim forms?",["CMS-1500 is used for inpatient hospital billing, whereas UB-04 is used for physician and professional services.","CMS-1500 is used for professional and physician services, whereas UB-04 is generally used for institutional and facility billing.","Both forms are used exclusively for outpatient services, but CMS-1500 is for Medicare and UB-04 is for commercial insurance.","CMS-1500 is used for Medicare claims only, whereas UB-04 is used for Medicaid claims only."],1],
    ["What is the primary difference between EOB and ERA in medical billing?",["EOB is an electronic payment record sent directly to the bank, whereas ERA is a paper statement sent to the patient.","EOB explains how an insurance claim was processed, generally for the patient, whereas ERA is an electronic remittance advice sent to the provider explaining claim payment and adjustments.","EOB is used only for denied claims, whereas ERA is used only for paid claims.","EOB contains patient responsibility details, whereas ERA contains only the insurance payment amount."],1]]}]},
  {id:"exp1p-first",kind:"exp1p",attempt:"first",title:"Experienced, more than 1 year: first assessment",sections:[
   {name:"",qs:[
    ["A claim is denied with CARC 96 and Group Code PR. What does this combination indicate, and what should the AR representative verify?",["The service is not covered under the patient's insurance plan, and the entire denied amount must automatically be transferred to patient responsibility.","The charge is non-covered, and the provider must automatically write off the balance regardless of the patient's benefits.","The charge is identified as non-covered, with the adjustment assigned to patient responsibility; however, the AR representative should review the EOB/ERA, remark codes, plan benefits, and applicable payer rules before taking further action.","The claim was rejected before adjudication due to missing authorization and must be resubmitted."],2],
    ["A claim submitted to a Medicare Advantage (MA) payer is denied with CO-50 (Not Medically Necessary). What should the AR representative do next?",["Transfer the denied amount to patient responsibility because Medicare Advantage has determined the service is not medically necessary.","Review the denial details, verify the diagnosis and procedure codes against the payer's medical necessity policy and applicable Medicare coverage criteria, and determine whether supporting medical records or an appeal are required.","Resubmit the claim to Original Medicare because Medicare Advantage plans cannot make medical necessity determinations.","Write off the balance immediately because CO-50 denials are not eligible for reconsideration."],1],
    ["A patient visits an orthopedic surgeon for a procedure that is performed on both the right and left knees during the same operative session. The provider reports the same CPT code for both knees.\nWhich modifier should generally be used to indicate that the procedure was performed bilaterally, subject to payer-specific billing guidelines?",["Modifier 51","Modifier RT","Modifier 50","Modifier LT"],2],
    ["A provider performs two different procedures during the same encounter. The insurance payer's NCCI edits indicate that the procedures are normally bundled. However, the medical documentation confirms that the procedures were performed at separate anatomical sites and meet the requirements for separate reporting.\nWhich modifier may be appropriate to indicate that the procedures were distinct and separate?",["Modifier 25","Modifier 51","Modifier 50","Modifier 59"],3],
    ["A provider submits a claim to the insurance payer 120 days after the Date of Service (DOS). The payer's timely filing limit is 90 days from the DOS. The claim is denied with a timely filing denial.\nWhat should the AR representative do next?",["Immediately transfer the outstanding balance to patient responsibility.","Review the payer's timely filing policy, check whether any exceptions apply, and verify if proof of timely submission or grounds for reconsideration are available.","Resubmit the claim with the same information to obtain a fresh filing date.","Write off the claim immediately because timely filing denials cannot be appealed."],1],
    ["What is the key difference between Prior Authorization and Referral in medical billing?",["Prior Authorization is obtained from the insurance payer to confirm that a service meets its approval requirements, whereas a Referral is obtained from the PCP to direct the patient to a specialist.","Prior Authorization is obtained from the PCP to approve specialist visits, whereas a Referral is obtained from the insurance payer to approve medical procedures.","Prior Authorization confirms that the patient is eligible for insurance benefits, whereas a Referral confirms that the provider is participating in the insurance network.","Prior Authorization is required only for inpatient services, whereas a Referral is required only for outpatient services."],0],
    ["A patient visits a physician for a routine consultation. The physician provides the service in their private medical office, but the billing team accidentally submits the claim with POS 22 (On-Campus Outpatient Hospital).\nThe insurance payer denies the claim due to an incorrect Place of Service.\nWhich POS code should generally be reported when correcting the claim?",["POS 21","POS 24","POS 11","POS 22"],2],
    ["What is the primary purpose of CPT codes in medical billing?",["To classify a patient's medical condition and establish the medical necessity of services performed.","To identify the procedures and services performed, including the specific type of service provided by the healthcare professional.","To determine the reimbursement amount based on the patient's insurance plan and coverage benefits.","To identify the provider's specialty, qualifications, and place of service for claim processing."],1],
    ["A patient is enrolled in Medicare and visits a physician for an outpatient consultation. The patient also has coverage for prescription medications through a separate Medicare plan.\nWhich Medicare parts generally cover these services?",["Part A for outpatient consultation and Part B for prescription medications.","Part B for outpatient consultation and Part D for prescription medications.","Part C for outpatient consultation and Part A for prescription medications.","Part D for outpatient consultation and Part B for prescription medications."],1],
    ["Which of the following best describes the types of patient out-of-pocket (OOP) expenses in medical billing?",["Copayment, Premium, Out-of-Pocket Maximum","Deductible, Premium, Coinsurance","Deductible, Allowed Amount, Copayment","Deductible, Copayment, Coinsurance"],3],
    ["Which of the following is NOT considered a part of the standard RCM process?",["Patient Registration, Insurance Verification, and Prior Authorization","Charge Entry, Medical Coding, and Claim Submission","Payment Posting, Denial Management, and AR Follow-up","Provider Scheduling, Clinical Documentation, and Treatment Planning"],3],
    ["What does COB stand for in Medical Billing?",["Coordination of Billing","Coverage of Benefits","Coordination of Benefits","Confirmation of Billing"],2],
    ["A patient receives medical services from a provider and submits their insurance information during registration. However, the patient refuses to sign the Assignment of Benefits (AOB) form.\nWhat is the most likely impact on the provider's reimbursement?",["The payer may process the claim but issue eligible reimbursement to the patient instead of the provider, depending on the plan's provisions.","The payer will reject the claim as incomplete because an AOB is mandatory for all insurance claims.","The provider can bill the payer directly, and payment must be issued to the provider because the claim was submitted under the provider's NPI.","The payer will process the claim but automatically consider the entire allowed amount as patient responsibility."],0],
    ["What is the difference between a Claim Rejection and a Claim Denial?",["A rejected claim is returned due to missing or incorrect information, while a denied claim is processed by the payer but not approved for payment.","A rejected claim is always related to eligibility issues, while a denied claim is always related to authorization issues.","A rejected claim requires an appeal, while a denied claim can only be corrected and resubmitted.","A rejected claim is processed during adjudication, while a denied claim is returned before adjudication."],0],
    ["Which insurance plan generally allows patients to visit out-of-network providers without requiring a PCP referral, although higher out-of-pocket costs may apply?",["HMO","PPO","POS","EPO"],1],
    ["Which of the following individuals is generally eligible for Medicare coverage in the United States?",["Any individual who is 55 years or older, regardless of work history or disability status.","Individuals aged 65 or older who meet applicable eligibility requirements, or certain younger individuals with qualifying disabilities or medical conditions.","Only individuals who are currently employed and have employer-sponsored insurance.","Any individual who has a low annual income, regardless of age or disability status."],1],
    ["What is the primary difference between CMS-1500 and UB-04 claim forms?",["CMS-1500 is used for inpatient hospital billing, whereas UB-04 is used for physician and professional services.","CMS-1500 is used for professional and physician services, whereas UB-04 is generally used for institutional and facility billing.","Both forms are used exclusively for outpatient services, but CMS-1500 is for Medicare and UB-04 is for commercial insurance.","CMS-1500 is used for Medicare claims only, whereas UB-04 is used for Medicaid claims only."],1],
    ["What is the primary difference between EOB and ERA in medical billing?",["EOB is an electronic payment record sent directly to the bank, whereas ERA is a paper statement sent to the patient.","EOB explains how an insurance claim was processed, generally for the patient, whereas ERA is an electronic remittance advice sent to the provider explaining claim payment and adjustments.","EOB is used only for denied claims, whereas ERA is used only for paid claims.","EOB contains patient responsibility details, whereas ERA contains only the insurance payment amount."],1],
    ["A provider submits a claim with the following details:\n- Billed Amount: $300\n- Allowed Amount (AA): $240\n- Patient Responsibility (PTR): $75\n- Contractual Adjustment: $60\nWhat is the correct Insurance Payment (PA)?",["$225","$165","$240","$180"],1],
    ["A claim has the following details:\n- Allowed Amount (AA): $200\n- Insurance Payment (PA): $140\n- Patient Responsibility (PTR): $60\n- Contractual Adjustment (CA): $50\nWhat is the original Billed Amount (BA)?",["$250","$200","$190","$310"],0]]}]},
  {id:"exp1-second",kind:"exp1",attempt:"second",title:"Experienced, up to 1 year: second assessment (after refresher training)",sections:[
   {name:"",qs:[
    ["A patient visits a healthcare provider for the first time. The front desk collects the patient's demographic and insurance details. What should generally be the next step in the RCM process before the patient receives the scheduled service?",["Charge Entry and Medical Coding","Insurance Eligibility and Benefits Verification","Payment Posting and AR Follow-up","Claim Submission and Denial Management"],1],
    ["A healthcare organization provides both physician services and hospital facility services. The billing team needs to submit claims for both types of services.\nWhich statement correctly explains the difference between CMS-1500 and UB-04 claim forms?",["CMS-1500 is used for outpatient services only, whereas UB-04 is used exclusively for inpatient hospital services.","CMS-1500 is used for professional services, whereas UB-04 is used for institutional and facility services, including inpatient and outpatient hospital billing.","CMS-1500 is used for Medicare claims, whereas UB-04 is used for commercial insurance claims.","CMS-1500 is used by in-network providers, whereas UB-04 is used by out-of-network providers."],1],
    ["Which of the following individuals may qualify for Medicare coverage in the United States before reaching the age of 65?",["Any individual who has been unemployed for at least 12 months.","Individuals with certain qualifying disabilities who have received Social Security Disability Insurance (SSDI) benefits for the required period, or individuals with qualifying conditions such as ESRD or ALS.","Any individual whose annual income falls below the federal poverty level.","Individuals who have maintained continuous private health insurance coverage for at least five years."],1],
    ["Which of the following insurance plans generally provides coverage for out-of-network (OON) providers without requiring a PCP referral, although higher patient cost-sharing may apply?",["HMO (Health Maintenance Organization)","EPO (Exclusive Provider Organization)","PPO (Preferred Provider Organization)","POS (Point of Service)"],2],
    ["Which statement best describes a patient's annual deductible in a health insurance plan?",["The fixed amount a patient pays for every healthcare visit before insurance starts covering services.","The maximum amount a patient can pay for covered healthcare services in a policy year.","The percentage of the allowed amount that a patient pays after the insurance company processes a claim.","The amount a patient must pay toward covered healthcare expenses before the insurance plan begins sharing costs, subject to the plan's benefits and exceptions."],3],
    ["A diagnostic procedure was performed on a patient and had to be repeated on the same day. The second procedure was performed by a different physician than the one who performed the original procedure.\nWhich modifier should be reported for the repeated procedure?",["Modifier 76","Modifier 77","Modifier 91","Modifier 59"],1],
    ["A physician provides an evaluation and management service to a patient at the physician's private office. The billing team is preparing the CMS-1500 claim.\nWhich Place of Service (POS) code should be reported?",["POS 21","POS 22","POS 11","POS 24"],2],
    ["A provider submits a claim for a medical procedure. The insurance company processes the claim but denies it with CARC CO-50, stating that the service is not considered medically necessary based on the payer's coverage policy.\nWhat should the AR representative do FIRST?",["Correct the CPT code and resubmit the claim.","Transfer the denied amount to patient responsibility.","Review the medical records, diagnosis codes, and payer medical necessity guidelines to determine whether an appeal is appropriate.","Write off the balance as a contractual adjustment."],2],
    ["A provider initially submits a claim to BCBS within its timely filing limit. BCBS denies the claim with the remark \"Services covered by another payer.\" Upon further investigation, the AR representative identifies UHC as the patient's primary insurance. However, by the time the claim is submitted to UHC, its timely filing limit has already expired.\nWhat should the AR representative do to resolve this situation?",["Transfer the entire balance to patient responsibility because the claim was not submitted to UHC within its filing limit.","Write off the balance as a contractual adjustment because BCBS denied the claim.","Submit the claim to UHC with proof of the original timely submission to BCBS and request a timely filing exception or reconsideration, following UHC's policy.","Resubmit the claim to BCBS with the same information and request payment."],2],
    ["What is the primary difference between EOB and ERA in medical billing?",["EOB is an electronic payment record sent directly to the bank, whereas ERA is a paper statement sent to the patient.","EOB explains how an insurance claim was processed, generally for the patient, whereas ERA is an electronic remittance advice sent to the provider explaining claim payment and adjustments.","EOB is used only for denied claims, whereas ERA is used only for paid claims.","EOB contains patient responsibility details, whereas ERA contains only the insurance payment amount."],1],
    ["A patient receives treatment from an out-of-network provider but does not sign the Assignment of Benefits (AOB) form. The provider submits the claim to the patient's insurance company.\nWhat is the potential outcome if the payer does not permit direct payment to the provider without an AOB?",["The insurance company will automatically deny the claim because AOB is mandatory for all claims.","The insurance company may issue the eligible reimbursement directly to the patient instead of the provider.","The provider automatically becomes responsible for the patient's entire medical bill.","The insurance company will process the claim as an in-network service."],1],
    ["What are the 3 Ps commonly associated with the RCM (Revenue Cycle Management) process?",["Pre-Authorization, Payment Posting, Patient Collection","Provider, Procedure, Payment","Patient, Provider, Payer","Patient Registration, Payment Posting, Payer Follow-up"],2],
    ["A patient is admitted to a general acute-care hospital for an inpatient medical procedure. The physician provides professional services during the patient's hospital stay.\nWhich Place of Service (POS) code should generally be reported on the physician's professional claim?",["POS 22","POS 23","POS 21","POS 11"],2],
    ["A physician performs the same surgical procedure on both the patient's right and left knees during the same encounter.\nWhich modifiers identify the anatomical sides of the procedures?",["Modifier 76 and Modifier 77","Modifier RT and Modifier LT","Modifier 50 and Modifier 51","Modifier 59 and Modifier 25"],1],
    ["A provider submits a claim for two separate procedures performed during the same encounter. The payer processes one procedure but denies the second procedure with CARC CO-97, stating that the service is included in the payment for another procedure.\nWhat should the AR representative check FIRST?",["Whether the patient had active insurance coverage on the Date of Service.","Whether the provider obtained prior authorization for both procedures.","Whether the denied procedure is separately payable under the payer's bundling guidelines and whether an appropriate modifier is supported by the documentation.","Whether the claim was submitted within the timely filing limit."],2],
    ["What does COB stand for in Medical Billing?",["Coordination of Billing","Coverage of Benefits","Coordination of Benefits","Confirmation of Billing"],2],
    ["What does CMS stand for in US Healthcare?",["Central Medical Services","Centers for Medical Standards","Center for Medicare Services","Centers for Medicare & Medicaid Services"],3]]}]},
  {id:"exp1p-second",kind:"exp1p",attempt:"second",title:"Experienced, more than 1 year: second assessment (after refresher training)",sections:[
   {name:"",qs:[
    ["A patient has completed registration, eligibility verification, and received the medical service. The provider has documented the service, and the charges are ready to be converted into billable codes before claim submission.\nWhich RCM stage is primarily involved at this point?",["Charge Capture and Medical Coding","Payment Posting and Reconciliation","AR Follow-up and Denial Management","Patient Registration and Eligibility Verification"],0],
    ["A healthcare organization provides both physician services and hospital facility services. The billing team needs to submit claims for both types of services.\nWhich statement correctly explains the difference between CMS-1500 and UB-04 claim forms?",["CMS-1500 is used for outpatient services only, whereas UB-04 is used exclusively for inpatient hospital services.","CMS-1500 is used for professional services, whereas UB-04 is used for institutional and facility services, including inpatient and outpatient hospital billing.","CMS-1500 is used for Medicare claims, whereas UB-04 is used for commercial insurance claims.","CMS-1500 is used by in-network providers, whereas UB-04 is used by out-of-network providers."],1],
    ["Which of the following individuals may qualify for Medicare coverage in the United States before reaching the age of 65?",["Any individual who has been unemployed for at least 12 months.","Individuals with certain qualifying disabilities who have received Social Security Disability Insurance (SSDI) benefits for the required period, or individuals with qualifying conditions such as ESRD or ALS.","Any individual whose annual income falls below the federal poverty level.","Individuals who have maintained continuous private health insurance coverage for at least five years."],1],
    ["A patient received services on March 10. At the time of service, the eligibility portal showed active coverage. However, the claim was later denied because the payer retroactively terminated the policy effective March 1.\nWhat should the AR representative do next?",["Resubmit the claim repeatedly with the same insurance details.","Transfer the balance to the patient immediately.","Review the termination details, verify whether the patient had alternative coverage on the DOS, and request reconsideration if the termination is incorrect.","Write off the balance as a contractual adjustment."],2],
    ["A patient has an insurance plan that requires them to select a Primary Care Physician (PCP). Before visiting a specialist, the patient must obtain a referral from the assigned PCP, as required by the plan.\nWhich insurance plan generally follows this requirement?",["PPO","EPO","HMO","Indemnity Plan"],2],
    ["A patient has Original Medicare as primary insurance and Medicaid as secondary insurance. After processing the claim, Medicare automatically sends the claim information to Medicaid for secondary processing through an electronic crossover process.\nWhat is this process called?",["Claim Reconsideration","Medicare Crossover","Coordination of Benefits Update","Medicare Secondary Payer (MSP) Recovery"],1],
    ["What is Medicare Part C?",["Medicare Hospital Insurance","Medicare Medical Insurance","Medicare Advantage Plan","Medicare Prescription Drug Coverage"],2],
    ["Which box on the CMS-1500 claim form is used to report the billing provider's address?",["Box 23","Box 33","Box 32","Box 25"],1],
    ["What is the primary difference between a claim rejection and a claim denial?",["A rejection occurs before claim adjudication due to errors or missing information, whereas a denial occurs after the payer processes the claim.","A rejection means the service is not covered, whereas a denial means the claim has incorrect patient demographics.","A rejection requires an appeal, whereas a denial can only be corrected and resubmitted.","A rejection and denial both occur after the payer completes claim adjudication."],0],
    ["What is the primary difference between an In-Network (INN) provider and an Out-of-Network (OON) provider?",["INN providers accept Medicare, whereas OON providers accept only commercial insurance.","INN providers have a contract with the insurance plan, whereas OON providers generally do not have a contract with that plan.","INN providers can collect copayments, whereas OON providers cannot collect patient responsibility.","INN providers require referrals for all services, whereas OON providers never require referrals."],1],
    ["Which statement best describes a patient's annual deductible in a health insurance plan?",["The fixed amount a patient pays for every healthcare visit before insurance starts covering services.","The maximum amount a patient can pay for covered healthcare services in a policy year.","The percentage of the allowed amount that a patient pays after the insurance company processes a claim.","The amount a patient must pay toward covered healthcare expenses before the insurance plan begins sharing costs, subject to the plan's benefits and exceptions."],3],
    ["A provider initially submits a claim to BCBS within its timely filing limit. BCBS denies the claim with the remark \"Services covered by another payer.\" Upon further investigation, the AR representative identifies UHC as the patient's primary insurance. However, by the time the claim is submitted to UHC, its timely filing limit has already expired.\nWhat should the AR representative do to resolve this situation?",["Transfer the entire balance to patient responsibility because the claim was not submitted to UHC within its filing limit.","Write off the balance as a contractual adjustment because BCBS denied the claim.","Submit the claim to UHC with proof of the original timely submission to BCBS and request a timely filing exception or reconsideration, following UHC's policy.","Resubmit the claim to BCBS with the same information and request payment."],2],
    ["A patient receives treatment from an out-of-network provider but does not sign the Assignment of Benefits (AOB) form. The provider submits the claim to the patient's insurance company.\nWhat is the potential outcome if the payer does not permit direct payment to the provider without an AOB?",["The insurance company will automatically deny the claim because AOB is mandatory for all claims.","The insurance company may issue the eligible reimbursement directly to the patient instead of the provider.","The provider automatically becomes responsible for the patient's entire medical bill.","The insurance company will process the claim as an in-network service."],1],
    ["Which of the following is NOT a federal government healthcare payer?",["Medicare","Medicaid","TRICARE","UnitedHealthcare"],3],
    ["A provider submits a claim to a commercial payer. After 15 days, the billing team submits the same claim again because no payment has been received. The payer processes the second submission and denies it as a duplicate claim.\nWhat should the AR representative do next?",["Submit the claim again with a different claim frequency code.","Transfer the balance to the patient.","Check the original claim status and follow up with the payer for its processing outcome.","Write off the claim as a contractual adjustment."],2],
    ["Which claim frequency code is generally used on an institutional UB-04/837I claim to void a previously submitted claim?",["7","8","1","5"],1],
    ["What does COB stand for in Medical Billing?",["Coordination of Billing","Coverage of Benefits","Coordination of Benefits","Confirmation of Billing"],2],
    ["What does CMS stand for in US Healthcare?",["Central Medical Services","Centers for Medical Standards","Center for Medicare Services","Centers for Medicare & Medicaid Services"],3],
    ["A provider submits a claim for two separate procedures performed during the same encounter. The payer processes one procedure but denies the second procedure with CARC CO-97, stating that the service is included in the payment for another procedure.\nWhat should the AR representative check FIRST?",["Whether the patient had active insurance coverage on the Date of Service.","Whether the provider obtained prior authorization for both procedures.","Whether the denied procedure is separately payable under the payer's bundling guidelines and whether an appropriate modifier is supported by the documentation.","Whether the claim was submitted within the timely filing limit."],2],
    ["A patient visits the hospital with a shoulder injury sustained while lifting heavy equipment during working hours at the workplace. The patient has an active employer-sponsored commercial health insurance plan.\nWhich insurance should generally be billed first?",["Employer-sponsored commercial insurance","Workers' Compensation insurance","Patient's personal health insurance","Medicare"],1]]}]}
 ]};

const JOIN_RUN_KEY="gk_join_run", JOIN_LAST_KEY="gk_join_last", JOIN_LOG_KEY="gk_join_log", JOIN_LOG_MAX=10, JOIN_OTP_KEY="gk_join_otp", JOIN_SEND=true;
const JOIN_MAIL_RE=/^[^\s\x40<>,;]+\x40[^\s\x40<>,;]+\.[^\s\x40<>,;]+$/;
const JOIN_SENT_TEXT=["Sending the result to your trainer…","Result sent to your trainer.","Result could not be sent. Show this screen to your trainer."];
const JOIN_TAB=Math.random().toString(36).slice(2)+Date.now().toString(36);
let JOIN_KIND="", JOIN_ATT="", JOIN_ID="", JOIN_NOSAVE="", JOIN_NAME="", JOIN_ME="", JOIN_REC=null, JOIN_TRAINER="", JOIN_SENT=null, JOIN_OTP=null, JOIN_EDIT=false, JOIN_KEPT="";   // JOIN_SENT: {at, s: 0 sending, 1 sent, 2 not sent}

function joinPaper(id){ return JOINING.papers.find(p=>p.id===id)||null; }
function joinCount(p){ return p.sections.reduce((a,s)=>a+s.qs.length,0); }
function joinKind(id){ return JOINING.kinds.find(k=>k.id===id)||null; }
/* the paper as questions for the quiz engine: source order, options as they are */
function joinQs(p){
  const out=[];
  p.sections.forEach(s=>s.qs.forEach(q=>out.push({q:esc(q[0]).replace(/\n/g,"<br>"),options:q[1],correct:q[2],cat:s.name||"Joining assessment",area:s.name||""})));
  return out;
}
function joinPassed(score,n){ return n>0&&score*100>=JOINING.pass*n; }
function joinNext(kind,attempt,passed){ return JOINING.next[kind==="fresher"?"fresher":"exp"][attempt][passed?1:0]; }
function joinWhen(ms){ return new Date(ms).toLocaleString("en-GB",{day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"}); }
/* score by section, worked out from the missed questions: [[name, right, out of], ...]; empty for a paper with no topics */
function joinSecs(p,missed){
  if(p.sections.length<2&&!p.sections[0].name) return [];
  let at=0;
  return p.sections.map(s=>{ const n=s.qs.length, bad=missed.filter(i=>i>=at&&i<at+n).length; at+=n; return [s.name,n-bad,n]; });
}

/* ── what is kept on this device. Read strictly: anything odd is dropped ── */
function joinInt(v,lo,hi){ return typeof v==="number"&&Number.isInteger(v)&&v>=lo&&v<=hi; }
function joinRead(key,ok){
  let raw=null, o=null;
  try{ raw=localStorage.getItem(key); }catch(e){ return null; }
  if(raw==null) return null;
  try{ o=JSON.parse(raw); }catch(e){ o=null; }
  try{ if(o&&typeof o==="object"&&!Array.isArray(o)&&o.ver===JOINING.ver&&ok(o,joinPaper(o.paper))) return o; }catch(e){}
  try{ localStorage.removeItem(key); }catch(e){}
  return null;
}
function joinDrop(key){ try{ localStorage.removeItem(key); }catch(e){} }
function joinNameOk(s){ return typeof s==="string"&&s!==""&&s===certCleanName(s); }
function joinRunGet(){
  return joinRead(JOIN_RUN_KEY,(o,p)=>!!p&&typeof o.id==="string"&&/^[a-z0-9]{6,40}$/.test(o.id)&&typeof o.tab==="string"&&o.tab.length<=40&&joinNameOk(o.name)&&
    Number.isFinite(o.startedAt)&&(o.trainer===undefined||(typeof o.trainer==="string"&&o.trainer.length<=120))&&(o.ap===undefined||(typeof o.ap==="string"&&o.ap.length<=1200))&&Array.isArray(o.picks)&&o.picks.length<=joinCount(p)&&o.picks.every(k=>joinInt(k,0,3)));
}
function joinLastGet(){
  return joinRead(JOIN_LAST_KEY,(o,p)=>{
    if(!p||!joinNameOk(o.name)||!Number.isFinite(o.startedAt)||!Number.isFinite(o.at)) return false;
    const n=joinCount(p);
    return o.n===n&&joinInt(o.score,0,n)&&Array.isArray(o.missed)&&o.missed.length===n-o.score&&o.missed.every((i,j)=>joinInt(i,0,n-1)&&(!j||i>o.missed[j-1]));
  });
}
/* every finished result, oldest first: [{paper,name,score,n,at}] */
function joinLogGet(){
  let raw=null, o=null;
  try{ raw=localStorage.getItem(JOIN_LOG_KEY); }catch(e){ return []; }
  if(raw==null) return [];
  try{ o=JSON.parse(raw); }catch(e){ o=null; }
  try{
    if(o&&typeof o==="object"&&!Array.isArray(o)&&o.ver===JOINING.ver&&Array.isArray(o.list)&&o.list.length>0&&o.list.length<=JOIN_LOG_MAX&&o.list.every((x,j)=>{
      const p=x&&typeof x==="object"&&!Array.isArray(x)?joinPaper(x.paper):null;
      return !!p&&joinNameOk(x.name)&&x.n===joinCount(p)&&joinInt(x.score,0,x.n)&&Number.isFinite(x.at)&&(!j||x.at>=o.list[j-1].at); })) return o.list;
  }catch(e){}
  joinDrop(JOIN_LOG_KEY);
  return [];
}
function joinLogAdd(o){
  const list=joinLogGet().concat([{paper:o.paper,name:o.name,score:o.score,n:o.n,at:o.at}]).slice(-JOIN_LOG_MAX);
  try{ localStorage.setItem(JOIN_LOG_KEY,JSON.stringify({ver:JOINING.ver,list:list})); }catch(e){}
}
function joinLogLine(x){ return x.score+' / '+x.n+' ('+Math.round(x.score/x.n*100)+'%), '+(joinPassed(x.score,x.n)?'Passed':'Not passed')+', '+joinWhen(x.at); }
function joinEarlier(rec){ return joinLogGet().filter(x=>x.paper===rec.paper&&x.at<rec.at); }
function joinSame(a,b){ return !!a&&certKeyName(a)===certKeyName(b); }
function joinOther(x){ return "an attempt under another name, "+joinWhen(x.at); }
function joinTriesText(rec){
  const ea=joinEarlier(rec); if(!ea.length) return "";
  return "Attempt "+(ea.length+1)+" of this assessment on this device. Earlier: "+ea.map(x=>joinSame(x.name,rec.name)?x.name+", "+joinLogLine(x):joinOther(x)).join("; ")+".";
}
function joinRunPut(run){ try{ localStorage.setItem(JOIN_RUN_KEY,JSON.stringify(run)); }catch(e){ JOIN_NOSAVE=run.id; } }
function joinRunSave(id,picks){
  if(JOIN_NOSAVE===id) return;
  const r=joinRunGet(); if(!r||r.id!==id||r.tab!==JOIN_TAB) return;
  r.picks=picks; joinRunPut(r);
}
/* a stored result made ready to show: percent and pass are worked out again */
function joinRec(o){
  const p=joinPaper(o.paper);
  return {ver:o.ver,paper:p.id,kind:p.kind,attempt:p.attempt,title:p.title,name:o.name,score:o.score,n:o.n,pct:Math.round(o.score/o.n*100),
    passed:joinPassed(o.score,o.n),secs:joinSecs(p,o.missed),missed:o.missed,startedAt:o.startedAt,at:o.at};
}

/* ── the box ── */
function joinBuild(){
  const box=$("#joinBox"); if(!box) return;
  box.addEventListener("click",joinClick);
  box.addEventListener("input",e=>{ const i=e.target.id; if(i==="joinName"){ JOIN_NAME=JOIN_ME=e.target.value; const h=joinKept(); if(h!==JOIN_KEPT) $("#joinKept").innerHTML=JOIN_KEPT=h; } else if(i==="joinTrainer") JOIN_TRAINER=e.target.value; else if(i==="joinResumeName") return $("#joinResumeErr").hidden=true; else if(i!=="joinCode") return; $("#joinErr").hidden=true; });
  box.addEventListener("keydown",e=>{ const i=e.target.id; if(e.key==="Enter"&&/^join(Name|Trainer|Code|ResumeName)$/.test(i)){ e.preventDefault(); i==="joinCode"?joinStart():i==="joinResumeName"?joinResume():joinSend(); } });
  JOIN_OTP=clPendingGet(JOIN_OTP_KEY); const v=joinOtp(); if(v) joinPick(v);
  joinDraw();
  const cb=$("#certBody");
  if(cb&&!$("#gkWipe")){ cb.parentNode.insertAdjacentHTML("beforeend",'<p class="certnote" id="gkWipeRow">On a shared computer, use this when you finish: <button class="linkbtn" id="gkWipe">Remove my Gurukul data from this device</button></p>'); $("#gkWipe").addEventListener("click",()=>gkWipe()); }
}
/* your own results show only when you type your name in Step 3 (JOIN_ME), not for a name this page filled in */
function joinKept(){
  const raw=joinLastGet(), last=raw?joinRec(raw):null, log=joinLogGet(), me=certCleanName(JOIN_ME), own=x=>joinSame(me,x.name); let h="";
  if(last) h+=own(last)?'<div class="certaccess'+(last.passed?'':' used')+'" id="joinLast"><span>Last result on this device: <b>'+esc(last.name)+'</b>, '+esc(last.title)+', '+last.score+' / '+last.n+' ('+last.pct+'%), '+(last.passed?'Passed':'Not passed')+', '+esc(joinWhen(last.at))+'.</span><button class="linkbtn" id="joinLastShow">Show it</button><button class="linkbtn" id="joinLastClear">Remove it</button></div>'
    :'<div class="certaccess" id="joinLast"><span>Last result on this device: '+esc(joinOther(last))+'. Is it yours? Choose who you are in Step 1, then type the same full name in Step 3 to see it.</span><button class="linkbtn" id="joinLastClear">Remove it</button></div>';
  if(log.length>1||(log.length&&!last)) h+='<details class="certnote" id="joinLog"><summary>All results on this device ('+log.length+')</summary>'+log.slice().reverse().map(x=>'<div>'+(own(x)?esc(x.name)+', '+esc(joinPaper(x.paper).title)+', '+esc(joinLogLine(x)):esc(capFirst(joinOther(x))))+'</div>').join("")+'<button class="linkbtn" id="joinLogClear">Remove all results from this device</button></details>';
  return h;
}
/* the OTP request that waits for its code: {email,name,paper,rid,until}. Kept for this browser tab only */
function joinOtp(){ const v=JOIN_OTP; return v&&v.until>Date.now()&&joinPaper(v.paper)?v:null; }
function joinOtpSet(v){ JOIN_OTP=v; JOIN_EDIT=false; JOIN_ME=""; clPendingSet(v,JOIN_OTP_KEY); }
function joinDraw(){
  const run=joinRunGet(), kind=joinKind(JOIN_KIND), paperOf=a=>JOINING.papers.find(p=>p.kind===JOIN_KIND&&p.attempt===a);
  const w=joinOtp(), v=w&&w.paper===(paperOf(JOIN_ATT)||{}).id?w:null;
  let h='<p>Everyone who joins takes a joining assessment. It shows your level, so your training can be planned. Pass mark: '+JOINING.pass+'%. One question at a time. You see your result at the end.</p>';
  if(run){ const p=joinPaper(run.paper);
    h+='<div class="certaccess" id="joinResume"><span>'+esc(p.title)+' is not finished ('+run.picks.length+' of '+joinCount(p)+' answered). Only the person who started it goes on.</span><label class="fbl" for="joinResumeName">Is it yours? Type the same full name</label><input class="fbin" id="joinResumeName" maxlength="80" autocomplete="off" placeholder="Full name"><button class="btn" id="joinResumeGo">Resume</button><button class="linkbtn" id="joinDiscard">Discard it</button><div class="fberr" id="joinResumeErr" role="alert" hidden></div></div>'; }
  h+='<div id="joinKept">'+(JOIN_KEPT=joinKept())+'</div>';
  h+='<span class="fbl">Step 1: who are you?</span><div class="certtiles six" id="joinKinds">'+JOINING.kinds.map(k=>'<button class="certtile'+(k.id===JOIN_KIND?' on':'')+'" data-jk="'+k.id+'" aria-pressed="'+(k.id===JOIN_KIND)+'"><span class="ctk">'+esc(k.who)+'</span><b>'+esc(k.name)+'</b></button>').join("")+'</div>';
  h+='<div id="joinPick"'+(kind?'':' hidden')+'>';
  if(kind){
    const step=s=>'<span>'+(/^(Pass|Fail)/.test(s)?'<b>'+esc(s)+'</b>':esc(s))+'</span>';
    h+='<div id="joinFlow"><span class="fbl">How it works for you</span>'+kind.flow.map(r=>'<div class="jflow">'+r.map(step).join(IC.arw)+'</div>').join("")+
      '<p class="certnote">'+(kind.id==="fresher"?'A fresher takes no test on day one. Training comes first. ':'')+'If the second assessment is not passed, your trainer and manager decide the next step.</p></div>'+
      '<span class="fbl">Step 2: which assessment?</span><div class="certrow" id="joinAtt">'+
      [["first","First assessment"],["second","Second assessment, after refresher training"]].map(a=>'<button class="btn'+(JOIN_ATT===a[0]?'':' ghost')+'" data-ja="'+a[0]+'" aria-pressed="'+(JOIN_ATT===a[0])+'">'+a[1]+' ('+joinCount(paperOf(a[0]))+' questions)</button>').join("")+'</div>'+
      '<p class="certnote">Take the second assessment only after refresher training, when your trainer tells you.</p>'+
      (v&&!JOIN_EDIT?
      '<p class="clsent" id="joinWait">If <b>'+esc(v.email)+'</b> is an approved trainer, an OTP for <b>'+esc(v.name)+'</b> has been sent there. Ask your trainer for it. It works until '+new Date(v.until).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})+', for one attempt at this assessment.</p>'+
      '<label class="fbl" for="joinCode">Step 5: type the OTP</label><div class="clrow"><input class="fbin" id="joinCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit OTP"><button class="btn" id="joinStart">Start the assessment</button></div><p class="cllinks"><button class="linkbtn" id="joinChange">Change name or email ID, or send a new OTP</button></p>':
      '<label class="fbl" for="joinName">Step 3: your full name (it goes on your result)</label><input class="fbin" id="joinName" maxlength="80" autocomplete="off" placeholder="Full name">'+
      '<label class="fbl" for="joinTrainer">Step 4: your trainer\'s email ID</label><div class="clrow"><input class="fbin" id="joinTrainer" type="email" maxlength="120" autocomplete="off" placeholder="Trainer email ID"><button class="btn" id="joinSend">Send OTP</button></div>'+
      '<p class="certnote">The OTP goes to your trainer, not to you. Ask your trainer for it. One OTP starts one attempt.'+(v?' <button class="linkbtn" id="joinHave">I have the OTP</button>':'')+'</p>')+
      '<div class="fberr" id="joinErr" role="alert" hidden></div>';
  }
  h+='</div><p class="certnote">You need an OTP from your trainer to start. Your result is sent to that trainer by email when you finish, and it is kept on this device. Show the result screen to your trainer too. <button class="linkbtn" data-priv>Privacy</button></p>';
  const body=$("#joinBody"); body.innerHTML=h; body.hidden=false;
  const nm=$("#joinName"); if(nm){ nm.value=JOIN_NAME; $("#joinTrainer").value=JOIN_TRAINER; }
}
function joinErr(m){ const e=$("#joinErr"); if(!e) return m&&toast(m); e.textContent=m; e.hidden=!m; }
function joinPick(v){ const p=joinPaper(v.paper); JOIN_KIND=p.kind; JOIN_ATT=p.attempt; JOIN_NAME=v.name; JOIN_TRAINER=v.email||""; }
function joinClick(e){
  const b=e.target.closest("button"); if(!b) return;
  const d=b.dataset, id=b.id;
  if(d.jk){ JOIN_KIND=d.jk; JOIN_ATT=""; joinDraw(); const x=$('#joinKinds [data-jk="'+JOIN_KIND+'"]'); if(x) x.focus(); }
  else if(d.ja){ JOIN_ATT=d.ja; joinDraw(); const x=$('#joinAtt [data-ja="'+JOIN_ATT+'"]'); if(x) x.focus(); }
  else if(id==="joinStart") joinStart();
  else if(id==="joinSend") joinSend();
  else if(id==="joinChange"){ JOIN_EDIT=true; joinDraw(); $("#joinName").focus(); }
  else if(id==="joinHave"){ JOIN_EDIT=false; joinDraw(); const c=$("#joinCode"); if(c) c.focus(); }
  else if(id==="joinResumeGo") joinResume();
  else if(id==="joinDiscard"){ if(confirm("Discard this unfinished assessment? The answers given so far are removed.")){ joinDrop(JOIN_RUN_KEY); joinDraw(); } }
  else if(id==="joinLastShow"){ const o=joinLastGet(); if(o&&joinSame(certCleanName(JOIN_ME),o.name)) joinShow(joinRec(o),null); else joinDraw(); }
  else if(id==="joinLastClear"){ joinDrop(JOIN_LAST_KEY); joinDraw(); }
  else if(id==="joinLogClear"){ if(confirm("Remove all joining assessment results from this device? Do this only if your trainer has seen them.")){ joinDrop(JOIN_LOG_KEY); joinDrop(JOIN_LAST_KEY); joinDraw(); } }
  else if(id==="joinPrint"){ if(JOIN_REC) joinPrint(JOIN_REC); }
  else if(id==="joinCopy"){ if(JOIN_REC) copy(joinText(JOIN_REC)); }
  else if(id==="joinClose") joinBack();
  else if(id==="joinAgain"){ const r=JOIN_REC; if(!r) return; if(joinRunGet()) return toast("Another assessment is not finished on this device"); joinBack(); joinPick({paper:r.paper,name:r.name,email:r.trainer}); JOIN_EDIT=true; joinDraw(); joinErr("A new attempt needs a new OTP from your trainer. Press Send OTP."); }
}
function joinBack(keep){
  JOIN_ID=JOIN_NAME=JOIN_ME=JOIN_TRAINER=""; JOIN_REC=null;
  if(keep!==true) $("#joinArea").innerHTML=""; else { const w=$("#joinWho"); if(w) w.remove(); }
  joinDraw();
}
/* a lock or a sign-out: see tools/code-notes.md */
function joinLock(){ joinOtpSet(null); if(JOIN_ID) JOIN_NAME=JOIN_TRAINER=""; else joinBack(); }
const joinSay=m=>joinErr(m.replace(/supervisor/g,"trainer"));
async function joinSend(){
  const p=JOINING.papers.find(x=>x.kind===JOIN_KIND&&x.attempt===JOIN_ATT);
  if(!p) return joinErr("Choose who you are and which assessment first.");
  const name=certCleanName($("#joinName").value), tb=$("#joinTrainer"), to=tb.value.trim().toLowerCase();
  if(!name){ joinErr("Type your full name first. It goes on your result."); $("#joinName").focus(); return; }
  if(to.length>120||!JOIN_MAIL_RE.test(to)){ joinErr("Type your trainer's full email ID."); tb.focus(); return; }
  if(joinRunGet()) return joinErr("An assessment is not finished on this device. Resume it or discard it first.");
  if(typeof otpCall!=="function") return joinErr("Gurukul was just updated. Reload this page in a few minutes.");
  const old=joinOtp(), j=await otpCall({action:"otp-send",purpose:"join",email:to,name:name,paper:p.id},$("#joinSend"),joinSay,Object.assign({},CL_MSG,{"no-name":"Type your full name first. It goes on your result."})); if(!j) return;
  if(j.ok) joinOtpSet({email:to,name:name,paper:p.id,rid:j.rid,until:Date.now()+(j.minutes||10)*60000});
  else if(j.error==="wait"&&old&&old.email===to&&old.paper===p.id&&joinSame(old.name,name)) JOIN_EDIT=false;
  else return;
  joinPick({paper:p.id,name:name,email:to}); joinDraw(); const c=$("#joinCode"); if(c) c.focus();
}
async function joinStart(){
  const v=joinOtp(), c=$("#joinCode"), code=c.value.replace(/\D/g,"");
  if(!v){ joinDraw(); return joinErr("That OTP has expired. Send a new OTP."); }
  if(code.length!==6){ joinErr("Type the 6-digit OTP from your trainer."); c.focus(); return; }
  if(joinRunGet()) return joinErr("An assessment is not finished on this device. Resume it or discard it first.");
  const j=await otpCall({action:"otp-verify",email:v.email,code:code,rid:v.rid},$("#joinStart"),joinSay); if(!j) return;
  if(!j.ok){ if(/^(expired|too-many)$/.test(j.error)){ const m=$("#joinErr").textContent; joinOtpSet(null); joinDraw(); joinErr(m); } return; }
  joinOtpSet(null);
  /* the ordinary approval of an older script only starts this attempt: it is ended at the script and dropped */
  if(j.kind!=="join") gkOff(j);
  joinBegin(joinPaper(v.paper),certCleanName(j.trainee)||v.name,v.email,j.kind==="join"?j.approval:"");
}
function joinBegin(p,name,to,ap){
  const run={id:Math.random().toString(36).slice(2,10)+Date.now().toString(36),ver:JOINING.ver,paper:p.id,name:name,startedAt:Date.now(),picks:[],tab:JOIN_TAB,trainer:to||"",ap:ap||undefined};
  JOIN_NAME=JOIN_TRAINER=""; joinRunPut(run); joinRun(run);
}
function joinResume(){
  const run=joinRunGet(), i=$("#joinResumeName"), e=$("#joinResumeErr"); if(!run||!i) return joinDraw();
  const me=certCleanName(i.value);
  if(!joinSame(me,run.name)){ e.textContent=me?"This attempt was started under another name. Type the name just as it was typed at the start.":"Type your full name first."; e.hidden=false; i.focus(); return; }
  run.tab=JOIN_TAB; joinRunPut(run); joinRun(run);
}
function joinRun(run){
  const p=joinPaper(run.paper);
  JOIN_ID=run.id; JOIN_REC=null;
  $("#joinBody").hidden=true;
  $("#joinArea").innerHTML='<p class="certnote" id="joinWho"><b>'+esc(run.name)+'</b> · '+esc(p.title)+' · Pass mark '+JOINING.pass+'% · Your answers are saved on this device as you go.</p><div id="joinQuiz"></div>';
  mountQuiz($("#joinQuiz"),()=>joinQs(p),()=>joinBack(true),p.title,null,null,{quiet:true,noStop:true,resume:run.picks,
    onPick:pk=>joinRunSave(run.id,pk),
    owns:()=>JOIN_NOSAVE===run.id||(r=>!!r&&r.id===run.id&&r.tab===JOIN_TAB)(joinRunGet()),
    result:picks=>joinResultHTML(joinFinish(run,picks),picks),
    wire:()=>{ const w=$("#joinWho"); if(w) w.remove(); }});
}
function joinFinish(run,picks){
  const missed=[]; picks.forEach((x,i)=>{ if(x.pick!==x.q.correct) missed.push(i); });
  const lg=joinLogGet(), at=Math.max(Date.now(),lg.length?lg[lg.length-1].at+1:0);
  const o={ver:JOINING.ver,paper:run.paper,name:run.name,score:picks.length-missed.length,n:picks.length,missed:missed,startedAt:run.startedAt,at:at};
  joinDrop(JOIN_RUN_KEY);
  try{ localStorage.setItem(JOIN_LAST_KEY,JSON.stringify(o)); }catch(e){}
  joinLogAdd(o);
  JOIN_ID=""; JOIN_NOSAVE="";
  const rec=JOIN_REC=joinRec(o);
  rec.trainer=run.trainer||"";
  try{ joinReport(rec,rec.trainer,run.ap); }catch(e){}
  return rec;
}
/* picks: the answers just given, or null for a kept result */
function joinResultHTML(rec,picks){
  const p=joinPaper(rec.paper), qs=picks?null:joinQs(p);
  const tries=joinTriesText(rec), sn=JOIN_SENT&&JOIN_SENT.at===rec.at?JOIN_SENT:null;
  const miss=picks?picks.filter(x=>x.pick!==x.q.correct):rec.missed.map(i=>({q:qs[i],pick:-1}));
  return '<div id="joinResult" data-pass="'+(rec.passed?1:0)+'"><div class="result"><div class="big">'+rec.score+' / '+rec.n+'</div><div class="pct">'+rec.pct+'% correct · pass mark '+JOINING.pass+'%</div><h3>'+(rec.passed?'Passed':'Not passed')+'</h3></div>'+
    '<div class="verdict '+(rec.passed?'ok':'no')+'" id="joinNextStep">'+esc(joinNext(rec.kind,rec.attempt,rec.passed))+'</div>'+
    '<p id="joinMeta">Name: <b>'+esc(rec.name)+'</b> · '+esc(rec.title)+' · Finished: '+esc(joinWhen(rec.at))+'</p>'+
    (tries?'<p class="certnote" id="joinTries">'+esc(tries)+'</p>':'')+
    (rec.secs.length?'<div class="areas" id="joinSecs"><h4>Score by section</h4>'+rec.secs.map(s=>{ const ap=Math.round(s[1]/s[2]*100); return '<div class="arearow'+(joinPassed(s[1],s[2])?'':' weak')+'"><span>'+esc(s[0])+'</span><b>'+s[1]+' / '+s[2]+' · '+ap+'%</b><span class="abar"><i style="width:'+ap+'%"></i></span></div>'; }).join("")+'</div>':'')+
    '<p class="certnote" id="joinShow"><b>Show this screen to your trainer.</b> You can also print it or copy it. To see it here again, choose who you are in Step 1, then type the same full name in Step 3.</p>'+
    '<p class="certnote" id="joinSent" role="status"'+(sn?'>'+JOIN_SENT_TEXT[sn.s]:' hidden>')+'</p>'+
    (miss.length?'<div class="misslist"><h4>Questions to review ('+miss.length+')</h4>'+miss.map(missRowHTML).join("")+'</div>':'')+
    '<div class="certrow"><button class="btn ghost" id="joinPrint">'+IC.print+'Print or save as PDF</button><button class="btn ghost" id="joinCopy">'+IC.copy+'Copy result as text</button><button class="btn ghost" id="joinAgain">Take this assessment again</button><button class="btn" id="joinClose">Close</button></div></div>';
}
function joinShow(rec,picks){
  JOIN_REC=rec; $("#joinBody").hidden=true;
  const a=$("#joinArea"); a.innerHTML='<div class="dq">'+joinResultHTML(rec,picks)+'</div>'; a.scrollIntoView({behavior:"smooth",block:"start"});
}
function joinPrint(rec){
  const tries=joinTriesText(rec), qs=joinQs(joinPaper(rec.paper)), sig=["Trainer signature","Candidate signature","Date"];
  printHTML('<div class="qasheet"><div class="phead"><span><b>Purview Gurukul</b> · joining assessment result</span><span>'+esc(joinWhen(rec.at))+'</span></div>'+
    '<h1>Joining assessment result: '+esc(rec.name)+'</h1>'+
    '<p class="pmeta">'+esc(rec.title)+' · Score: <b>'+rec.score+' / '+rec.n+'</b> ('+rec.pct+'%) · Pass mark '+JOINING.pass+'% · Result: <b>'+(rec.passed?'Passed':'Not passed')+'</b></p>'+
    '<p>'+esc(joinNext(rec.kind,rec.attempt,rec.passed))+'</p>'+(tries?'<p>'+esc(tries)+'</p>':'')+
    (rec.secs.length?'<table><tr><th>Section</th><th>Right</th><th>Out of</th><th>Percent</th></tr>'+rec.secs.map(s=>'<tr><td>'+esc(s[0])+'</td><td>'+s[1]+'</td><td>'+s[2]+'</td><td>'+Math.round(s[1]/s[2]*100)+'%</td></tr>').join("")+'</table>':'')+
    (rec.missed.length?'<table><tr><th>No.</th><th>Questions to review</th><th>Right answer</th></tr>'+rec.missed.map(i=>'<tr><td>'+(i+1)+'</td><td>'+qs[i].q+'</td><td>'+esc(qs[i].options[qs[i].correct])+'</td></tr>').join("")+'</table>':'<p>No question was missed.</p>')+
    '<div class="certsign">'+sig.map(s=>'<div><span class="sgv"></span>'+s+'</div>').join("")+'</div></div>');
}
function joinText(rec){
  const qs=joinQs(joinPaper(rec.paper)), L=[];
  L.push("Purview Gurukul: joining assessment result","Name: "+rec.name,"Assessment: "+rec.title,"Finished: "+joinWhen(rec.at),
    "Score: "+rec.score+" / "+rec.n+" ("+rec.pct+"%), pass mark "+JOINING.pass+"%","Result: "+(rec.passed?"Passed":"Not passed"),joinNext(rec.kind,rec.attempt,rec.passed));
  const tries=joinTriesText(rec); if(tries) L.push(tries);
  if(rec.secs.length){ L.push("","Score by section:"); rec.secs.forEach(s=>L.push("- "+s[0]+": "+s[1]+" / "+s[2]+" ("+Math.round(s[1]/s[2]*100)+"%)")); }
  if(rec.missed.length){ L.push("","Questions to review ("+rec.missed.length+"):"); rec.missed.forEach(i=>L.push((i+1)+". "+stripHtml(qs[i].q.replace(/<br>/g," "))+" Right answer: "+qs[i].options[qs[i].correct])); }
  return L.join("\n");
}
function joinReport(rec,to,ap){
  if(!JOIN_SEND||!to||typeof callScript!=="function") return Promise.resolve(null);
  const st=JOIN_SENT={at:rec.at,s:0};
  const done=ok=>{ st.s=ok?1:2; const e=$("#joinSent"); if(e&&!e.hidden&&JOIN_REC&&JOIN_REC.at===rec.at) e.textContent=JOIN_SENT_TEXT[st.s]; };
  return callScript({action:"join-result",trainer:to,name:rec.name,paper:rec.paper,score:rec.score,n:rec.n,startedAt:rec.startedAt,at:rec.at,tries:joinEarlier(rec).length+1,approval:ap||undefined},30000)
    .then(j=>{ done(!!j&&j.ok===true); return j; }).catch(()=>{ done(false); return null; });
}

/* ── Dashboard extras: joining results, Check a certificate, entries of no project ── */
function dashExtra(){
  let m=$("#dashMore");
  if(!m){ const ps=$$("#dashBody>p.certnote"); if(!ps.length) return;
    m=document.createElement("div"); m.id="dashMore"; ps[ps.length-1].before(m);
    m.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; if(b.id==="ccGo") ccCheck(); else if(b.dataset.del) dashRemove(b.dataset.del); }); }
  if(DASH.error||!dashAccess()){ DASH.joins=null; m.innerHTML=""; return; }
  const lab=(t,c)=>'<label class="fbl">'+t+c+'</label>';
  if(!$("#ccGo")) m.innerHTML='<div id="dashJoinBox"></div><div class="bhead"><h3>Check a certificate</h3></div><div class="dpanel"><p class="certnote">Type the details as they are printed on the certificate. The check code and its date are at the bottom, after the certificate number.</p><div class="certrow">'+
    lab('Name','<input class="fbin" id="ccName" maxlength="80" autocomplete="off">')+
    lab('Certificate','<select class="fbin" id="ccKey">'+CERT_DEFS.filter(d=>d.kind!=="qa").map(d=>'<option value="'+esc(d.k)+'">'+esc(dashKeyLabel(d.k))+'</option>').join("")+'</select>')+
    lab('Score in percent','<input class="fbin" id="ccPct" type="number" min="0" max="100">')+
    lab('Date next to the code','<input class="fbin" id="ccDay" type="date">')+
    lab('Check code','<input class="fbin" id="ccCode" maxlength="14" autocomplete="off">')+
    '<button class="btn" id="ccGo">Check</button></div><p class="certnote" id="ccOut" role="status"></p></div><div id="dashOther"></div>';
  const J=DASH.joins; let h="";
  if(isObj(J)&&Array.isArray(J.list)){
    const rows=J.list.slice(0,40).filter(x=>isObj(x)&&joinInt(x.n,1,999)&&joinInt(x.s,0,x.n)).map(x=>{ const p=joinPaper(dashStr(x.p)), at=Date.parse(dashStr(x.t));
      return '<li><span class="dav sm">'+esc(dashInitials(dashStr(x.name)))+'</span><div><b>'+esc(dashStr(x.name))+'</b><span class="dmeta">'+esc(p?p.title:dashStr(x.p))+' · self-reported'+(x.m===0?' · no email':'')+'</span></div><span class="dpct">'+x.s+' / '+x.n+' ('+Math.round(x.s/x.n*100)+'%) · '+(joinPassed(x.s,x.n)?'Passed':'Not passed')+'</span><span class="dmeta">'+(isNaN(at)?'':esc(joinWhen(at)))+'</span></li>'; });
    h='<div class="bhead"><h3>Joining assessments</h3><span id="dashJoinN">'+(Number(J.n)||0)+' received</span></div><div class="dpanel"><ul class="drecent" id="dashJoins">'+(rows.join("")||'<li class="dmeta">No joining assessment results have been received yet.</li>')+
      '</ul></div><p class="certnote">These scores are self-reported: they come from the candidate\'s browser and are not verified. Ask the candidate to show you the result screen.</p>';
  }
  $("#dashJoinBox").innerHTML=h;
  const known=dashItems().map(x=>x.id), odd=Object.keys(DASH.projects).filter(id=>known.indexOf(id)<0);
  $("#dashOther").innerHTML=odd.length?'<div class="bhead"><h3>Other saved entries</h3></div><div class="dpanel">'+odd.map(id=>'<div class="certrow"><span>'+esc(id)+'</span><button class="linkbtn" data-del="'+esc(id)+'" aria-label="Remove '+esc(id)+'">Remove</button></div>').join("")+'<p class="certnote">These entries belong to no project or track on this page.</p></div>':"";
}

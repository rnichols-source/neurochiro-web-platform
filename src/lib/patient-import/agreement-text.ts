// Generated from /workspace/plans/patient-import/build_agreement.py (Draft v0.2). Edit there, then regenerate.
// Text must be reviewed by a licensed attorney before PATIENT_IMPORT_ENABLED is turned on.
export type TextBlock = { kind: 'h1' | 'h2' | 'p'; value: string }
export type ListBlock = { kind: 'ul' | 'ol' | 'box'; value: string[] }
export type TableBlock = { kind: 'table'; value: string[][] }
export type AgreementBlock = TextBlock | ListBlock | TableBlock

export function isListBlock(block: AgreementBlock): block is ListBlock {
  return block.kind === 'ul' || block.kind === 'ol' || block.kind === 'box'
}

export function isTableBlock(block: AgreementBlock): block is TableBlock {
  return block.kind === 'table'
}

export const AGREEMENT_BLOCKS: AgreementBlock[] = [
 {
  "kind": "p",
  "value": "This Practice Member Data Agreement (the \"Agreement\") is between **Aligned Ventures, LLC**, a South Carolina limited liability company doing business as NeuroChiro (\"NeuroChiro,\" \"we,\" or \"us\"), and the chiropractic practice named on the signature page (the \"Office\" or \"you\"). It applies whenever the Office gives NeuroChiro a list of its patients so NeuroChiro can invite those patients to create accounts on the NeuroChiro platform. It adds to, and does not replace, the Office's NeuroChiro Pro Membership Agreement."
 },
 {
  "kind": "h1",
  "value": "Key terms at a glance"
 },
 {
  "kind": "box",
  "value": [
   "• You send us only patients who are OK being contacted, and only the columns listed in Section 3.",
   "• We use the list for one purpose: inviting those patients to NeuroChiro on your behalf and linking the ones who accept to your office. We never sell it, and we never use it to market other doctors, partners, or products to them.",
   "• We protect the data as your HIPAA business associate (Exhibit A) and tell you if it is ever exposed.",
   "• Patients decide. Nobody gets an active account until they accept the invitation, and anyone can opt out or ask us to delete their information at any time.",
   "• You are responsible for the accuracy of the list and for having the permissions and consents it needs. If that turns out to be wrong, you cover the cost (Section 10).",
   "• South Carolina law applies.",
   "This summary is for convenience only. If anything in it differs from the full terms below, the full terms control."
  ]
 },
 {
  "kind": "h1",
  "value": "1. Definitions"
 },
 {
  "kind": "ul",
  "value": [
   "**Patient File:** any list, spreadsheet, CSV, or other data about the Office's patients that the Office uploads to NeuroChiro.",
   "**Practice Member:** a person listed in a Patient File.",
   "**Patient Data:** all information in a Patient File, plus the fact that each Practice Member is a patient of the Office.",
   "**Invitation:** the email (and, only where Section 5 allows, the text message) NeuroChiro sends a Practice Member asking them to activate a NeuroChiro account.",
   "**Pending Record:** the Patient Data for a Practice Member who has not activated an account.",
   "**Activated Account:** a NeuroChiro account that a Practice Member has created or claimed by accepting an Invitation and agreeing to NeuroChiro's Terms of Service and Privacy Policy.",
   "**Authorized User:** each doctor, office manager, or staff member the Office allows to use its NeuroChiro doctor portal, each with their own login.",
   "**HIPAA:** the Health Insurance Portability and Accountability Act of 1996, the HITECH Act, and their regulations at 45 C.F.R. Parts 160 and 164. Capitalized terms used but not defined here (such as Protected Health Information or PHI, Breach, Security Incident, and Unsecured PHI) have their HIPAA meanings.",
   "**Business Day:** Monday through Friday, excluding U.S. federal holidays."
  ]
 },
 {
  "kind": "h1",
  "value": "2. What NeuroChiro will and will not do with Patient Data"
 },
 {
  "kind": "p",
  "value": "NeuroChiro will use Patient Data only to (the \"Permitted Uses\"):"
 },
 {
  "kind": "ol",
  "value": [
   "(a) create Pending Records linked to the Office;",
   "(b) send each Practice Member an Invitation that names the Office and explains how to activate an account;",
   "(c) send no more than two reminder Invitations, the last no later than 30 days after the first;",
   "(d) link each Activated Account to the Office as that member's home office, so the Office can share care resources with the member through the platform;",
   "(e) show the Office, in its portal, the status of each Practice Member it uploaded (invited, activated, opted out, or deleted);",
   "(f) operate, secure, back up, troubleshoot, and support the platform;",
   "(g) prepare counts and statistics that do not identify any person (for example, \"40 invited, 17 activated\"); and",
   "(h) comply with the law."
  ]
 },
 {
  "kind": "p",
  "value": "NeuroChiro will **not**:"
 },
 {
  "kind": "ul",
  "value": [
   "sell, rent, trade, or share Patient Data with anyone other than the subcontractors described in Exhibit A;",
   "use Pending Records to advertise or market any product, service, partner offer, store item, or other doctor;",
   "show a Pending Record to any other doctor, or refer or transfer a Practice Member to another doctor;",
   "add a Practice Member to any newsletter or marketing list unless that person opts in after activating;",
   "enter Patient Data into artificial intelligence tools or use it to train any model."
  ]
 },
 {
  "kind": "p",
  "value": "Once a Practice Member activates an account, their use of NeuroChiro is governed by NeuroChiro's Terms of Service and Privacy Policy and by the choices they make in their own account. Information a member adds to their own account after activating belongs to that member and is not Patient Data."
 },
 {
  "kind": "h1",
  "value": "3. Allowed columns (data minimization)"
 },
 {
  "kind": "p",
  "value": "A Patient File may contain **only** the columns below. NeuroChiro's upload tool will refuse or discard any other column. The template is in Exhibit B."
 },
 {
  "kind": "table",
  "value": [
   [
    "Column",
    "Required?",
    "How NeuroChiro uses it"
   ],
   [
    "first_name",
    "Required",
    "Greeting in the Invitation; name on the account"
   ],
   [
    "last_name",
    "Required",
    "Name on the account; matching duplicates"
   ],
   [
    "email",
    "Required",
    "Sending the Invitation and reminders; account login"
   ],
   [
    "mobile_phone",
    "Optional",
    "Text Invitation, only if sms_consent is \"yes\" (Section 5)"
   ],
   [
    "zip_code",
    "Optional",
    "Showing nearby resources once the member activates"
   ],
   [
    "sms_consent",
    "Optional (\"yes\" or blank)",
    "Your certification that the patient gave the text consent described in Section 5"
   ],
   [
    "sms_consent_date",
    "Required if sms_consent is \"yes\"",
    "Record of when that consent was given"
   ]
  ]
 },
 {
  "kind": "p",
  "value": "**Never include:** dates of birth; Social Security, driver's license, insurance, member, chart, or account numbers; diagnoses, symptoms, conditions, or reasons for care; visit dates, treatment notes, X-rays, scans, or images; payment or card information; or free-text notes of any kind."
 },
 {
  "kind": "p",
  "value": "**Never include anyone who:** is under 18; has asked the Office not to share their information or not to be contacted; or is deceased."
 },
 {
  "kind": "h1",
  "value": "4. What the Office promises"
 },
 {
  "kind": "p",
  "value": "Each time the Office uploads a Patient File, the Office represents and warrants that:"
 },
 {
  "kind": "ol",
  "value": [
   "(a) every Practice Member is a current or former patient of the Office, and the Patient Data is accurate and current to the best of the Office's knowledge;",
   "(b) the Office has the legal right to give the Patient Data to NeuroChiro for the Permitted Uses under HIPAA, South Carolina law, and every other law that applies to it, and doing so is consistent with the Office's Notice of Privacy Practices and any patient authorizations the Office has obtained or is required to obtain;",
   "(c) no Practice Member has opted out of communications from the Office, asked to be on a do-not-contact list, or obtained an agreed restriction that this disclosure would violate;",
   "(d) the Office has every consent Section 5 requires for the emails and texts NeuroChiro will send on its behalf;",
   "(e) the Patient File contains only the columns allowed in Section 3 and no one listed in the \"never include\" rules; and",
   "(f) the person accepting this Agreement and each person who uploads a Patient File is authorized to do so for the Office."
  ]
 },
 {
  "kind": "p",
  "value": "If the Office learns that any of these statements is not true for a Practice Member, it will mark that person as \"remove\" in the portal or email NeuroChiro within 2 Business Days. NeuroChiro will then stop contacting that person and delete their Pending Record."
 },
 {
  "kind": "h1",
  "value": "5. Emails and texts to Practice Members"
 },
 {
  "kind": "h2",
  "value": "Emails (CAN-SPAM)"
 },
 {
  "kind": "ul",
  "value": [
   "Invitations come from a NeuroChiro address and name the Office. Each one includes NeuroChiro's postal address {{POSTAL_ADDRESS}} and a working unsubscribe link.",
   "NeuroChiro honors unsubscribes immediately in its system and in all cases within 10 Business Days.",
   "The Office is responsible for having its patients' permission to be contacted by NeuroChiro on the Office's behalf."
  ]
 },
 {
  "kind": "h2",
  "value": "Texts (TCPA)"
 },
 {
  "kind": "ul",
  "value": [
   "NeuroChiro will text a Practice Member **only** if the Patient File marks sms_consent \"yes\" with a date. Otherwise the Practice Member receives email only.",
   "By marking \"yes,\" the Office certifies that the Practice Member gave prior express written consent, meeting the Telephone Consumer Protection Act (47 U.S.C. 227) and the FCC's rules, to receive text messages from or on behalf of the Office, including through NeuroChiro, at that number.",
   "Texts identify NeuroChiro and the Office, include STOP and HELP instructions, and contain no health information beyond the Office's name. NeuroChiro sends texts only between 8 a.m. and 8 p.m. in the recipient's local time (or the Office's time zone if the recipient's is unknown) and does not place voice or prerecorded calls.",
   "The Office will keep records of each text consent for at least 4 years and give NeuroChiro a copy within 5 Business Days of a request."
  ]
 },
 {
  "kind": "h2",
  "value": "Opt-outs and pausing"
 },
 {
  "kind": "ul",
  "value": [
   "NeuroChiro passes every unsubscribe and STOP back to the Office's portal. The Office will not upload a person again after they opt out.",
   "NeuroChiro may decline or pause any Invitation, or an entire Patient File, if bounce, complaint, or opt-out rates suggest the list was not collected with proper consent (for example, more than 5% of emails bouncing or more than 0.3% marked as spam)."
  ]
 },
 {
  "kind": "h1",
  "value": "6. Patient choices: opting out, access, and deletion"
 },
 {
  "kind": "ul",
  "value": [
   "Any Practice Member may ignore or decline the Invitation, unsubscribe, reply STOP, or email support@neurochiro.co to ask NeuroChiro to delete their information, at any time and at no cost.",
   "When a Practice Member asks to be deleted, NeuroChiro deletes their Pending Record within 30 days and keeps only a minimal suppression entry (a scrambled, one-way version of their email and phone) so they are not invited again. The Office sees the change in its portal.",
   "Pending Records that are never activated are deleted automatically 90 days after the first Invitation.",
   "If a Practice Member asks NeuroChiro to see, correct, or receive an accounting of their PHI under HIPAA, NeuroChiro forwards the request to the Office within 10 Business Days, and the Office responds as HIPAA requires (see Exhibit A).",
   "Members with Activated Accounts can delete their accounts as described in NeuroChiro's Privacy Policy."
  ]
 },
 {
  "kind": "h1",
  "value": "7. Security and logins"
 },
 {
  "kind": "p",
  "value": "NeuroChiro stores Patient Data in its hosted database in U.S. data centers, encrypted in transit and at rest, with access controls that limit each Pending Record to the Office's Authorized Users and to NeuroChiro administrators, and with a log of every import and deletion. The Office agrees to:"
 },
 {
  "kind": "ul",
  "value": [
   "upload Patient Files only through the import tool in the NeuroChiro doctor portal, never by email, text, direct message, or shared drive;",
   "give each Authorized User their own login, give portal access only to people who need it, and limit each person to the features their job requires;",
   "remove an Authorized User's access the same day they leave the Office or no longer need it; and",
   "tell NeuroChiro within 2 Business Days if it suspects that any portal login has been misused or compromised."
  ]
 },
 {
  "kind": "h1",
  "value": "8. HIPAA business associate terms"
 },
 {
  "kind": "p",
  "value": "Exhibit A (Business Associate Addendum) is part of this Agreement. It applies to the extent the Office is a HIPAA covered entity (or a business associate of one). Even if the Office is not a covered entity, NeuroChiro will handle all Patient Data with the safeguards described in Exhibit A. If this Agreement and Exhibit A conflict about PHI, Exhibit A controls."
 },
 {
  "kind": "h1",
  "value": "9. Fees and relationship"
 },
 {
  "kind": "ul",
  "value": [
   "Importing Practice Members is included in the Office's NeuroChiro membership at no additional charge.",
   "Neither party pays the other anything for Patient Data or for any patient, referral, or activation. NeuroChiro does not buy or sell patient lists.",
   "The parties are independent contractors. Nothing here creates a partnership, joint venture, employment, or agency relationship."
  ]
 },
 {
  "kind": "h1",
  "value": "10. The Office covers NeuroChiro for bad or unconsented data (indemnification)"
 },
 {
  "kind": "p",
  "value": "The Office will indemnify, defend, and hold harmless NeuroChiro, Aligned Ventures, LLC, and their owners, employees, and contractors from all claims, demands, fines, penalties, damages, losses, and costs (including reasonable attorneys' fees, statutory damages under the TCPA or similar laws, regulator penalties, and the cost of any required breach notifications) arising from:"
 },
 {
  "kind": "ol",
  "value": [
   "(a) Patient Data that is inaccurate, incomplete, or that the Office did not have the right to share;",
   "(b) any missing or defective consent, authorization, or permission, including text consents certified under Section 5;",
   "(c) any column or person the Office included that Section 3 does not allow;",
   "(d) the Office's violation of this Agreement, Exhibit A, or any law; or",
   "(e) the acts or omissions of the Office's Authorized Users, including former staff whose access the Office did not remove."
  ]
 },
 {
  "kind": "p",
  "value": "NeuroChiro will indemnify the Office from third-party claims to the extent caused by NeuroChiro using or disclosing Patient Data in violation of this Agreement or Exhibit A, subject to Section 11."
 },
 {
  "kind": "p",
  "value": "The party seeking protection must give prompt written notice of the claim, let the other party control the defense, and cooperate reasonably. Neither party may settle a claim in a way that admits fault for, or imposes obligations on, the other party without that party's written consent."
 },
 {
  "kind": "h1",
  "value": "11. Limitation of liability"
 },
 {
  "kind": "ul",
  "value": [
   "To the maximum extent the law allows, NeuroChiro's total liability arising out of or relating to this Agreement and Exhibit A combined will not exceed the membership fees the Office paid NeuroChiro in the 12 months before the event that gave rise to the claim.",
   "Neither party is liable to the other for indirect, incidental, special, punitive, or consequential damages, or for lost profits, even if told they were possible.",
   "These limits do not apply to the Office's obligations under Section 10, or to either party's fraud or willful misconduct.",
   "The platform is provided \"as is.\" NeuroChiro does not promise that any Practice Member will receive, open, or accept an Invitation."
  ]
 },
 {
  "kind": "h1",
  "value": "12. Term and termination"
 },
 {
  "kind": "ul",
  "value": [
   "This Agreement starts when the Office accepts it and continues while the Office has an active NeuroChiro membership. It ends automatically when the membership ends.",
   "Either party may end this Agreement at any time with 30 days' written notice.",
   "NeuroChiro may suspend imports or Invitations, or end this Agreement immediately, if it reasonably believes the Office has violated Section 3, 4, or 5, or Exhibit A.",
   "The Office may end this Agreement immediately if NeuroChiro materially breaches Exhibit A and does not fix the breach within 30 days of written notice.",
   "When this Agreement ends: NeuroChiro stops all Invitations; deletes all Pending Records within 30 days and confirms that in writing; and removes the Office link from Activated Accounts unless the member chooses to keep the Office as their home office. Activated Accounts themselves belong to the members and are not deleted. Copies in routine backups are overwritten on the normal backup cycle up to 35 days and stay protected under Exhibit A until then.",
   "Sections 6, 10, 11, 13, and the return, destruction, and protection duties in Exhibit A survive after this Agreement ends."
  ]
 },
 {
  "kind": "h1",
  "value": "13. General terms"
 },
 {
  "kind": "ul",
  "value": [
   "**Governing law and disputes.** This Agreement is governed by the laws of the State of South Carolina, without regard to its conflict of laws rules, and by HIPAA where it applies. Before filing any claim, both parties will try in good faith to resolve the dispute for 30 days after written notice of it. Any unresolved dispute must be brought in the state or federal courts located in Greenville County, South Carolina, and each party consents to those courts.",
   "**Notices.** Notices must be in writing and sent by email: to the Office, at the email on the signature page; to NeuroChiro, at support@neurochiro.co. Breach and security notices under Exhibit A also go to that email.",
   "**Electronic acceptance.** Clicking \"I agree\" after entering a name and title, or typing a name in the signature field, is a signature with the same legal effect as a handwritten one under the South Carolina Uniform Electronic Transactions Act and the federal E-SIGN Act.",
   "**Changes.** NeuroChiro may update this Agreement with at least 30 days' written notice. The Office must accept the updated version before its next upload. If the Office does not accept, it may end this Agreement under Section 12.",
   "**Order of precedence.** For Patient Data, Exhibit A controls over this Agreement, and this Agreement controls over the Pro Membership Agreement. The Membership Agreement's rule against submitting PHI through the platform does not apply to Patient Files uploaded through the import tool under this Agreement. It still applies to every other part of the platform.",
   "**Assignment.** The Office may not assign this Agreement without NeuroChiro's written consent. NeuroChiro may assign it to a successor to its business with notice to the Office, if the successor agrees to be bound by Exhibit A.",
   "**Entire agreement, severability, waiver.** This Agreement, its exhibits, and the Pro Membership Agreement are the entire agreement about Patient Data. If any part is unenforceable, the rest stays in effect. Not enforcing a term is not a waiver of it."
  ]
 },
 {
  "kind": "h1",
  "value": "EXHIBIT A"
 },
 {
  "kind": "h2",
  "value": "BUSINESS ASSOCIATE ADDENDUM"
 },
 {
  "kind": "p",
  "value": "This Business Associate Addendum (\"BAA\") is between the Office (the \"Covered Entity\") and Aligned Ventures, LLC d/b/a NeuroChiro (the \"Business Associate\"). It is intended to meet 45 C.F.R. 164.308(b), 164.314(a), 164.502(e), and 164.504(e). It applies to PHI the Business Associate creates, receives, maintains, or transmits for the Covered Entity under the Practice Member Data Agreement (the \"Agreement\")."
 },
 {
  "kind": "h2",
  "value": "A1. Permitted uses and disclosures"
 },
 {
  "kind": "ul",
  "value": [
   "The Business Associate may use and disclose PHI only (a) for the Permitted Uses in Section 2 of the Agreement; (b) as required by law; (c) for its own proper management and administration or to carry out its legal responsibilities, as allowed by 45 C.F.R. 164.504(e)(4); and (d) to create de-identified information under 45 C.F.R. 164.514, used only for the counts and statistics in Section 2(g).",
   "The Business Associate will limit its uses, disclosures, and requests to the minimum necessary.",
   "The Business Associate will not sell PHI, will not use or disclose PHI for marketing, and will not use or disclose PHI in any way that would violate HIPAA if done by the Covered Entity."
  ]
 },
 {
  "kind": "h2",
  "value": "A2. Safeguards"
 },
 {
  "kind": "ul",
  "value": [
   "The Business Associate will use appropriate administrative, physical, and technical safeguards, and will comply with Subpart C of 45 C.F.R. Part 164 (the Security Rule) for electronic PHI, to prevent any use or disclosure not allowed by this BAA."
  ]
 },
 {
  "kind": "h2",
  "value": "A3. Reporting and breach notification"
 },
 {
  "kind": "ul",
  "value": [
   "The Business Associate will report to the Covered Entity any use or disclosure of PHI not allowed by this BAA, any Security Incident it becomes aware of, and any Breach of Unsecured PHI, without unreasonable delay and in no case later than 10 Business Days after discovery.",
   "A Breach report will include, to the extent known, the identity of each affected person and the other information the Covered Entity needs under 45 C.F.R. 164.410 and 164.404. The Business Associate will supplement the report as more information becomes available.",
   "This BAA serves as notice of ongoing, unsuccessful attempts that do not result in unauthorized access, such as pings, port scans, and blocked log-in attempts. No further report of those is required.",
   "The Business Associate will take reasonable steps to reduce any harmful effect of a use or disclosure it knows violates this BAA.",
   "Unless the parties agree otherwise in writing, the Covered Entity sends any notices required to individuals, HHS, and the media. If a Breach was caused by the Business Associate, the Business Associate will reimburse the Covered Entity's reasonable, documented cost of legally required notifications, subject to Section 11 of the Agreement."
  ]
 },
 {
  "kind": "h2",
  "value": "A4. Subcontractors"
 },
 {
  "kind": "ul",
  "value": [
   "The Business Associate will make sure any subcontractor that creates, receives, maintains, or transmits PHI for it agrees in writing to the same restrictions and conditions that apply to the Business Associate, as required by 45 C.F.R. 164.502(e)(1)(ii) and 164.308(b)(2).",
   "Current subcontractors that may handle Patient Data: Supabase (database, login, and file storage); Vercel (website and application hosting); Amazon Web Services (Amazon SES, for Invitation emails); and Quo (text messages). Text messages are limited to the Office's name and an activation link because SMS is not a covered service under Quo's BAA. An up-to-date list is available on request."
  ]
 },
 {
  "kind": "h2",
  "value": "A5. Individual rights"
 },
 {
  "kind": "ul",
  "value": [
   "The Business Associate does not maintain a Designated Record Set for the Covered Entity. If it receives a request to access (45 C.F.R. 164.524) or amend (164.526) PHI, it will forward the request to the Covered Entity within 10 Business Days and will make any amendment the Covered Entity directs.",
   "The Business Associate will document disclosures of PHI as needed for an accounting under 45 C.F.R. 164.528 and provide that information to the Covered Entity within 15 Business Days of a request.",
   "To the extent the Business Associate carries out any of the Covered Entity's obligations under Subpart E of 45 C.F.R. Part 164 (the Privacy Rule), it will comply with the requirements that apply to that obligation."
  ]
 },
 {
  "kind": "h2",
  "value": "A6. Government access"
 },
 {
  "kind": "ul",
  "value": [
   "The Business Associate will make its internal practices, books, and records relating to PHI available to the Secretary of Health and Human Services to determine compliance with HIPAA."
  ]
 },
 {
  "kind": "h2",
  "value": "A7. Covered Entity obligations"
 },
 {
  "kind": "ul",
  "value": [
   "The Covered Entity will tell the Business Associate about any limitation in its Notice of Privacy Practices, any restriction it has agreed to, and any change in or revocation of a patient's permission, to the extent it affects the Business Associate's use or disclosure of PHI.",
   "The Covered Entity will not ask the Business Associate to use or disclose PHI in any way HIPAA would not allow if done by the Covered Entity."
  ]
 },
 {
  "kind": "h2",
  "value": "A8. Term, termination, return, and destruction"
 },
 {
  "kind": "ul",
  "value": [
   "This BAA lasts as long as the Agreement, and its protections continue for as long as the Business Associate keeps any PHI.",
   "If the Business Associate materially breaches this BAA, the Covered Entity may end the Agreement if the breach is not cured within 30 days of written notice.",
   "When the Agreement ends, the Business Associate will return or destroy all PHI received from the Covered Entity within 30 days and confirm that in writing on request. If return or destruction is not feasible (for example, copies in routine backups until they are overwritten), the Business Associate will extend this BAA's protections to that PHI and limit further use and disclosure to the purposes that make return or destruction infeasible."
  ]
 },
 {
  "kind": "h2",
  "value": "A9. Interpretation"
 },
 {
  "kind": "ul",
  "value": [
   "Any ambiguity will be resolved to permit compliance with HIPAA. The parties will amend this BAA as needed to keep up with changes in HIPAA. Nothing in this BAA gives any rights to anyone other than the parties."
  ]
 },
 {
  "kind": "h1",
  "value": "EXHIBIT B"
 },
 {
  "kind": "h2",
  "value": "PATIENT FILE TEMPLATE AND UPLOAD CONFIRMATION"
 },
 {
  "kind": "p",
  "value": "Save as a .csv file with exactly these column headers in the first row. Example rows are fictional."
 },
 {
  "kind": "table",
  "value": [
   [
    "first_name",
    "last_name",
    "email",
    "mobile_phone",
    "zip_code",
    "sms_consent",
    "sms_consent_date"
   ],
   [
    "Jordan",
    "Sample",
    "jordan@example.com",
    "(864) 555-0100",
    "29650",
    "yes",
    "2026-10-14"
   ],
   [
    "Casey",
    "Example",
    "casey@example.com",
    "",
    "29651",
    "",
    ""
   ]
  ]
 },
 {
  "kind": "p",
  "value": "**Confirmation shown before every upload** (the Office must tick each box):"
 },
 {
  "kind": "ol",
  "value": [
   "Everyone in this file is a current or former patient of our office, and is 18 or older.",
   "Our office has the right to share this information with NeuroChiro and to have NeuroChiro invite these patients on our behalf.",
   "Nobody in this file has opted out of contact from our office.",
   "Every \"yes\" in sms_consent reflects written text consent we can produce on request.",
   "This file contains only the columns in the template. No health, insurance, birth date, or ID information."
  ]
 }
]

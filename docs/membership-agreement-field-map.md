# Signature field map

Source agreement version: 2026-12-02b.
Coordinates use the PDF origin at the bottom left of a US Letter page (612 x 792 points). DocuSign's API often wants inches from the top left; those columns are included.

Fillable PDF pages: 7. Template PDF pages: 7. Pages 1-5 are the agreement text. Page 6 is the fill-in and initials page. Page 7 is the signature page. Field coordinates below are the same in both PDFs.

The live path is built-in signing on neurochiro.co, which already stores an ESIGN/UETA audit trail and emails a signed PDF with a certificate of completion. This map is only for the static PDF, if you ever want to upload the template to a signing tool.

| Field name | Label | Type | Page | X (pt) | Y from bottom (pt) | W (pt) | H (pt) | X (in) | Y from top (in) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `plan_monthly` | Monthly: $199/mo, 6-month commitment | checkbox | 6 | 54 | 645.0 | 12 | 12 | 0.75 | 1.875 |
| `plan_annual` | Annual: $1,990/yr, save $398 | checkbox | 6 | 54 | 627.0 | 12 | 12 | 0.75 | 2.125 |
| `founding_promo_rate` | Founding / Promo Rate (completed by NeuroChiro) | text | 6 | 54 | 577.0 | 504.0 | 16 | 0.75 | 2.764 |
| `full_name` | Full name (print) | text | 6 | 54 | 541.0 | 246.0 | 16 | 0.75 | 3.264 |
| `credentials` | Credentials (e.g., DC) | text | 6 | 312.0 | 541.0 | 246.0 | 16 | 4.333 | 3.264 |
| `practice_name` | Practice / clinic name | text | 6 | 54 | 505.0 | 504.0 | 16 | 0.75 | 3.764 |
| `address` | Practice street address | text | 6 | 54 | 469.0 | 504.0 | 16 | 0.75 | 4.264 |
| `city` | City | text | 6 | 54 | 433.0 | 231.8 | 16 | 0.75 | 4.764 |
| `state` | State | text | 6 | 297.8 | 433.0 | 110.9 | 16 | 4.137 | 4.764 |
| `postal_code` | ZIP | text | 6 | 420.7 | 433.0 | 110.9 | 16 | 5.843 | 4.764 |
| `license_number` | License number | text | 6 | 54 | 397.0 | 246.0 | 16 | 0.75 | 5.264 |
| `license_states` | License state(s) | text | 6 | 312.0 | 397.0 | 246.0 | 16 | 4.333 | 5.264 |
| `email` | Email address | text | 6 | 54 | 361.0 | 246.0 | 16 | 0.75 | 5.764 |
| `phone` | Phone number | text | 6 | 312.0 | 361.0 | 246.0 | 16 | 4.333 | 5.764 |
| `website` | Website (optional) | text | 6 | 54 | 325.0 | 246.0 | 16 | 0.75 | 6.264 |
| `instagram` | Instagram (optional) | text | 6 | 312.0 | 325.0 | 246.0 | 16 | 4.333 | 6.264 |
| `initial_renewal` | I understand my membership renews automatically until I cancel, and that the monthly plan has a 6-month minimum commitment (Sections 2 and 8). | checkbox | 6 | 54 | 279.0 | 12 | 12 | 0.75 | 6.958 |
| `initial_likeness` | I grant the name and likeness license in Section 7, and I understand unposted clips are cancelled if I cancel (Section 5). | checkbox | 6 | 54 | 249.0 | 12 | 12 | 0.75 | 7.375 |
| `initial_liability` | I have read the Limitation of Liability and Indemnification terms (Sections 11 and 12). | checkbox | 6 | 54 | 230.0 | 12 | 12 | 0.75 | 7.639 |
| `agreed` | I agree to the agreement | checkbox | 6 | 54 | 211.0 | 12 | 12 | 0.75 | 7.903 |
| `esign_consent` | I consent to sign electronically | checkbox | 6 | 54 | 193.0 | 12 | 12 | 0.75 | 8.153 |
| `signature` | Member signature (type full name or sign) | text | 7 | 54 | 639.0 | 292.3 | 32 | 0.75 | 1.681 |
| `date` | Date | text | 7 | 362.3 | 639.0 | 181.4 | 32 | 5.032 | 1.681 |
| `printed_name` | Printed name | text | 7 | 54 | 603.0 | 292.3 | 16 | 0.75 | 2.403 |
| `neurochiro_signature` | NeuroChiro  -  Dr. Raymond Nichols, for Aligned Ventures, LLC | text | 7 | 54 | 549.0 | 292.3 | 28 | 0.75 | 2.986 |
| `neurochiro_date` | Date | text | 7 | 362.3 | 549.0 | 181.4 | 28 | 5.032 | 2.986 |

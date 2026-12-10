# Design reference (Figma)

Source: Figma file `5sojLJqM6laYQxgKLAwNyr` ("PaySplit (Copy)"), page **Web App design** (node `1:8`).
The Figma Starter plan allows about 20 MCP reads a month, so read these notes and the
screenshots in `context/screens/` before asking Figma again. Read on 2026-12-09.

## Where things are (node ids)

The web frames are 1440 px wide, inside the **User Flow** section (`6455:16468`):

| Flow | Section | Frames |
| --- | --- | --- |
| Auth (modals over the landing page) | `6101:33312` | Login modal `6016:25416`, Register modal `6016:25789`, OTP modal `6016:26064`, "what's next" modal `6026:26835` |
| KYC | `6101:33313` | `6096:31261`, `6101:32131`, `6517:12778`, `6101:32361`, `6101:32605`, `6412:10465` |
| Dashboard | `6101:33314` | `6003:23263` (main), `6170:43282`, `6170:43778`, `6517:11974`, `6510:11399` |
| Setup checklist | `6113:34493` | `6113:34494`, `6138:36796`, `6142:38264`, `6148:38951`, `6156:39916`, `6142:37575` |
| Split rules | `6170:43030` | `6057:29667`, `6170:42046` |
| Transactions | `6170:44387` | List `6049:27749`, Receipt `6170:44388` |
| My wallet / destinations | `6170:44875` | `6049:28190`, `6451:13405`, Create wallet `6170:44876`, `6239:54200`, `6451:14445`, `6245:55273` |
| Profile and settings | `6184:45478` | `6187:45479` |
| Analytics | `6211:49391` | `6211:49392` |

Admin is in **Section 3** (`6649:8611`): Admin login `6640:7833`, Overview `6464:17770`,
Manage users `6464:19586` (+ `6497:6526`, `6560:14249`, `6560:15035`, `6560:16571`, `6634:6464`, `6640:8085`),
Settings `6464:20118`. Other pages: Style guide `1:5`, Icons `1:7`, Landing page `1:2`.

## Tokens

Implemented in `src/styles/tokens.css`. Figma values:

- Font: **Inter**. Headings 24/28 Medium; body 16/24 Regular; labels 14/20 Medium; supporting text 14/20 Regular.
- Text: charcoal `#171918`, Gray/700 `#344054` (labels), Gray/600 `#475467` (supporting), Gray/500 `#667085` (placeholder), `#6c6c6c` (footer prompt).
- Brand blue `#33a7f5` (buttons, links, active tab, logo in the nav). **Fails AA with white text (2.6:1)**, so code uses `--primary: #0b72c0` (5.0:1) and keeps `--brand` for the logo only.
- Borders: Gray/300 `#d0d5dd` (inputs; code darkens to `#8a94a6` for 3:1), Gray/200 `#e4e7ec`, `#e4e4e4`, `#e2e3de`.
- Status: red `#af4b4b` on `#f7eded`; green `#589e67` on `#eef5f0` (green text needs darkening to about `#3d7a4b` for AA).
- Radius: 12 px inputs, buttons, icon buttons; 20 px modals and cards.
- Shadows: xs `0 1px 2px rgb(16 24 40 / 0.05)` on inputs and buttons; xl `0 20px 24px -4px rgb(16 24 40 / 0.1), 0 8px 8px -4px rgb(16 24 40 / 0.04)` on modals.
- Sizes: inputs and primary buttons 60 px tall; nav bar 63 px with 36 px side padding; icon buttons 40 px.

## Components seen

- **Auth modal** (540 px wide): logo mark 48 px, title, supporting line, fields with 16 px gaps, a full-width divider, then a 60 px primary button and a "Don't have an account? Create One" line. Login also shows "Remember for 30 days" and "Forgot password".
- **App navigation**: logo mark (brand blue, 30 px) + "Paysplit" left; tabs centred (Dashboard, Transactions, Destination, Split Rules), active tab semibold with a 4 px blue bar; right side has search, notifications and a profile chip (avatar + first name), each 40 px with a 12 px radius.
- Icons are **Vuesax** (bold and linear). The logo mark is Vuesax "forbidden" bold.

## KYC (read 2026-12-10)

Screens: `context/screens/kyc-flow-overview.png` (all six frames) and `kyc-identity.png` (identity step at 1440 px).
Layout: "Complete KYC" title with a Dashboard / Onboarding breadcrumb; one 20 px-radius card holding a light-blue
stepper panel (illustration, then Profile Basics, Identity Verification, Biometrics Liveness) and a form panel
with a "Previous" bar. Identity has a Nigeria / International region choice, a BVN/NIN segmented control and one
input. Liveness shows a circular camera frame with a green ring and "Take shot". Approval is a modal
("Identity Approved", "Continue to Setup Checklist").

Code differences: no International option (only Nigeria is supported), no "Skip step" (KYC can't be skipped), the
stepper icon is a Lucide user icon instead of the 3D illustration, approval shows inline instead of as a modal,
and the selfie step asks for the camera only after "Start camera".

## Deliberate differences in code

- Auth screens are full pages with a centred card, not modals over the landing page, and have no close button.
- Register asks for a password (the API needs one) and email only, not "email or phone number".
- Buttons say what they do ("Sign in", "Create account") instead of "Confirm".
- "Remember for 30 days", "Forgot password", search and notifications are left out until those features exist.

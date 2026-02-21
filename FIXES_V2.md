# FIXES_V2.md — HarvestHub Redesign & Bug Fix Pass

Read this entire file before touching a single line of code.
Execute every section in order. Do not skip sections.
After completing each numbered fix, write a one-line confirmation comment in code before moving to the next.

---

## FIX 1 — Firebase Phone Auth (Real OTP + Fallback Test Numbers)

### 1A — Make Real OTP Work

Audit the current Firebase Phone Auth implementation against these requirements:

1. `RecaptchaVerifier` must be initialized ONCE per component mount using `useRef` — not recreated on every button click. Multiple initializations cause silent failures.

```typescript
const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

useEffect(() => {
  recaptchaRef.current = new RecaptchaVerifier(auth, 'send-otp-btn', {
    size: 'invisible',
    callback: () => {}
  });
  return () => recaptchaRef.current?.clear();
}, []);
```

2. Phone number must be E.164 format before passing to Firebase. Prepend +91 automatically:
```typescript
const formatted = '+91' + phoneNumber.replace(/\D/g, '').slice(-10);
```

3. In Firebase Console → Authentication → Settings → Authorized Domains — add ALL of these:
   - localhost
   - 127.0.0.1
   - Your Vercel live URL (e.g. harvesthub.vercel.app)
   Without this, Firebase throws auth/unauthorized-domain silently.

4. In Firebase Console → Authentication → Sign-in method → Phone → must be ENABLED.

### 1B — Add Firebase Test Phone Numbers (For Demo)

Firebase supports whitelisted test numbers that bypass real SMS — critical for demo stability.

Add these in Firebase Console → Authentication → Sign-in method → Phone → Scroll to "Phone numbers for testing":

```
+91 9000000001  →  OTP: 123456   (Demo Farmer — Paddy, Warangal, RED supply pressure)
+91 9000000002  →  OTP: 123456   (Demo Farmer — Cotton, viability_days=2, EMERGENCY state)
+91 9000000003  →  OTP: 123456   (Demo Buyer — 3 pre-seeded listings)
```

Show these test credentials visibly on the /auth page for demo mode only:
```
// Add this below the OTP input during development/demo:
<div className="demo-credentials">
  <p>Demo Farmer: +91 9000000001 / OTP: 123456</p>
  <p>Emergency Demo: +91 9000000002 / OTP: 123456</p>
  <p>Demo Buyer: +91 9000000003 / OTP: 123456</p>
</div>
```

Make this block visible only when NODE_ENV !== 'production' OR add a SHOW_DEMO_CREDENTIALS=true env flag.

### 1C — Proper Error Messages

Handle these errors with exact Telugu-first user messages:

```
auth/unauthorized-domain     → "This device is not authorised. Please use the official app."
auth/invalid-phone-number    → "దయచేసి సరైన 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి." (Please enter a valid 10-digit mobile number.)
auth/too-many-requests       → "చాలా ప్రయత్నాలు జరిగాయి. కొన్ని నిమిషాల తర్వాత మళ్ళీ ప్రయత్నించండి."
auth/code-expired            → "OTP గడువు ముగిసింది. కొత్త OTP కోసం అభ్యర్థించండి."
auth/invalid-verification-code → "తప్పు OTP. దయచేసి మళ్ళీ తనిఖీ చేయండి."
```

---

## FIX 2 — Complete i18n (Telugu + Hindi — No Partial Translation)

### Audit Process
Scan every visible string in the entire app. If ANY string is hardcoded in English and is user-facing, it must be moved to the translation files.

This includes:
- Button labels
- Placeholder text in inputs
- Error messages
- Toast notifications
- Loading text ("Loading...", "Please wait...")
- Badge labels ("Based on X farmers", "Below MSP", "Sell Now", "Wait")
- Status tracker labels ("Harvested", "Stored", "Transported", "Sold")
- Chart axis labels and legends
- Empty state messages ("No buyers found", "No data available")
- Form validation messages
- Dropdown option labels (district names, crop names, soil types)
- AIBox titles and reasoning labels
- Factor breakdown table headers and row labels

### Translation File Structure

`/public/locales/te.json` (Telugu — Primary):
```json
{
  "app_title": "హార్వెస్ట్ హబ్",
  "tagline": "స్మార్ట్‌గా కోయండి. కలిసి కోయండి.",
  "i_am_farmer": "నేను రైతుని",
  "i_am_buyer": "నేను కొనుగోలుదారుని",
  "select_language": "భాషను ఎంచుకోండి",
  "phone_number": "మొబైల్ నంబర్",
  "send_otp": "OTP పంపండి",
  "enter_otp": "OTP నమోదు చేయండి",
  "verify": "ధృవీకరించు",
  "name": "పేరు",
  "district": "జిల్లా",
  "mandal": "మండల్",
  "crop_type": "పంట రకం",
  "variety": "వంగడం",
  "sown_date": "విత్తిన తేదీ",
  "field_size": "పొలం విస్తీర్ణం (ఎకరాలు)",
  "soil_type": "నేల రకం",
  "continue": "కొనసాగించు",
  "dashboard": "డాష్‌బోర్డ్",
  "market": "మార్కెట్",
  "marketplace": "మార్కెట్‌ప్లేస్",
  "profile": "ప్రొఫైల్",
  "logout": "లాగ్అవుట్",
  "based_on_farmers": "{{count}} రైతుల ఆధారంగా",
  "sell_now": "ఇప్పుడు అమ్మండి",
  "wait_days": "{{days}} రోజులు వేచి ఉండండి",
  "emergency_sell": "⚠️ అత్యవసరం — పంటను ఇప్పుడే విక్రయించండి",
  "below_msp": "MSP కంటే తక్కువ",
  "accept_offer": "ఆఫర్‌ని అంగీకరించు",
  "harvest_window": "కోత కిటికీ",
  "sell_decision": "నేను ఇప్పుడు అమ్మాలా?",
  "yield_estimate": "అంచనా దిగుబడి",
  "loading": "లోడ్ అవుతోంది...",
  "unavailable": "సిఫార్సు అందుబాటులో లేదు",
  "supply_pressure": "సరఫరా ఒత్తిడి",
  "viability_days": "{{days}} రోజులు మిగిలి ఉన్నాయి",
  "status_growing": "పెరుగుతోంది",
  "status_harvested": "కోత పూర్తైంది",
  "status_stored": "నిల్వ చేయబడింది",
  "status_transported": "రవాణా చేయబడింది",
  "status_sold": "విక్రయించబడింది",
  "accept_recommendation": "సిఫార్సును అంగీకరించు",
  "get_recommendation": "సిఫార్సు పొందండి",
  "confirm_quantity": "పరిమాణాన్ని నిర్ధారించు",
  "post_listing": "లిస్టింగ్ పోస్ట్ చేయండి",
  "no_buyers": "మీ జిల్లాలో {{crop}} కొనుగోలుదారులు లేరు.",
  "current_price": "ప్రస్తుత ధర",
  "msp_value": "MSP విలువ",
  "price_trend": "ధర ధోరణి",
  "30_days": "30 రోజులు",
  "60_days": "60 రోజులు",
  "90_days": "90 రోజులు",
  "estimated_income": "అంచనా ఆదాయం",
  "actual_income": "వాస్తవ ఆదాయం",
  "profit_delta": "వ్యత్యాసం",
  "demo_credentials": "డెమో క్రెడెన్షియల్స్",
  "factor_viability": "పంట జీవిత కాలం",
  "factor_weather": "వాతావరణం",
  "factor_price": "ధర vs MSP",
  "factor_supply": "సరఫరా ఒత్తిడి",
  "factor_storage": "నిల్వ సామర్థ్యం",
  "factor_transport": "రవాణా లభ్యత",
  "factor_buyer": "కొనుగోలుదారు డిమాండ్"
}
```

`/public/locales/hi.json` (Hindi — Secondary):
Mirror the same keys with Hindi translations. Do not leave any key in English.

`/public/locales/en.json` (English — Tertiary / Fallback):
Mirror the same keys in English. This is the fallback if a key is missing in te or hi.

### Implementation Rule
Use `useTranslations()` from next-intl on every component.
Search the entire codebase for hardcoded English strings and replace every single one.
After replacing, do a final grep: `grep -r '"[A-Z][a-z]' app/` — any remaining hardcoded capitalized English strings in JSX are untranslated and must be fixed.

---

## FIX 3 — Language Selection on Opening Page

Move language selection to the very first screen (`/` — role select page).

New layout for `/`:
```
[App Logo / Title — centred]
[Tagline in selected language]

[Language selector — 3 large toggle chips at top:]
  తెలుగు  |  हिंदी  |  English
(Default: తెలుగు selected)

[Space]

[Two large buttons:]
  నేను రైతుని    (I'm a Farmer)
  నేను కొనుగోలుదారుని   (I'm a Buyer)
```

Selecting a language on this screen:
- Immediately updates all text on the page to the selected language
- Persists language choice to localStorage
- Carries through to /auth and all subsequent pages
- This is the FIRST interaction — get it right

---

## FIX 4 — Complete UI Redesign

### Design Direction: Government Platform Aesthetic
Think: government of India digital services. UMANG app, DigiLocker, PM Kisan portal.
Clean, trustworthy, high-contrast, structured. Not a startup app. Not Material Design bubbles.
Farmers trust official-looking interfaces. Make it feel authoritative and reliable.

### Typography
Replace all current fonts with:
```css
font-family: 'Noto Sans Telugu', 'Noto Sans Devanagari', sans-serif;
```
Import from Google Fonts — these render Telugu and Hindi correctly on Android without system font dependency.

Font sizes (absolute minimums — do not go smaller):
```
Page titles:        24px, bold
Section headings:   18px, bold  
Body text:          16px, regular
Labels / captions:  14px, regular
Button text:        16px, bold
Badge text:         13px, bold
```

### Spacing and Layout
```
Page horizontal padding:    16px
Card padding:               20px
Card margin bottom:         16px
Section spacing:            24px between major sections
Input height:               52px minimum
Button height:              52px minimum
Border radius (cards):      8px (not rounded-xl — government apps use subtle curves)
Border radius (buttons):    6px
Border radius (badges):     4px
```

### Color System (Replace current palette entirely)
```css
:root {
  --primary:          #1A5276;   /* Deep government blue */
  --primary-dark:     #154360;
  --primary-light:    #D6EAF8;
  --success:          #1E8449;   /* Forest green */
  --success-light:    #D5F5E3;
  --warning:          #B7770D;   /* Amber */
  --warning-light:    #FDEBD0;
  --danger:           #922B21;   /* Deep red */
  --danger-light:     #FADBD8;
  --background:       #F0F3F4;   /* Slightly warm grey */
  --card-bg:          #FFFFFF;
  --border:           #D5D8DC;
  --text-primary:     #1B2631;
  --text-secondary:   #566573;
  --text-disabled:    #ABB2B9;
  --divider:          #EAECEE;
}
```

### Card Design
```css
.farmer-card {
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.farmer-card .card-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--primary);
  padding-bottom: 12px;
  border-bottom: 2px solid var(--primary-light);
  margin-bottom: 16px;
}
```

### Buttons
```css
.btn-primary {
  background: var(--primary);
  color: white;
  font-size: 16px;
  font-weight: 700;
  height: 52px;
  width: 100%;
  border-radius: 6px;
  border: none;
  letter-spacing: 0.3px;
}

.btn-secondary {
  background: transparent;
  color: var(--primary);
  border: 2px solid var(--primary);
  /* same size as primary */
}

.btn-danger {
  background: var(--danger);
  color: white;
}
```

### Remove All Of These
- Emoji icons from navigation and buttons
- Decorative illustrations or clip art
- Gradient backgrounds
- Shadow-heavy cards
- Rounded pill buttons
- Colored section backgrounds (use white cards only)
- Any icon that is not a simple, clean line icon from lucide-react

### Keep These Icons Only (lucide-react)
Allowed: Phone, Check, ChevronDown, ChevronRight, TrendingUp, TrendingDown,
AlertTriangle, Info, BarChart2, Mic, MicOff, LogOut, User, Leaf, ShoppingCart

No other icons. No emoji. No flag images. No custom SVG illustrations.

---

## FIX 5 — Professional Language and Verbatim

Replace all casual, startup-style copy with professional, government-style language.

### Replace These Strings:

| Current (casual) | Replace With (professional) |
|---|---|
| "Harvest Smart. Harvest Together." (keep as tagline only) | As subtitle only — not repeated throughout |
| "AI says..." | "AI-Based Recommendation" |
| "Should I Sell Now?" | "Sell Decision Analysis" |
| "Wow, great choice!" | Remove entirely |
| "Let's get started" | "Proceed" |
| "Oops, something went wrong" | "An error occurred. Please try again." |
| "Loading your data..." | "Loading" |
| "Hey there, Raju!" | "Welcome, [Name]" |
| "Your crops are looking great!" | Remove entirely |
| "No buyers yet 😔" | "No listings available for your crop type in this region." |
| "Accept Offer" | "Accept Buyer Offer" |
| "Get Recommendation" | "Generate Recommendation" |

### Tone Rules
- No exclamation marks in UI copy (except genuine alerts)
- No emoji in UI copy (only in demo credentials box)
- Address farmer by name only in dashboard header — nowhere else
- All alerts: factual and direct. "Crop viability is critical. Immediate harvest recommended." not "Oh no! Your crop is dying!"
- All confirmations: formal. "Offer accepted successfully." not "Done! You're all set!"

---

## FIX 6 — Interactive UI — Display AI/ML Features Visually

The app has powerful AI and ML features. They must be VISIBLE and UNDERSTOOD by anyone who opens the dashboard, not buried in text boxes.

### Dashboard Redesign — Feature Visibility

**Supply Pressure — Make It a Visual Meter:**
```
Instead of just a badge, show:
- A horizontal progress bar (0 to 10 farmers)
- Colour fills: green → yellow → red as count increases
- Large number in center: "8 Farmers"
- Label below: "Harvesting Paddy in your mandal this week"
- Clear threshold markers at 2 (green end) and 5 (red start)
```

**Harvest Recommendation — Show the Logic:**
```
Instead of just a date range, show:
- A small 3-week timeline bar with the recommended week highlighted in green
- Week 1: [████ 8 farmers — avoid]
- Week 2: [██ 3 farmers — caution]  
- Week 3: [█ 1 farmer — RECOMMENDED] ← highlighted
- Price estimate per week alongside each bar
```

**Sell Decision — 7-Factor Visual Breakdown:**
```
Instead of a table, show each factor as a row with:
- Factor name (left)
- Status indicator dot (green/yellow/red)
- Short status text
- Impact arrow (↑ sell sooner, ↓ wait, — neutral)
Make this feel like a checklist a government advisor would show.
```

**Yield Estimate — Show Confidence Range Visually:**
```
Show estimated yield as:
- Large center number: "90 quintals"
- Below it: a simple range bar: |—38—[========90========]—104—|
- Label: "Based on Warangal district average, Kharif 2024"
```

**Market Prices — Enhance the Chart:**
```
On /market:
- Line chart must show MSP as a dotted horizontal reference line
- Shade the area below MSP in light red (danger zone)
- Shade the area above MSP in light green (safe zone)  
- Show current price as a prominent dot on the line
- Add a simple summary above chart: "Current: ₹2,100 | MSP: ₹2,183 | Below MSP ⚠️"
- 30/60/90 day toggle as tab buttons above chart
```

**Profit Tracker — Show It as a Metric Card:**
```
Two numbers side by side:
Estimated Income    |    Actual Income
₹1,98,000          |    ₹2,07,000
                  ▲ ₹9,000 more than expected
```

**Post-Harvest Status Tracker — Visual Pipeline:**
```
Show as a horizontal stepper (not a list):
[Growing] → [Harvested] → [Stored] → [Transported] → [Sold]
Current step: filled circle in primary blue
Completed steps: checkmark in green
Upcoming steps: empty circle in grey
Tap current step to advance — requires confirmation dialog
```

---

## FIX 7 — Buyer Logout Leads to Wrong Page

**Bug:** Logout from buyer dashboard redirects to `/auth?role=farmer` instead of `/auth` or role select.

**Fix:** Logout must always redirect to `/` (role select page) — not to any pre-filled role.

Find the logout function (likely in `/app/buyer/dashboard/page.tsx` or a shared auth hook):
```typescript
// Wrong:
router.push('/auth?role=farmer');

// Correct:
await signOut(auth);
router.push('/');   // Always go to role select — let user choose again
```

Apply this same rule to farmer logout as well — both roles must go to `/` on logout, never to a pre-filled `/auth?role=...`.

---

## FIX 8 — Nuance Audit (Run This Across The Entire Codebase)

After completing all fixes above, run a full nuance audit. Check every single one of these:

**Auth & Navigation:**
- [ ] Farmer logout → goes to `/` (role select)
- [ ] Buyer logout → goes to `/` (role select)
- [ ] Non-authenticated user accessing /dashboard → redirected to `/auth`
- [ ] Authenticated farmer accessing /buyer/dashboard → redirected to /dashboard
- [ ] Authenticated buyer accessing /dashboard → redirected to /buyer/dashboard
- [ ] Language selected on `/` persists through /auth and /onboarding — not reset

**i18n:**
- [ ] Every button label is translated in all 3 languages
- [ ] Every placeholder text is translated
- [ ] Every error message is translated
- [ ] Every toast/notification is translated
- [ ] Crop names in dropdowns are translated (పద్ధి, పత్తి, మొక్కజొన్న, పసుపు, ఎర్ర మిరప)
- [ ] District and mandal names render correctly in all languages
- [ ] Language toggle on /profile changes language immediately without reload
- [ ] Language choice persists after browser refresh (stored in localStorage)

**Data Integrity:**
- [ ] Supply pressure indicator always shows farmer COUNT, never quintal total
- [ ] "Based on X farmers" label is ALWAYS visible on dashboard — not hidden on mobile
- [ ] MSP floor blocks buyer offer acceptance — test with a below-MSP listing
- [ ] viability_days=2 triggers EmergencyBanner on dashboard load without any button press
- [ ] Yield estimate "Confirm Quantity" button sets quantityConfirmed=true in Firestore
- [ ] Post-harvest status advances correctly: each tap moves to next state only
- [ ] Profit tracker only appears after status = "sold"

**UI:**
- [ ] No text smaller than 14px on any screen
- [ ] No horizontal scroll on any page at 360px width
- [ ] All buttons minimum 52px height
- [ ] All inputs minimum 52px height
- [ ] BottomNavBar not visible on /auth, /onboarding, /buyer/dashboard
- [ ] EmergencyBanner is the FIRST visible element on dashboard when active
- [ ] No hardcoded English strings visible to user on any screen
- [ ] No emoji in navigation or buttons (only in demo credentials block)

**Gemini / AI:**
- [ ] All 3 AIBoxes show spinner while loading — not blank
- [ ] All 3 AIBoxes show fallback text on failure — not crash
- [ ] Gemini reasoning renders in currently selected language
- [ ] Emergency override (viability < 3) hides normal recommendation, shows only alert

**Buyer Flow:**
- [ ] Buyer sees only their own listings in "My Listings"
- [ ] Below-MSP warning shows on buyer post-demand form in real time as price is typed
- [ ] Accepted matches appear in buyer's match list within 3 seconds (Firestore listener)

---

## ADDITIONAL SUGGESTED IMPROVEMENTS

These are not bugs but will significantly improve demo quality and judge impression:

**A — Add a Dashboard Header Strip**
```
At very top of /dashboard (below EmergencyBanner if active):
[App name left] [Farmer name right] [Selected language chip far right]
Background: var(--primary), text: white
Height: 56px
This makes it feel like an official portal immediately
```

**B — Add a "How This Works" Tooltip on Supply Pressure**
```
Small (i) info icon next to "Supply Pressure" heading
On tap → bottom sheet appears explaining:
"This shows how many farmers in your mandal plan to harvest the same crop this week.
 More farmers harvesting = lower market prices. We count each farmer equally,
 regardless of farm size."
This directly demonstrates the fairness engine to judges without them having to ask.
```

**C — Add Crop-Specific MSP Reference Card**
```
On /marketplace, above buyer listings:
Small card showing: "Government MSP for [Crop]: ₹X/quintal (2024-25)"
Source: "Ministry of Agriculture, Government of India"
This builds trust and explains why some offers are blocked.
```

**D — Add "Last Updated" Timestamps**
```
On all data that comes from external APIs (mandi prices, weather):
Show: "Last updated: [time]" in Secondary Text below the data
If showing fallback data: "Showing cached data — live prices unavailable"
This is honest and professional — judges will respect it.
```

**E — Add a Simple Regional Map Visual on /market**
```
Not a real map — just a styled list of mandals with colour-coded supply pressure:
Warangal Mandal    [████████] 8 farmers — HIGH
Hanamkonda         [████    ] 4 farmers — MEDIUM  
Kazipet            [██      ] 2 farmers — LOW
This makes the regional coordination concept immediately visible to judges.
```

**F — Loading Skeleton Screens Instead of Spinners**
```
Instead of a spinner for the entire card while AI loads:
Show a skeleton placeholder (grey animated shimmer blocks) matching the card layout.
This looks far more professional and gives the impression of a fast app.
Use the shadcn/ui Skeleton component.
```

**G — Add a "Demo Mode" Banner**
```
If SHOW_DEMO_CREDENTIALS=true:
Show a subtle yellow banner at very top of every page:
"Demo Mode — Using test data. Real SMS OTP available with valid phone numbers."
Judges will appreciate the honesty and it removes confusion about test credentials.
```

---

## Final Step — Deploy and Verify

After all fixes are complete:

1. Run: `npm run build` — fix ALL TypeScript errors and warnings before deploying
2. Deploy to Vercel: `vercel --prod`
3. Test on the live URL on an actual Android device (not browser DevTools)
4. Run the nuance audit checklist in FIX 8 one more time on the live URL
5. Test demo credentials (+91 9000000001, OTP 123456) on live URL
6. Confirm language toggle works on live URL (localStorage persists across reload)
7. Confirm Telugu text renders correctly on Android Chrome without custom font installation

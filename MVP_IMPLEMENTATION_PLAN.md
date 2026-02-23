# WalkPocket Mobile - MVP Implementation Plan

**Goal:** Build foundational iOS app with core walking features and establish complete dev → production → App Store deployment flow.

**Timeline:** 3-4 weeks
**Last Updated:** January 18, 2026
**Current Status:** Phase 2 IN PROGRESS 🔄 - First TestFlight build in progress!

---

## 🎉 MVP COMPLETE - Current Status

### ✅ ALL MVP SCREENS COMPLETE (January 17, 2026)

**Progress:** 100% (5 of 5 MVP screens done)
**Status:** Phase 2 IN PROGRESS - Build & Device Testing

### 🔄 PHASE 2 UPDATE (January 18, 2026)

**TestFlight Submission Progress:**
- [x] EAS CLI installed and configured
- [x] EAS project initialized (daff5413-9f60-4f60-9f2d-ae21b407af11)
- [x] App created in App Store Connect (Pocket Walks)
- [x] Bundle ID registered (com.beaulazear.walkpocket)
- [x] Apple credentials configured (Team: FX99WPY6FG)
- [ ] **First build completing** ⏳
- [ ] Submit to TestFlight
- [ ] Apple review (1-2 days)

**Key Issues Resolved:**
- Fixed app name to be static (no IS_DEV conditional)
- Fixed bundle ID to be hardcoded (no environment conditional)
- Resolved "Could not find target" build errors
- Deleted old provisioning profiles and regenerated

See `TESTFLIGHT_SUBMISSION_GUIDE.md` for complete details.

All core features implemented and tested:
1. ✅ **TodaysWalksScreen** - Walk management with completion/cancellation
2. ✅ **PetsScreen** - Pet list with filtering (Active/Inactive/All) + alphabetical sorting
3. ✅ **PetDetailScreen** - Tabbed interface (Info | Appointments | Invoices) with pet-specific invoice management
4. ✅ **DashboardScreen** - Monthly calendar with appointment indicators
5. ✅ **ProfileScreen** - User profile with stats and pricing
6. ✅ **EarningsScreen** - Global invoice management organized by pet with month filtering

**Recent Enhancements (Session 3 - Jan 17):**
- Added Active/Inactive/All filter to PetsScreen (defaults to Active)
- Implemented alphabetical sorting for pets (A-Z)
- Refactored PetDetailScreen with tab navigation
- Added Invoices tab to PetDetailScreen with mark as paid functionality
- Fixed back button navigation on PetDetailScreen
- Two invoice access patterns now available: pet-centric + global/month-based

---

## Table of Contents
1. [Completed Features](#completed-features)
2. [Technical Architecture](#technical-architecture)
3. [API Integration](#api-integration)
4. [Next Steps - Phase 2](#phase-2-build--device-testing)
5. [App Store Deployment](#app-store-deployment-flow)
6. [Post-MVP Roadmap](#post-mvp-roadmap)

---

## Completed Features

### Infrastructure ✅

- [x] SDK upgraded to Expo 54
- [x] API configured for production backend (https://dog-walking-app.onrender.com)
- [x] Dependencies installed: `react-native-calendars`, `lucide-react-native`, Expo modules
- [x] EAS build configuration created (`eas.json`)
- [x] UserContext with complete API integration
- [x] Navigation structure with stack navigator
- [x] TabBar with 5 tabs (Calendar, Today, Pets, Profile, Settings)
- [x] Safe area handling for notch/home indicator
- [x] Instant tab switching (no animations, Instagram-style)
- [x] Pull-to-refresh on all data screens
- [x] Haptic feedback throughout
- [x] Error handling and logging utilities

---

### 1. Today's Walks Screen ✅ COMPLETE

**File:** `screens/TodaysWalksScreen.js`

**Features:**
- Client-side filtering for today's appointments (recurring + one-time)
- Recurring appointment logic with day-of-week filtering
- Date-specific cancellation checking
- Invoice-based completion status
- Walk cards showing:
  - Pet name, walk type, duration, time slot
  - Address
  - Compensation amount
  - Completion status badge
- Complete walk button → `POST /appointments/:id/complete_day`
- Cancel walk button → `POST /cancellations`
- Daily earnings summary at top
- Walk count display
- Empty state when no walks scheduled
- Pull-to-refresh functionality
- Haptic feedback on interactions

**API Endpoints:**
```
GET /me                                  # Loads all data
POST /appointments/:id/complete_day      # Complete walk
POST /cancellations                      # Cancel walk
```

**Key Implementation:**
- Uses `user.appointments` and `user.invoices` from context
- Filters appointments client-side (matches web app)
- Earnings calculated from invoices where `date_completed` matches today
- Completion determined by checking if invoice exists for today
- Date parsing uses local timezone to avoid UTC bugs

---

### 2. Pets Screen ✅ COMPLETE (Enhanced Jan 17!)

**Files:** `screens/PetsScreen.js`, `screens/PetDetailScreen.js`, `components/PetCard.js`

**Features:**

**Pets List (PetsScreen):**
- Displays all user's pets from `user.pets`
- **NEW: Filter buttons - Active | Inactive | All**
  - Defaults to Active filter on screen load
  - Haptic feedback on filter changes
  - Empty states adapt to selected filter
- **NEW: Alphabetical sorting (A-Z by name)**
  - Case-insensitive
  - Works across all filters
- Pet cards with:
  - Name
  - Birthdate with calculated age
  - Sex (♂/♀)
  - Spayed/neutered status
  - Active/inactive indicator
- Tap pet → navigate to detail view
- Pull-to-refresh
- Empty state
- Dynamic pet count display

**Pet Detail (PetDetailScreen):**
- **NEW: Tab navigation (Info | Appointments | Invoices)**
- Native header with pet name + back button
- Pull-to-refresh across all tabs

**Info Tab:**
- Full pet information:
  - Basic info (name, age, sex, spayed/neutered)
  - Behavioral notes
  - Supplies location
  - Allergies (highlighted in red)
  - Primary address with map icon

**Appointments Tab:**
- Upcoming appointments for this pet
- Date and duration display
- Filtered to future appointments only
- Empty state handling

**Invoices Tab (NEW!):**
- **Total Earnings Summary Card:**
  - Total earnings (all-time for pet)
  - Total paid amount
  - Total unpaid amount
  - Color-coded stats
- **Unpaid Invoices Section:**
  - List of unpaid invoices
  - Each shows: title, date, amount
  - "Mark as Paid" button with confirmation
  - Processing state during API call
  - Haptic feedback
  - Orange accent border
- **Paid Invoices Section:**
  - Collapsible (default collapsed)
  - Shows "Paid Invoices (X)" with count
  - Green checkmark icons
  - Expandable list
- **Badge on Tab:**
  - Shows unpaid count when > 0
  - Warning color for visibility
- Pet-specific invoice filtering
- Real-time updates after marking paid
- Sorted by date descending

**Navigation:**
- Pets → Select Pet → Tabs (Info/Appointments/Invoices)
- Back button configured: "< Pets"
- Swipe-to-go-back gesture enabled
- Slide-from-right animation

**API Endpoints:**
```
GET /me                      # Includes pets and invoices array
GET /appointments?pet_id=X   # Pet-specific appointments
PATCH /invoices/paid         # Mark invoices as paid
```

---

### 3. Dashboard/Calendar Screen ✅ COMPLETE

**File:** `screens/DashboardScreen.js`

**Features:**
- Monthly calendar view using `react-native-calendars`
- Visual indicators:
  - Blue dots = scheduled walks
  - Green dots = completed walks
- Interactive date selection
- Selected date details showing all walks for that day
- Month statistics (total walks, total earnings)
- Upcoming walks section (next 5 walks in 7 days)
- Calendar legend for dot colors
- "Today" button to jump to current date
- Navigation to pet details from walk cards
- Pull-to-refresh functionality
- Reuses same filtering logic as TodaysWalksScreen

**API Endpoints:**
```
GET /me    # Includes appointments and invoices
```

**Implementation Details:**
- Client-side filtering by date range
- Marks dates with blue dots if appointments exist
- Marks dates with green dots if all appointments are completed (invoices exist)
- Calculates monthly totals from invoices
- Filters upcoming walks from appointments where date >= today

---

### 4. Profile Screen ✅ COMPLETE

**File:** `screens/ProfileScreen.js`

**Features:**
- User profile header with avatar, name, email
- **This Month Stats:**
  - Total walks completed (from invoices)
  - Total earnings (from invoices)
  - Training hours logged
- **My Rates section:**
  - Walk duration rates (30/45/60 min)
  - Walk type premiums (solo, training, sibling)
  - Pet sitting daily rate
- Account information (email, member since)
- Actions section:
  - **"View Earnings" button** → navigates to Earnings screen
  - "Edit Profile" button (placeholder)
- Pull-to-refresh functionality

**API Endpoints:**
```
GET /me    # Includes user data, invoices, training_sessions
```

**Implementation Details:**
- Calculates current month stats from invoices
- Displays rates from user object (thirty, fortyfive, sixty, etc.)
- All rates displayed as dollars (not cents)
- Navigation to Earnings screen implemented

---

### 5. Earnings Screen ✅ COMPLETE (NEW!)

**File:** `screens/EarningsScreen.js`

**Features:**
- **Month Selector** with prev/next arrows
  - Navigate between months
  - Displays selected month and year
  - Global filter applied to all invoices

- **Total Earnings Summary Card**
  - Total earnings for month (all pets combined)
  - Total paid
  - Total unpaid
  - Displayed in 3-column grid with icons

- **Invoices Organized by Pet**
  - Each pet with invoices gets their own card
  - Pets sorted alphabetically
  - Only shows pets with invoices for selected month

- **Pet Card (Collapsible)**
  - Pet name as header
  - Subtitle: "X unpaid • Y paid"
  - Total unpaid amount for that pet
  - Expand/collapse chevron
  - Default: expanded

- **Unpaid Invoices Section (per pet)**
  - Always visible when pet is expanded
  - Shows invoice title, date, amount
  - "Mark as Paid" button for each invoice
  - Confirmation dialog before marking paid
  - Orange/warning visual accent
  - Haptic feedback on interaction

- **Paid Invoices Section (per pet)**
  - Collapsible within each pet
  - Default: collapsed
  - Shows invoice title, date, amount
  - Green checkmark icon and success accent
  - Displays paid history

- **Empty States**
  - "No invoices" when no data for month
  - Per-pet empty state if needed

- **Pull-to-Refresh**
  - Refreshes user data including invoices

**API Endpoints:**
```
GET /me                    # Includes invoices array
PATCH /invoices/paid       # Mark invoices as paid (accepts id_array)
```

**Implementation Details:**
- Filters invoices by selected month (client-side)
- Groups invoices by `pet_id`
- Sorts invoices by date descending (newest first)
- Sorts pets alphabetically
- Uses `markInvoicesPaid(invoiceIds)` context method
- Accessed via Profile screen → "View Earnings" button
- Native header with back button
- Two-level collapse system (pet → paid section)
- **Currency Format:** Displays dollars directly (amount.toFixed(2))
- **NOT cents:** Backend stores compensation as decimal dollars

---

### Components Created ✅

```
screens/
├── LoginScreen.js         ✅ Authentication
├── SignupScreen.js        ✅ Registration
├── TodaysWalksScreen.js   ✅ Walk management
├── PetsScreen.js          ✅ Pet list
├── PetDetailScreen.js     ✅ Pet details
├── ProfileScreen.js       ✅ User profile with stats
├── SettingsScreen.js      ✅ Settings/logout
├── DashboardScreen.js     ✅ Monthly calendar
└── EarningsScreen.js      ✅ Invoice management by pet

components/
├── WalkCard.js            ✅ Walk display with status
├── PetCard.js             ✅ Pet list item
├── EmptyState.js          ✅ Reusable empty states
├── TabBar.js              ✅ 5-tab navigation
├── LoadingIndicator.js    ✅ Loading component
└── ErrorBoundary.js       ✅ Error handling
```

---

## Technical Architecture

### Data Flow

```
User Interaction
    ↓
React Component (Screen)
    ↓
UserContext Action Method
    ↓
safeApiCall / safeAuthApiCall (with error handling)
    ↓
Rails API with JWT token
    ↓
Response → Update Context State
    ↓
Re-render UI with new data
```

### Screen Navigation Structure

```
AuthStack (if not logged in):
  ├── LoginScreen
  └── SignupScreen

AppStack (if logged in):
  ├── DashboardScreen      (Tab: Calendar)
  ├── TodaysWalksScreen    (Tab: Today)
  ├── PetsScreen           (Tab: Pets)
  │   └── PetDetailScreen  (Stack push, has back button)
  ├── ProfileScreen        (Tab: Profile)
  │   └── EarningsScreen   (Stack push, has back button)
  └── SettingsScreen       (Tab: Settings)
```

**Navigation Patterns:**
- **Tabs:** Instant switching with no animations (Dashboard, Today, Pets, Profile, Settings)
- **Detail Screens:** Slide-from-right animation with iOS back button and swipe gesture
  - PetDetailScreen (from Pets)
  - EarningsScreen (from Profile)

---

### UserContext Methods ✅ COMPLETE

```javascript
// Authentication
login(username, password)      // POST /login
signup(username, password, name)  // POST /users
logout()                       // Clear token

// User Data
refreshUser()                  // GET /me - loads everything
updateUser(updates)            // PATCH /users/:id

// Appointments
fetchAppointments(params)                // GET /appointments
completeWalk(appointmentId, date)        // POST /appointments/:id/complete_day
cancelWalk(appointmentId, date, note)    // POST /cancellations

// Pets
fetchPets()                    // GET /pets (also in user.pets from /me)

// Invoices & Earnings
fetchInvoices(params)          // GET /invoices
markInvoicesPaid(invoiceIds)   // PATCH /invoices/paid { id_array: [...] }
fetchEarnings(params)          // GET /appointments/my_earnings
```

---

## API Integration

### Backend URL
```
https://dog-walking-app.onrender.com
```

### Authentication
- JWT token stored in AsyncStorage with key `'jwt'`
- Token included in all authenticated requests via Authorization header
- UserContext manages token lifecycle

### Key Endpoints Used

#### GET /me
Returns complete user data with associations.

**Response Structure:**
```json
{
  "id": 1,
  "username": "john_walker",
  "name": "John Walker",
  "email": "john@example.com",
  "email_address": "john@example.com",
  "thirty": 25.00,           // 30-min walk rate (DOLLARS)
  "fortyfive": 35.00,        // 45-min walk rate (DOLLARS)
  "sixty": 45.00,            // 60-min walk rate (DOLLARS)
  "solo_rate": 10.00,        // Solo upcharge (DOLLARS)
  "training_rate": 15.00,    // Training upcharge (DOLLARS)
  "sibling_rate": 5.00,      // Sibling upcharge (DOLLARS)
  "pet_sitting_rate": 50.00, // Pet sitting rate (DOLLARS)
  "created_at": "2023-10-15T...",

  "pets": [
    {
      "id": 1,
      "name": "Max",
      "birthdate": "2020-05-15",
      "sex": "male",
      "spayed_or_neutered": true,
      "primary_address": "123 Main St",
      "behavioral_notes": "Friendly with other dogs",
      "supplies_location": "Closet by front door",
      "allergies": "None",
      "active": true,
      "appointments": [...]  // Pet's appointments
    }
  ],

  "appointments": [
    {
      "id": 1,
      "pet_id": 1,
      "start_time": "2000-01-01T10:00:00.000Z",  // Time only
      "end_time": "2000-01-01T10:30:00.000Z",
      "start_date": "2026-01-01",
      "end_date": null,  // Recurring if null
      "group": true,
      "solo": false,
      "training": false,
      "sibling": false,
      "monday": true,
      "tuesday": false,
      "wednesday": true,
      "thursday": false,
      "friday": true,
      "saturday": false,
      "sunday": false,
      "cancelled": false  // Permanently cancelled
    }
  ],

  "invoices": [
    {
      "id": 123,
      "appointment_id": 1,
      "pet_sit_id": null,
      "pet_id": 1,
      "pet_name": "Max",  // Included in response
      "date_completed": "2026-01-17T00:00:00.000Z",
      "compensation": 35.00,  // DOLLARS (not cents!)
      "paid": false,
      "pending": false,
      "title": "30 Minute Walk - Max",
      "cancelled": false
    }
  ],

  "training_sessions": [...],
  "pet_sits": [...]
}
```

**CRITICAL: All monetary values are in DOLLARS, not cents!**

#### POST /appointments/:id/complete_day
Completes a walk for a specific date.

**Request:**
```json
{
  "date": "2026-01-17"
}
```

**Response:**
```json
{
  "message": "Walk completed",
  "invoice": {
    "id": 124,
    "compensation": 35.00,  // DOLLARS
    "date_completed": "2026-01-17",
    "paid": false
  }
}
```

#### POST /cancellations
Creates a date-specific cancellation.

**Request:**
```json
{
  "appointment_id": 1,
  "date": "2026-01-17",
  "note": "Client requested day off"
}
```

**Response:**
```json
{
  "id": 45,
  "appointment_id": 1,
  "date": "2026-01-17",
  "note": "Client requested day off"
}
```

#### PATCH /invoices/paid
Marks one or more invoices as paid.

**Request:**
```json
{
  "id_array": [123, 124, 125]
}
```

**Response:**
```json
[
  {
    "id": 123,
    "compensation": 35.00,
    "paid": true,
    "date_completed": "2026-01-15"
  },
  {
    "id": 124,
    "compensation": 45.00,
    "paid": true,
    "date_completed": "2026-01-16"
  }
]
```

---

## Critical Implementation Details

### Currency Format ⚠️ IMPORTANT

**Backend Storage:** Compensation stored as **DECIMAL dollars**, not integer cents
**API Returns:** Dollar amounts as decimals (e.g., 35.00, not 3500)
**Display Format:** `$${amount.toFixed(2)}`

**Example:**
```javascript
// ✅ CORRECT
const formatCurrency = (amount) => {
  if (!amount) return '$0.00';
  return `$${amount.toFixed(2)}`;
};

// ❌ WRONG - Do NOT divide by 100
const formatCurrency = (cents) => {
  return `$${(cents / 100).toFixed(2)}`;
};
```

### Date Handling

**CRITICAL: Always parse dates in local timezone**

```javascript
// ✅ CORRECT - Local timezone
const [year, month, day] = dateString.split('-');
const date = new Date(year, month - 1, day);

// ❌ WRONG - UTC timezone (causes day-off-by-one bugs)
const date = new Date(dateString);
```

### Invoice-Based Completion

Walks are completed by creating invoices, not by setting `appointment.completed`:

```javascript
// Check if walk is completed
const isCompleted = (appointment, invoices, date) => {
  return invoices.some(invoice =>
    invoice.appointment_id === appointment.id &&
    invoice.date_completed === date &&
    !invoice.cancelled
  );
};
```

### Recurring Appointment Logic

```javascript
const isAppointmentForDate = (appointment, date) => {
  // Check if permanently cancelled
  if (appointment.cancelled) return false;

  // Check if date-specific cancellation exists
  const isCancelled = cancellations.some(c =>
    c.appointment_id === appointment.id &&
    c.date === dateString
  );
  if (isCancelled) return false;

  // For recurring appointments (end_date is null)
  if (!appointment.end_date) {
    const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'lowercase' });
    return appointment[dayOfWeek] === true;
  }

  // For one-time appointments
  return appointment.start_date === dateString;
};
```

---

## Known Issues & Resolutions

### ✅ RESOLVED

1. **Currency Display Bug** (Fixed Jan 17)
   - Issue: Invoices showing $0.25 instead of $25.00
   - Cause: EarningsScreen was dividing by 100 (treating as cents)
   - Fix: Backend stores dollars, not cents. Removed division.
   - Files: `screens/EarningsScreen.js:65-69`

2. **Back Button Not Working** (Fixed Jan 17 - Session 2)
   - Issue: Back button in Earnings screen header didn't navigate
   - Cause: Global `animation: 'none'` disabled header navigation
   - Fix: Added explicit navigation options to detail screens
   - Files: `App.js:126-136`

3. **PetDetail Back Button** (Fixed Jan 17 - Session 3)
   - Issue: Back button in PetDetailScreen header didn't work
   - Cause: Dynamic title set without headerBackTitle property
   - Fix: Set headerBackTitle in navigation.setOptions()
   - Files: `App.js:125`, `PetDetailScreen.js:41-44`

4. **Currency Bug in Today's Walks** (Fixed Jan 16)
   - Issue: Displaying $1.84 instead of $184.00
   - Cause: Was dividing by 100 (assuming cents)
   - Fix: Backend stores dollars, not cents. Removed division.
   - Files: `TodaysWalksScreen.js`, `WalkCard.js`

5. **Recurring Appointment Timezone Bug** (Fixed Jan 16)
   - Issue: Showing 16 walks instead of 8 on Thursday
   - Cause: `new Date("2026-01-16")` parsed as UTC
   - Fix: Parse in local timezone: `new Date(year, month-1, day)`
   - Files: `TodaysWalksScreen.js:33-47`

6. **Completion Status Bug** (Fixed Jan 16)
   - Issue: Walks not showing as complete even with invoices
   - Cause: Checking `appointment.completed` instead of invoices
   - Fix: Check for invoice with matching `appointment_id` and `date_completed`
   - Files: `WalkCard.js`, `TodaysWalksScreen.js`

---

## Phase 2: Build & Device Testing (IN PROGRESS)

### Prerequisites

#### 1. Apple Developer Account ✅ COMPLETE
- **Cost:** $99/year
- **Team ID:** FX99WPY6FG (Voxxy AI, Inc.)
- **Status:** Active and configured

#### 2. Expo EAS Account ✅ COMPLETE
- **Project:** @beaulazear/walkpocket
- **Project ID:** daff5413-9f60-4f60-9f2d-ae21b407af11
- **Status:** Linked to Apple Developer account

#### 3. Production Backend ✅ READY
- Rails API at https://dog-walking-app.onrender.com
- HTTPS endpoint ✅
- CORS configured ✅
- Production database ready ✅

### Build Configuration ✅ COMPLETE

**eas.json** (configured and working):
```json
{
  "cli": {
    "version": ">= 5.2.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": true
      }
    },
    "preview": {
      "distribution": "internal",
      "ios": {
        "simulator": false,
        "bundleIdentifier": "com.beaulazear.walkpocket.dev"
      }
    },
    "production": {
      "ios": {
        "bundleIdentifier": "com.beaulazear.walkpocket"
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

### Environment Configuration ✅ READY

**config.js**:
```javascript
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://dog-walking-app.onrender.com';
```

### Steps to Build

**Day 1-2: Development Build**
```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo account
eas login

# Build for iOS development
eas build --platform ios --profile development
```

**Day 3-4: TestFlight Internal Testing**
- Install on iPhone via TestFlight
- Test all features on real hardware
- Document bugs and edge cases
- Fix critical issues

**Day 5-7: Production Prep**
- Create production build
- Update app assets (icons, splash)
- Write App Store description
- Take screenshots on device
- Create privacy policy

---

## App Store Deployment Flow

### Phase 3: App Store Submission

**Day 1-2: App Store Connect Setup**
1. Create app in App Store Connect
2. Upload production build
3. Fill out all metadata
4. Add screenshots and descriptions
5. Submit for review

**Day 3-5: Review Process**
- Apple typically reviews in 1-3 days
- Monitor status in App Store Connect
- Respond to any questions/rejections

**Day 6-7: Launch & Monitor**
- Release app when approved
- Monitor analytics and crash reports
- Gather user feedback
- Plan next iteration

---

## Success Criteria

### ✅ Phase 1 Complete (January 17, 2026)
- [x] User can log in and see today's walks
- [x] User can complete/cancel walks
- [x] User can browse pets and view pet details
- [x] User can see earnings for today
- [x] User can view monthly calendar with appointment indicators
- [x] User can view profile with earnings stats
- [x] User can view and manage invoices by pet
- [x] User can mark invoices as paid
- [x] All screens handle loading/error states gracefully
- [x] Pull-to-refresh works on all screens
- [x] App navigation is smooth and intuitive
- [x] Currency displays correctly (dollars)
- [x] Recurring appointments filter correctly
- [x] Completion status based on invoices
- [x] Safe area handling works correctly
- [x] Tab switching is instant
- [x] Detail screens have proper back navigation

### Phase 2 TODO
- [ ] App builds successfully with EAS
- [ ] App runs on physical iPhone without crashes
- [ ] All features tested on real device
- [ ] App icons and splash screen updated
- [ ] Production environment configured
- [ ] Screenshots captured for App Store

### Phase 3 TODO
- [ ] App submitted to App Store Connect
- [ ] All metadata and assets uploaded
- [ ] App approved by Apple Review
- [ ] App available for download on App Store

---

## Post-MVP Roadmap

### Phase 4: Enhanced Features
- Map integration with react-native-maps
- Route optimization visualization
- Create/edit appointments (forms)
- Add/edit pets (forms)
- Push notifications for walk reminders
- Camera integration for pet photos
- Invoice PDF export

### Phase 5: Team & Collaboration
- Walker connections
- Share appointments
- Accept/decline shared walks
- Team earnings tracking
- Delegation features

### Phase 6: Advanced Features
- Pet sitting bookings
- Training session tracking
- Financial charts & analytics
- Offline mode with sync
- Calendar export (iCal)

---

## Resources

### Documentation
- [Expo SDK 54 Docs](https://docs.expo.dev/)
- [Expo EAS Build](https://docs.expo.dev/build/introduction/)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [React Navigation](https://reactnavigation.org/docs/getting-started)
- [React Native Calendars](https://github.com/wix/react-native-calendars)

### Tools
- [EAS CLI](https://github.com/expo/eas-cli)
- [App Store Connect](https://appstoreconnect.apple.com/)
- [TestFlight](https://testflight.apple.com/)

---

## Timeline Summary

| Week | Focus | Deliverable | Status |
|------|-------|-------------|--------|
| Week 1 | All 5 MVP screens | Complete feature set | ✅ DONE (Jan 17) |
| Week 2 | Build, test, production prep | App on physical device | ⏳ NEXT |
| Week 3 | App Store submission & review | Live on App Store | ⏳ TODO |
| Week 4 | Launch & initial feedback | Stable v1.0 | ⏳ TODO |

---

**Last Updated:** January 17, 2026
**Status:** Phase 1 COMPLETE ✅ - All 5 MVP screens functional
**Next Step:** Phase 2 - Build with EAS and test on physical device
**Ready for:** App Store deployment workflow

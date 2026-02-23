# WalkPocket Mobile - Continuation Prompt for Claude

**Date Created:** February 22, 2026
**Purpose:** Copy this entire file into a new Claude Code chat to continue development efficiently

---

## 🎯 COPY EVERYTHING BELOW THIS LINE INTO YOUR NEXT CHAT:

I'm continuing development on **WalkPocket Mobile**, a React Native iOS app for professional dog walkers. The app is **live on TestFlight** and working well. I want to continue building out features efficiently.

## Project Context

**Tech Stack:**
- React Native with Expo SDK 54
- Backend: Ruby on Rails API at `https://dog-walking-app.onrender.com`
- Authentication: JWT tokens via AsyncStorage
- Navigation: React Navigation (Stack Navigator)
- State: React Context API (UserContext)

**Current Status:**
- ✅ All MVP features complete and functional
- ✅ Live on TestFlight for internal testing
- ✅ 10 screens implemented with full navigation
- ✅ Complete walk management (create, complete, cancel)
- ✅ Invoice management (mark as paid, earnings tracking)
- ✅ Pet and client management
- ✅ Calendar with financial overview

**Project Location:** `/Users/beaulazear/Desktop/walkpocket-mobile`
**Web App Reference:** `/Users/beaulazear/Desktop/dog-walking-app/client`

## ⚠️ CRITICAL Implementation Patterns (MUST FOLLOW)

### 1. Date & Timestamp Handling - MOST IMPORTANT!

**ALWAYS use the centralized date helpers:**
```javascript
import { getTodayLocalString, extractDatePart } from '../utils/dateHelpers';

// ✅ Get today's date in local timezone
const today = getTodayLocalString();  // "2026-02-22"

// ✅ Extract date from timestamp
const date = extractDatePart(invoice.date_completed);  // "2026-02-22"
```

**NEVER do this:**
```javascript
// ❌ WRONG - Uses UTC, causes day-off-by-one bugs
const today = new Date().toISOString().split('T')[0];
```

**For invoice creation (timestamps):**
```javascript
// ✅ CORRECT - Send current moment
date_completed: new Date().toISOString()  // "2026-02-22T20:30:45.123Z"

// ❌ WRONG - Midnight UTC shifts dates
date_completed: "2026-02-22T00:00:00.000Z"
```

### 2. Currency Format

**Backend stores dollars, NOT cents!**
```javascript
// ✅ CORRECT
const formatCurrency = (amount) => `$${amount.toFixed(2)}`;
// If amount = 35.00, displays "$35.00"

// ❌ WRONG - Don't divide by 100
const dollars = amount / 100;  // NO!
```

### 3. Walk Completion Status

**ALWAYS check invoices, NOT appointment.completed:**
```javascript
// ✅ CORRECT
const isCompleted = invoices.some(inv =>
  inv.appointment_id === apt.id &&
  inv.date_completed.slice(0, 10) === today &&
  !inv.cancelled
);

// ❌ WRONG
if (appointment.completed) { ... }
```

### 4. API Payload Structure

**Most endpoints need nested data:**
```javascript
// ✅ CORRECT
body: JSON.stringify({
  appointment: appointmentData,  // Nested!
  invoice: invoiceData
})

// Common pattern for bulk operations
body: JSON.stringify({
  id_array: [123, 124, 125]
})
```

## Recent Bug Fixes (Don't Re-introduce!)

1. **Timezone Issues** - Fixed Feb 22, 2026
   - Created `utils/dateHelpers.js` with all date utilities
   - Fixed walk completion using current timestamp
   - Fixed 10+ instances of UTC date parsing

2. **TabBar Touch Issues** - Fixed Feb 22, 2026
   - Used `pointerEvents="none"` on icon containers
   - Added proper `hitSlop` for touch areas
   - Enhanced haptic feedback (Medium instead of Light)

3. **Push Notification Errors** - Fixed Feb 22, 2026
   - Now uses `Constants.expoConfig?.extra?.eas?.projectId`
   - No more hardcoded placeholder IDs

---

## 📚 Key Documentation Files

**Read these first:**
- `PROJECT_STATUS.md` - Current status, recent bug fixes, critical patterns
- `SESSION_SUMMARY_FEB22.md` - Latest session details and fixes
- `MVP_IMPLEMENTATION_PLAN.md` - Full feature list and API documentation
- `FEATURE_ROADMAP.md` - Web vs mobile feature comparison

## File Structure

```
screens/
├── TodaysWalksScreen.js      # Daily walk management
├── DashboardScreen.js        # Calendar + financial overview
├── PetsScreen.js             # Pet list (Active/Inactive/All filter)
├── PetDetailScreen.js        # Tabs: Info | Appointments | Invoices
├── ClientsScreen.js          # Client management
├── ProfileScreen.js          # User profile + stats
├── EarningsScreen.js         # Invoice management by pet
├── SettingsScreen.js         # Settings + logout
├── AppointmentFormScreen.js  # Create/edit appointments
└── PetSitFormScreen.js       # Create/edit pet sits

context/
└── UserContext.js            # Global state + all API methods

components/
├── TabBar.js                 # 5-tab navigation (enhanced touch)
├── WalkCard.js               # Walk display component
├── PetCard.js                # Pet list item
└── EmptyState.js             # Reusable empty states

utils/
└── dateHelpers.js            # ⚠️ ALWAYS use these for dates!
```

## Key API Endpoints & UserContext Methods

**Main endpoint (returns everything):**
```javascript
GET /me  // User, pets, appointments, invoices, pet_sits
```

**Walk operations:**
```javascript
POST /invoices              { invoice: {...} }  // Complete walk
POST /cancellations         { appointment_id, date, note }
```

**Available UserContext methods:**
```javascript
// Auth
login(username, password), logout()

// Data
refreshUser()  // Reloads all data from GET /me

// Appointments
createAppointment(data), updateAppointment(id, data)
deleteAppointment(id), completeWalk(id, date)
cancelWalk(id, date, fee)

// Invoices
markInvoicesPaid(invoiceIds)

// Pet Sits
createPetSit(data), updatePetSit(id, data), deletePetSit(id)
```

---

## Code Style & UX Patterns

**Always include:**
1. Safe area insets: `const insets = useSafeAreaInsets()`
2. Haptic feedback: `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)`
3. Loading states with ActivityIndicator
4. Pull-to-refresh on data screens
5. Theme constants from `../styles/theme`

**Touch responsiveness:**
- Add `hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}`
- Use `activeOpacity={0.6}` for visual feedback
- Use `pointerEvents="none"` on child elements if they block touches

---

## What NOT to Do (Common Mistakes)

❌ Don't use UTC for "today's date" - use `getTodayLocalString()`
❌ Don't divide currency by 100 - backend stores dollars
❌ Don't check `appointment.completed` - check invoices instead
❌ Don't forget to nest data in API payloads - use `{ appointment: data }`
❌ Don't parse dates with `new Date(dateString)` - causes UTC bugs
❌ Don't send midnight UTC for invoice timestamps - send current time
❌ Don't forget haptic feedback on button presses
❌ Don't skip safe area insets - app looks broken on notched devices

---

## Potential Next Features (from web app)

1. **Route Optimization** - POST /routes/optimize endpoint exists
2. **Map View** - React Native Maps integration
3. **Team Features** - Walker connections and appointment sharing
4. **Advanced Analytics** - Yearly charts and breakdowns
5. **Pet Photos** - Camera/gallery integration
6. **Push Notifications** - Walk reminders
7. **Offline Mode** - Local storage with sync

---

## 🎯 My Current Request

[Describe what you want to work on:]

---

**Please read PROJECT_STATUS.md and SESSION_SUMMARY_FEB22.md first, then let's get started!**

# WalkPocket Mobile: Companion App Conversion Guide

## Overview

This guide outlines the strategy for creating a **companion mobile app** for the dog-walking-app Rails application. Rather than attempting a full 1:1 conversion (which would be a 6+ month project), we'll build a focused mobile app that addresses key on-the-go use cases.

**Web App Location:** `/Users/beaulazear/Desktop/dog-walking-app/`
**Mobile App Location:** `/Users/beaulazear/Desktop/walkpocket-mobile/`
**Backend API:** `http://localhost:3000` (Rails server on port 3000)

---

## Companion App Philosophy

### Why Not Full Conversion?

The dog-walking-app is a comprehensive business management system with:
- 13 database tables with complex relationships
- Recurring appointment scheduling algorithms
- Invoice generation and payment tracking
- Team collaboration with payment splitting
- Financial reporting and analytics
- AWS S3 integration for file storage
- **~35,000 lines of code** across Rails backend + React frontend

**Full conversion timeline:** 6-12 months

### Companion App Approach

Instead, build a **mobile-first companion app** that complements the web app:

**Web App (Desktop):** Complex operations
- Set up recurring appointments
- Manage client/pet onboarding
- Generate and edit invoices
- Financial reports and analytics
- Team management

**Mobile App (On-the-Go):** Quick daily operations
- View today's walks
- Complete/cancel walks
- Quick log training sessions
- View earnings today
- Pet quick reference

**Result:** 2-3 weeks to build essential mobile features vs 6+ months for full parity

---

## Current Web App Analysis

### Tech Stack
- **Backend:** Rails 7.2.2 with PostgreSQL
- **Frontend:** React 18.3.1
- **Styling:** Styled Components
- **Icons:** Lucide React
- **Charts:** Chart.js
- **Authentication:** Session-based + BCrypt passwords

### Database Schema (13 Tables)

**Core Tables:**
1. **users** - Walker accounts, rate settings
2. **pets** - Client dogs with addresses, notes, behavioral info
3. **appointments** - Scheduled walks (recurring patterns, time slots)
4. **invoices** - Completed walks with payment tracking
5. **cancellations** - Track canceled recurring walks

**Training Tables:**
6. **training_sessions** - Training activities
7. **certification_goals** - CPDT-KA certification progress
8. **milestones** - Achievement tracking
9. **books** - Reading list

**Team Tables:**
10. **walker_connections** - Team relationships
11. **appointment_shares** - Delegated walks
12. **additional_incomes** - Extra charges

**Files:**
13. **active_storage_*** - Pet photos (AWS S3)

### Key Web Features
1. **Dashboard** - Week calendar, birthday alerts, training progress
2. **Today's Walks** - Complete/cancel with custom compensation
3. **Pets Management** - Full CRUD with invoices
4. **Invoices** - Generation, editing, payment tracking
5. **Team Collaboration** - Share walks, split payments
6. **Training Tracker** - Log hours toward certification
7. **Financial Reports** - Yearly overview with charts

---

## Mobile App Feature Scope

### Phase 1: Core Features (MVP - 2 weeks)

#### 1. Today's Walks (Priority: CRITICAL)
**Purpose:** View and complete today's scheduled walks

**Features:**
- List of today's appointments
- Pet name, address, time slot
- Solo vs group walk indicator
- Complete button → mark as done
- Cancel button → record cancellation
- Default compensation (from user rate settings)
- Custom compensation adjustment
- Daily earnings counter

**Why Mobile:**
- Walkers are on-the-go
- Need quick access while walking
- One-tap completion
- Real-time earnings

#### 2. Quick Pet Reference (Priority: HIGH)
**Purpose:** Look up pet info while walking

**Features:**
- Searchable pet list
- Pet name, breed, age
- Address and special notes
- Behavioral notes (allergies, reactivity)
- Photo (if uploaded)
- Quick call/text owner (if contact info)

**Why Mobile:**
- Need info while at pet's location
- Emergency reference
- New walker onboarding

#### 3. Training Session Quick Log (Priority: MEDIUM)
**Purpose:** Log training hours on the go

**Features:**
- Quick log button
- Select walk from today (auto-fill duration)
- Or manual entry (date, duration, type)
- Auto-sync with training tracker on web

**Why Mobile:**
- Log immediately after training walk
- Don't forget to track hours
- Toward certification goal

#### 4. Dashboard Overview (Priority: MEDIUM)
**Purpose:** Quick stats and upcoming walks

**Features:**
- Today's earnings (running total)
- This week's earnings
- Training hours progress
- Tomorrow's walk count
- Recent activity feed

**Why Mobile:**
- Quick check before day starts
- Motivation (see earnings accumulate)
- Planning next day

### Phase 2: Enhanced Features (Week 3-4)

#### 5. Week Calendar View (Priority: LOW)
- 7-day calendar with walk counts
- Tap day → see that day's walks
- Color coding (completed, pending, canceled)

#### 6. Pet Photos (Priority: LOW)
- View pet photos from S3
- Upload new photos (camera or library)
- Update pet profile pic

#### 7. Push Notifications (Priority: LOW)
- Reminder 30 min before walk
- Team member shared walk with you
- Invoice payment received

### Features Staying Web-Only

These are **too complex for mobile** or **rarely used on-the-go:**

❌ **Recurring Appointment Setup** - Complex scheduling UI
❌ **Invoice Creation/Editing** - Detailed financial forms
❌ **Team Management** - Connection requests, approval
❌ **Financial Reports** - Charts, year-end summaries
❌ **Rate Settings** - Business configuration
❌ **Pet Onboarding** - Long forms with full address input

**Strategy:** Direct users to web app for these features

---

## React Native Screen Mapping

| Mobile Screen | Purpose | Web Equivalent | Complexity |
|--------------|---------|---------------|------------|
| `LoginScreen` | Authentication | N/A | Low (template) |
| `TodaysWalksScreen` | Main screen - today's walks | `TodaysWalks.js` | Medium |
| `CompletionModal` | Complete walk with adjustments | Completion modal | Medium |
| `PetsScreen` | Pet quick reference | `PetsPage.js` (simplified) | Low |
| `PetDetailModal` | Pet info and notes | Pet details modal | Low |
| `DashboardScreen` | Overview stats | `Dashboard.js` (simplified) | Low |
| `TrainingLogModal` | Quick log training session | Training form | Low |
| `SettingsScreen` | Logout, preferences | N/A | Low (template) |

**Total: 5 main screens + 3 modals**

---

## Navigation Structure

```
<Stack.Navigator>
  {!user ? (
    <Stack.Screen name="Login" component={LoginScreen} />
  ) : (
    <>
      <Stack.Screen name="TodaysWalks" component={TodaysWalksScreen} />
      <Stack.Screen name="Pets" component={PetsScreen} />
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </>
  )}
</Stack.Navigator>
```

**Navigation Pattern:** Bottom Tab Bar
- Today (home icon)
- Pets (dog icon)
- Dashboard (chart icon)
- Settings (gear icon)

---

## API Migration

### Authentication Pattern

**Web App (Session-based):**
```javascript
// Rails session cookie
POST /login → Creates server-side session
Authenticated via cookie
```

**Mobile App (JWT-based):**
```javascript
// Need to add JWT endpoint to Rails
POST /api/login → Returns JWT token
Authenticated via Bearer token in header
```

**Required Rails Changes:**
1. Add JWT gem (`jwt`)
2. Create `/api/login` endpoint that returns token
3. Add token authentication method
4. Protect API routes with token check

**Or:** Use existing session authentication with cookies (simpler)

### Core API Endpoints Needed

**Authentication:**
- `POST /login` - Login, return token/session
- `GET /me` - Get current user data

**Today's Walks:**
- `GET /api/todays_walks` - List today's appointments
- `POST /api/appointments/:id/complete` - Mark walk as done
  - Body: `{ duration, compensation, notes }`
- `POST /api/appointments/:id/cancel` - Cancel walk
  - Body: `{ reason, fee }`

**Pets:**
- `GET /api/pets` - List all pets
- `GET /api/pets/:id` - Get pet details

**Training:**
- `POST /api/training_sessions` - Log training session
  - Body: `{ date, duration, training_type, pet_id }`

**Dashboard:**
- `GET /api/dashboard` - Overview stats
  - Returns: `{ todays_earnings, weekly_earnings, training_hours, upcoming_count }`

### Rails API Controller Setup

**Create:** `app/controllers/api/v1/base_controller.rb`
```ruby
module Api
  module V1
    class BaseController < ApplicationController
      skip_before_action :verify_authenticity_token
      before_action :authenticate_api_user!

      private

      def authenticate_api_user!
        # Token auth or session auth
        @current_user = User.find_by(id: session[:user_id])
        render json: { error: 'Unauthorized' }, status: 401 unless @current_user
      end
    end
  end
end
```

**Create:** `app/controllers/api/v1/todays_walks_controller.rb`
```ruby
module Api
  module V1
    class TodaysWalksController < BaseController
      def index
        appointments = @current_user.appointments
          .where(date: Date.today)
          .includes(:pet, :cancellations)

        render json: appointments.map { |apt|
          {
            id: apt.id,
            time: apt.time_slot,
            duration: apt.duration_minutes,
            pet: {
              id: apt.pet.id,
              name: apt.pet.name,
              address: apt.pet.address
            },
            solo: apt.solo,
            completed: apt.completed?,
            compensation: calculate_compensation(apt)
          }
        }
      end

      def complete
        apt = @current_user.appointments.find(params[:id])
        invoice = apt.create_invoice!(
          compensation: params[:compensation],
          duration: params[:duration],
          notes: params[:notes]
        )

        render json: { success: true, invoice_id: invoice.id }
      end
    end
  end
end
```

**Routes:** `config/routes.rb`
```ruby
namespace :api do
  namespace :v1 do
    get 'todays_walks', to: 'todays_walks#index'
    post 'appointments/:id/complete', to: 'todays_walks#complete'
    post 'appointments/:id/cancel', to: 'todays_walks#cancel'
    resources :pets, only: [:index, :show]
    get 'dashboard', to: 'dashboard#index'
    post 'training_sessions', to: 'training_sessions#create'
  end
end
```

---

## Step-by-Step Implementation Plan

### Week 1: Foundation & Today's Walks

#### Day 1: Setup & Authentication (4 hours)

**1.1 Install Dependencies**
```bash
cd /Users/beaulazear/Desktop/walkpocket-mobile
npm install
```

**1.2 Add Rails API Endpoints**
- Create `app/controllers/api/v1/base_controller.rb`
- Add authentication helper
- Test with Postman

**1.3 Update UserContext**
- Adapt login to use session/token
- Store session/token in AsyncStorage
- Test authentication flow

**1.4 Update LoginScreen**
- Use username/password (Rails uses username, not email)
- Test login with real Rails backend

**✅ Checkpoint:** Can log in from mobile app and see HomeScreen

#### Day 2-3: Today's Walks Screen (8 hours)

**2.1 Create Rails API Endpoint**
```ruby
GET /api/v1/todays_walks
```

**2.2 Build TodaysWalksScreen.js**
- Fetch today's appointments
- Display in FlatList
- Show pet name, time, address
- Solo/group indicator
- Earnings counter at top

**2.3 Walk Card Component**
```javascript
<View style={styles.walkCard}>
  <View style={styles.header}>
    <Text style={styles.petName}>{walk.pet.name}</Text>
    <Text style={styles.time}>{walk.time}</Text>
  </View>
  <Text style={styles.address}>{walk.pet.address}</Text>
  <View style={styles.actions}>
    <TouchableOpacity onPress={() => handleComplete(walk)}>
      <Text>Complete</Text>
    </TouchableOpacity>
    <TouchableOpacity onPress={() => handleCancel(walk)}>
      <Text>Cancel</Text>
    </TouchableOpacity>
  </View>
</View>
```

**2.4 Completion Modal**
- Duration picker (in minutes)
- Compensation input (defaults to user rate)
- Notes field
- Submit button

**2.5 Cancel Modal**
- Cancellation reason (optional)
- Fee checkbox
- Confirm button

**2.6 Daily Earnings Counter**
- Calculate sum of completed walks today
- Display at top of screen
- Animate when walk completed

**✅ Checkpoint:** Can view, complete, and cancel today's walks

#### Day 4: Pet Reference Screen (4 hours)

**3.1 Create Rails API Endpoint**
```ruby
GET /api/v1/pets
GET /api/v1/pets/:id
```

**3.2 Build PetsScreen.js**
- Fetch all pets
- Searchable FlatList
- Pet card with name, breed, photo

**3.3 Pet Detail Modal**
- Full pet info
- Address
- Behavioral notes
- Photo
- Call/text buttons (use Linking)

**✅ Checkpoint:** Can search and view pet details

#### Day 5: Dashboard Screen (4 hours)

**4.1 Create Rails API Endpoint**
```ruby
GET /api/v1/dashboard
```

Returns:
```json
{
  "todays_earnings": 125.50,
  "weekly_earnings": 450.00,
  "training_hours": 145.5,
  "upcoming_walks": 8
}
```

**4.2 Build DashboardScreen.js**
- Earnings cards
- Training progress card (if user is trainer)
- Upcoming walks preview
- Recent activity

**✅ Checkpoint:** Dashboard displays overview stats

### Week 2: Training & Polish

#### Day 6: Training Session Quick Log (4 hours)

**5.1 Create Rails API Endpoint**
```ruby
POST /api/v1/training_sessions
```

**5.2 Build TrainingLogModal**
- Quick log from today's walk
- Or manual entry form
- Duration, type, pet dropdown
- Submit button

**5.3 Add FAB to TodaysWalks**
```javascript
<FAB
  icon="plus"
  label="Log Training"
  onPress={() => setTrainingModalVisible(true)}
/>
```

**✅ Checkpoint:** Can log training sessions

#### Day 7-8: Polish & Testing (8 hours)

**6.1 Add Loading States**
- Skeleton loaders
- Pull-to-refresh on all lists
- Loading spinners during API calls

**6.2 Error Handling**
- Toast notifications
- Retry buttons
- Offline detection

**6.3 Haptic Feedback**
- Button presses
- Walk completion (success haptic)
- Cancellation (warning haptic)

**6.4 iOS Polish**
- Safe area handling
- Keyboard avoidance
- Native animations
- Smooth scrolling

**6.5 Testing**
- Test with Rails backend running
- Test all CRUD operations
- Test error scenarios
- Test on physical device

**✅ Checkpoint:** App feels smooth and production-ready

### Week 3 (Optional): Enhanced Features

#### Calendar View
- Week calendar component
- Tap day → see walks
- Color coding by status

#### Pet Photos
- Display pet photos from S3
- Upload new photos with camera
- Update profile pic

#### Push Notifications
- Walk reminders
- Shared walk notifications
- Payment received alerts

---

## Testing Checklist

### Authentication
- [ ] Login with valid credentials
- [ ] Login with invalid credentials (error)
- [ ] Session persists across app restarts
- [ ] Logout clears session

### Today's Walks
- [ ] List loads today's walks
- [ ] Complete walk creates invoice
- [ ] Compensation defaults to user rate
- [ ] Custom compensation saves
- [ ] Cancel walk records cancellation
- [ ] Earnings counter updates
- [ ] Pull to refresh works

### Pets
- [ ] List loads all pets
- [ ] Search filters pets
- [ ] Pet detail shows full info
- [ ] Pet photos display (if exist)
- [ ] Address links to maps
- [ ] Call/text buttons work

### Dashboard
- [ ] Today's earnings accurate
- [ ] Weekly earnings accurate
- [ ] Training hours display (if trainer)
- [ ] Upcoming walks count correct

### Training Log
- [ ] Can log from today's walk
- [ ] Manual entry works
- [ ] Duration saves correctly
- [ ] Syncs with web app

---

## Rails Backend Changes Required

### 1. Add API Routes
```ruby
# config/routes.rb
namespace :api do
  namespace :v1 do
    # Authentication
    post 'login', to: 'auth#login'
    get 'me', to: 'auth#me'

    # Walks
    get 'todays_walks', to: 'walks#today'
    post 'appointments/:id/complete', to: 'walks#complete'
    post 'appointments/:id/cancel', to: 'walks#cancel'

    # Pets
    resources :pets, only: [:index, :show]

    # Dashboard
    get 'dashboard', to: 'dashboard#index'

    # Training
    post 'training_sessions', to: 'training#create'
  end
end
```

### 2. API Controllers
Create controllers in `app/controllers/api/v1/`:
- `base_controller.rb` - Auth + common methods
- `auth_controller.rb` - Login, me
- `walks_controller.rb` - Today's walks, complete, cancel
- `pets_controller.rb` - List, show
- `dashboard_controller.rb` - Overview stats
- `training_controller.rb` - Log sessions

### 3. Serializers (Optional)
Use `active_model_serializers` gem for consistent JSON:
```ruby
class PetSerializer < ActiveModel::Serializer
  attributes :id, :name, :breed, :age, :address, :notes, :photo_url
end
```

### 4. CORS Configuration
```ruby
# config/initializers/cors.rb
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins 'localhost:8081' # Expo development
    resource '/api/*',
      headers: :any,
      methods: [:get, :post, :patch, :put, :delete, :options],
      credentials: true
  end
end
```

### 5. Session or JWT Auth
**Option A: Keep Sessions (Simpler)**
- Use existing session authentication
- Send cookies from React Native
- Enable `credentials: 'include'` in fetch

**Option B: Add JWT (More Standard)**
- Add `jwt` gem
- Generate tokens on login
- Validate tokens on API requests

---

## Mobile vs Web Feature Matrix

| Feature | Web | Mobile | Notes |
|---------|-----|--------|-------|
| Today's Walks | ✅ | ✅ | Mobile-optimized UI |
| Complete/Cancel Walk | ✅ | ✅ | Quick actions |
| Pet Reference | ✅ | ✅ | Simplified |
| Training Log | ✅ | ✅ | Quick entry only |
| Dashboard | ✅ | ✅ | Simplified stats |
| Recurring Appointments | ✅ | ❌ | Too complex |
| Invoice Creation | ✅ | ❌ | Web only |
| Team Management | ✅ | ❌ | Web only |
| Financial Reports | ✅ | ❌ | Web only |
| Rate Settings | ✅ | ❌ | Web only |
| Pet Onboarding | ✅ | ❌ | Web only |
| Calendar Week View | ✅ | 📅 | Phase 2 |
| Pet Photos | ✅ | 📅 | Phase 2 |
| Push Notifications | ❌ | 📅 | Phase 2 |

✅ = Included
❌ = Web only
📅 = Planned for later

---

## Development Workflow

### Running Locally

**1. Start Rails Backend:**
```bash
cd /Users/beaulazear/Desktop/dog-walking-app
rails server # Runs on port 3000
```

**2. Start React Native:**
```bash
cd /Users/beaulazear/Desktop/walkpocket-mobile
npm start
# Press 'i' for iOS Simulator
```

**3. Update API URL for Device Testing:**
If testing on physical device, update `.env`:
```
API_URL=http://192.168.1.x:3000  # Your computer's local IP
```

### Testing API Endpoints

**Use Postman or cURL:**
```bash
# Login
curl -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"password"}'

# Get today's walks
curl http://localhost:3000/api/v1/todays_walks \
  -H "Cookie: session_id=YOUR_SESSION"
```

---

## Timeline Summary

**Aggressive Timeline (2-3 weeks):**
- Week 1: Setup, auth, today's walks, pets (20 hours)
- Week 2: Dashboard, training log, polish (20 hours)
- Week 3: Enhanced features (optional) (12 hours)

**Total:** 32-52 hours depending on scope

**Conservative Timeline (4-6 weeks):**
- More time for testing
- Add enhanced features
- Iterate on UX

---

## Success Metrics

### MVP (Minimum Viable Product)
- [ ] Login from mobile app
- [ ] View today's scheduled walks
- [ ] Complete a walk
- [ ] Cancel a walk
- [ ] See daily earnings
- [ ] Look up pet information
- [ ] Quick log training session

### Phase 2
- [ ] Week calendar view
- [ ] View/upload pet photos
- [ ] Push notifications for reminders

---

## Next Steps

1. **Start Rails API Development:**
   - Add API routes and controllers
   - Test endpoints with Postman
   - Ensure proper authentication

2. **Start Mobile Development:**
   ```bash
   cd /Users/beaulazear/Desktop/walkpocket-mobile
   npm install
   npm start
   ```

3. **Follow this guide phase by phase**
   - Build today's walks first (most critical)
   - Test frequently with real Rails backend
   - Iterate on UX

4. **When ready for production:**
   - Deploy Rails API to Render/Heroku
   - Update `.env.production` with live URL
   - Build iOS app with EAS

---

## Recommended Approach

**Start Small, Iterate Fast:**
1. Get Today's Walks working first (most value)
2. Add Pet Reference (high value, low complexity)
3. Add Dashboard (nice to have)
4. Add Training Log (if user is trainer)
5. Add enhanced features based on feedback

**Don't try to replicate everything** - focus on mobile-first use cases. The web app will continue to handle complex operations.

---

## Need Help?

- **API Issues:** See `API_MAPPING.md` for complete endpoint documentation
- **Rails Backend:** Reference `/Users/beaulazear/Desktop/dog-walking-app/`
- **Starter Template:** Review `README.md` in project root

The companion app approach makes this achievable in 2-3 weeks while providing real value to walkers on the go! 🐕🚀

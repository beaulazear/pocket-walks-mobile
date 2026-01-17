# WalkPocket Mobile API Documentation

API reference for the companion mobile app. These endpoints need to be added to the Rails backend.

**Base URL (Development):** `http://localhost:3000`
**Base URL (Production):** `https://walkpocket-api.onrender.com`
**Authentication:** Session-based (cookies) or JWT tokens

---

## Authentication Endpoints

### POST /login
**Purpose:** Authenticate user

**Request:**
```json
{
  "username": "walker123",
  "password": "password"
}
```

**Response (Success - 200):**
```json
{
  "user": {
    "id": 1,
    "username": "walker123",
    "email": "walker@example.com",
    "rate_30min": 25.00,
    "rate_45min": 35.00,
    "rate_60min": 45.00,
    "solo_rate": 50.00
  },
  "session_id": "abc123..." // or token if using JWT
}
```

---

### GET /api/v1/me
**Purpose:** Get current user details
**Auth Required:** Yes

**Response (Success - 200):**
```json
{
  "id": 1,
  "username": "walker123",
  "email": "walker@example.com",
  "rate_30min": 25.00,
  "rate_45min": 35.00,
  "rate_60min": 45.00,
  "solo_rate": 50.00,
  "is_trainer": true
}
```

---

## Today's Walks Endpoints

### GET /api/v1/todays_walks
**Purpose:** Get all walks scheduled for today
**Auth Required:** Yes

**Response (Success - 200):**
```json
{
  "walks": [
    {
      "id": 1,
      "time_slot": "09:00 AM",
      "duration_minutes": 30,
      "solo": false,
      "completed": false,
      "cancelled": false,
      "pet": {
        "id": 5,
        "name": "Max",
        "address": "123 Main St, City, State 12345",
        "notes": "Very friendly, loves treats"
      },
      "compensation": 25.00
    },
    {
      "id": 2,
      "time_slot": "11:00 AM",
      "duration_minutes": 60,
      "solo": true,
      "completed": true,
      "cancelled": false,
      "pet": {
        "id": 8,
        "name": "Luna",
        "address": "456 Oak Ave, City, State 12345",
        "notes": "Reactive to other dogs"
      },
      "compensation": 50.00,
      "invoice_id": 245
    }
  ],
  "summary": {
    "total_walks": 8,
    "completed": 2,
    "pending": 5,
    "cancelled": 1,
    "todays_earnings": 75.00
  }
}
```

**Walk States:**
- `completed: true` - Walk done, invoice created
- `completed: false, cancelled: false` - Pending
- `cancelled: true` - Canceled today

---

### POST /api/v1/appointments/:id/complete
**Purpose:** Mark walk as completed and create invoice
**Auth Required:** Yes

**Request:**
```json
{
  "duration_minutes": 30,
  "compensation": 25.00,
  "notes": "Great walk, dog was well-behaved",
  "additional_income": 0  // Optional: extra charges
}
```

**Response (Success - 201):**
```json
{
  "success": true,
  "invoice": {
    "id": 246,
    "compensation": 25.00,
    "paid": false,
    "created_at": "2024-11-08T10:30:00.000Z"
  },
  "todays_earnings": 100.00  // Updated total
}
```

**Validation Errors (422):**
```json
{
  "errors": {
    "duration_minutes": ["must be greater than 0"],
    "compensation": ["must be greater than 0"]
  }
}
```

**Business Logic:**
- Creates `Invoice` record
- Marks appointment as completed
- If invoice title contains "training", auto-creates `TrainingSession`
- Returns updated daily earnings

---

### POST /api/v1/appointments/:id/cancel
**Purpose:** Cancel a walk
**Auth Required:** Yes

**Request:**
```json
{
  "reason": "Client requested",  // Optional
  "fee": 10.00  // Optional: cancellation fee
}
```

**Response (Success - 200):**
```json
{
  "success": true,
  "cancellation": {
    "id": 15,
    "appointment_id": 1,
    "date": "2024-11-08",
    "reason": "Client requested",
    "fee": 10.00
  }
}
```

**Business Logic:**
- Creates `Cancellation` record
- If fee > 0, creates invoice for cancellation fee
- Appointment still exists but marked as cancelled for today

---

## Pet Endpoints

### GET /api/v1/pets
**Purpose:** List all client pets
**Auth Required:** Yes

**Query Parameters:**
- `search` (optional): Search by name or breed
- `active` (optional): Filter active pets (true/false)

**Response (Success - 200):**
```json
{
  "pets": [
    {
      "id": 1,
      "name": "Max",
      "breed": "Golden Retriever",
      "age": 3,
      "sex": "Male",
      "spayed_neutered": true,
      "active": true,
      "address": "123 Main St, City, State 12345",
      "allergies": "None",
      "behavioral_notes": "Friendly with all dogs",
      "photo_url": "https://s3.amazonaws.com/...",
      "birthday": "2021-05-15",
      "origin_trainer": false  // false = walking client, true = training client
    }
  ],
  "meta": {
    "total": 45,
    "active": 38
  }
}
```

---

### GET /api/v1/pets/:id
**Purpose:** Get detailed pet information
**Auth Required:** Yes

**Response (Success - 200):**
```json
{
  "id": 1,
  "name": "Max",
  "breed": "Golden Retriever",
  "age": 3,
  "sex": "Male",
  "spayed_neutered": true,
  "active": true,
  "address": "123 Main St, City, State 12345",
  "allergies": "None",
  "behavioral_notes": "Friendly with all dogs, loves swimming",
  "photo_url": "https://s3.amazonaws.com/...",
  "birthday": "2021-05-15",
  "origin_trainer": false,
  "created_at": "2023-01-15T00:00:00.000Z",
  "stats": {
    "total_walks": 145,
    "total_invoices": 145,
    "lifetime_revenue": 3625.00
  },
  "upcoming_appointments": [
    {
      "id": 50,
      "date": "2024-11-09",
      "time_slot": "09:00 AM"
    }
  ],
  "recent_invoices": [
    {
      "id": 245,
      "date": "2024-11-08",
      "compensation": 25.00,
      "paid": true
    }
  ]
}
```

---

## Dashboard Endpoint

### GET /api/v1/dashboard
**Purpose:** Get overview stats for dashboard
**Auth Required:** Yes

**Response (Success - 200):**
```json
{
  "user": {
    "id": 1,
    "username": "walker123",
    "is_trainer": true
  },
  "earnings": {
    "today": 125.50,
    "this_week": 567.00,
    "this_month": 2450.00,
    "this_year": 28500.00
  },
  "walks": {
    "today_completed": 4,
    "today_pending": 3,
    "tomorrow_scheduled": 8,
    "this_week_total": 35
  },
  "training": {
    "total_hours": 145.5,
    "target_hours": 300,
    "this_week_hours": 12.5,
    "next_milestone": 150
  },
  "upcoming": [
    {
      "date": "2024-11-09",
      "walks_count": 8,
      "expected_earnings": 200.00
    }
  ],
  "recent_activity": [
    {
      "type": "walk_completed",
      "pet_name": "Max",
      "time": "2024-11-08T10:30:00.000Z",
      "earnings": 25.00
    },
    {
      "type": "training_logged",
      "duration": 1.5,
      "time": "2024-11-08T09:00:00.000Z"
    }
  ]
}
```

---

## Training Session Endpoint

### POST /api/v1/training_sessions
**Purpose:** Quick log training session from mobile
**Auth Required:** Yes

**Request:**
```json
{
  "date": "2024-11-08",
  "duration": 1.5,
  "training_type": "solo_walk",
  "focus_areas": ["leash_manners", "recall"],
  "notes": "Great progress on loose leash",
  "pet_id": 5,  // Optional
  "from_invoice_id": 245  // Optional: link to walk invoice
}
```

**Training Types:**
- `solo_walk`
- `pack_walk`
- `class`
- `shelter_work`
- `observation`
- `other`

**Focus Areas:**
- `leash_manners`
- `recall`
- `reactivity`
- `socialization`
- `obedience`
- `agility`
- `behavioral`
- `other`

**Response (Success - 201):**
```json
{
  "id": 146,
  "date": "2024-11-08",
  "duration": 1.5,
  "training_type": "solo_walk",
  "focus_areas": ["leash_manners", "recall"],
  "notes": "Great progress on loose leash",
  "pet_id": 5,
  "pet_name": "Max",
  "created_at": "2024-11-08T15:45:00.000Z",
  "total_hours_updated": 147.0  // New running total
}
```

---

## Error Responses

### 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "Please log in"
}
```

**Handling:**
```javascript
if (error.status === 401) {
  await AsyncStorage.removeItem('session_id');
  navigation.navigate('Login');
}
```

---

### 404 Not Found
```json
{
  "error": "Not found",
  "message": "Appointment not found"
}
```

---

### 422 Unprocessable Entity
```json
{
  "errors": {
    "compensation": ["must be greater than 0"],
    "duration_minutes": ["can't be blank"]
  }
}
```

---

### 500 Internal Server Error
```json
{
  "error": "Internal server error",
  "message": "Something went wrong"
}
```

---

## Rails Implementation Guide

### 1. Create API Base Controller

**File:** `app/controllers/api/v1/base_controller.rb`
```ruby
module Api
  module V1
    class BaseController < ApplicationController
      skip_before_action :verify_authenticity_token
      before_action :authenticate_api_user!

      private

      def authenticate_api_user!
        @current_user = User.find_by(id: session[:user_id])
        render json: { error: 'Unauthorized' }, status: 401 unless @current_user
      end

      def render_error(message, status = 422)
        render json: { error: message }, status: status
      end
    end
  end
end
```

### 2. Create Walks Controller

**File:** `app/controllers/api/v1/walks_controller.rb`
```ruby
module Api
  module V1
    class WalksController < BaseController
      def today
        appointments = @current_user.appointments
          .where('date = ?', Date.today)
          .includes(:pet, :cancellations, :invoice)
          .order(:time_slot)

        walks = appointments.map do |apt|
          {
            id: apt.id,
            time_slot: apt.time_slot,
            duration_minutes: apt.duration_minutes,
            solo: apt.solo,
            completed: apt.invoice.present?,
            cancelled: apt.cancelled_for_date?(Date.today),
            pet: {
              id: apt.pet.id,
              name: apt.pet.name,
              address: apt.pet.full_address,
              notes: apt.pet.behavioral_notes
            },
            compensation: calculate_compensation(apt),
            invoice_id: apt.invoice&.id
          }
        end

        summary = {
          total_walks: walks.count,
          completed: walks.count { |w| w[:completed] },
          pending: walks.count { |w| !w[:completed] && !w[:cancelled] },
          cancelled: walks.count { |w| w[:cancelled] },
          todays_earnings: @current_user.invoices.where(date: Date.today).sum(:compensation)
        }

        render json: { walks: walks, summary: summary }
      end

      def complete
        apt = @current_user.appointments.find(params[:id])

        invoice = apt.invoices.create!(
          date: Date.today,
          duration_minutes: params[:duration_minutes],
          compensation: params[:compensation],
          notes: params[:notes],
          additional_income: params[:additional_income] || 0,
          paid: false
        )

        # Auto-create training session if title contains "training"
        if invoice.title&.downcase&.include?('training')
          TrainingSession.create!(
            user: @current_user,
            date: invoice.date,
            duration: invoice.duration_minutes / 60.0,
            training_type: 'solo_walk',
            pet_id: apt.pet_id
          )
        end

        todays_earnings = @current_user.invoices.where(date: Date.today).sum(:compensation)

        render json: {
          success: true,
          invoice: invoice,
          todays_earnings: todays_earnings
        }, status: 201
      end

      def cancel
        apt = @current_user.appointments.find(params[:id])

        cancellation = apt.cancellations.create!(
          date: Date.today,
          reason: params[:reason]
        )

        # Create invoice for cancellation fee if provided
        if params[:fee].present? && params[:fee].to_f > 0
          apt.invoices.create!(
            date: Date.today,
            duration_minutes: 0,
            compensation: params[:fee].to_f,
            notes: "Cancellation fee: #{params[:reason]}",
            paid: false
          )
        end

        render json: {
          success: true,
          cancellation: cancellation
        }
      end

      private

      def calculate_compensation(apt)
        if apt.solo
          @current_user.solo_rate
        else
          case apt.duration_minutes
          when 30 then @current_user.rate_30min
          when 45 then @current_user.rate_45min
          when 60 then @current_user.rate_60min
          else @current_user.rate_30min
          end
        end
      end
    end
  end
end
```

### 3. Add Routes

**File:** `config/routes.rb`
```ruby
namespace :api do
  namespace :v1 do
    # Authentication
    get 'me', to: 'auth#me'

    # Today's Walks
    get 'todays_walks', to: 'walks#today'
    post 'appointments/:id/complete', to: 'walks#complete'
    post 'appointments/:id/cancel', to: 'walks#cancel'

    # Pets
    resources :pets, only: [:index, :show]

    # Dashboard
    get 'dashboard', to: 'dashboard#index'

    # Training
    resources :training_sessions, only: [:create]
  end
end
```

### 4. Enable CORS

**File:** `config/initializers/cors.rb`
```ruby
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins 'localhost:8081', 'localhost:19000'  # Expo dev servers

    resource '/api/*',
      headers: :any,
      methods: [:get, :post, :put, :patch, :delete, :options, :head],
      credentials: true
  end
end
```

**Add to Gemfile:**
```ruby
gem 'rack-cors'
```

---

## React Native API Integration

### Setup safeApiCall for Sessions

```javascript
import { safeApiCall } from './utils/safeApiCall';

const fetchTodaysWalks = async () => {
  return await safeApiCall(`${API_URL}/api/v1/todays_walks`, {
    method: 'GET',
    credentials: 'include',  // Include session cookie
  });
};

const completeWalk = async (appointmentId, data) => {
  return await safeApiCall(
    `${API_URL}/api/v1/appointments/${appointmentId}/complete`,
    {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify(data)
    }
  );
};
```

### Or Use JWT Tokens

```javascript
import AsyncStorage from '@react-native-async-storage/async-storage';

const fetchTodaysWalks = async () => {
  const token = await AsyncStorage.getItem('auth_token');

  return await safeApiCall(`${API_URL}/api/v1/todays_walks`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
};
```

---

## Testing API Endpoints

### With cURL

**Login:**
```bash
curl -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"username":"walker123","password":"password"}' \
  -c cookies.txt
```

**Get Today's Walks:**
```bash
curl http://localhost:3000/api/v1/todays_walks \
  -b cookies.txt
```

**Complete Walk:**
```bash
curl -X POST http://localhost:3000/api/v1/appointments/1/complete \
  -H "Content-Type: application/json" \
  -d '{"duration_minutes":30,"compensation":25.00}' \
  -b cookies.txt
```

---

## Best Practices

1. **Always include authentication** (session cookie or JWT token)
2. **Handle network errors** gracefully
3. **Use timeouts** (10 seconds default)
4. **Implement retry logic** for critical requests
5. **Cache dashboard data** for instant load
6. **Optimistic updates** (update UI immediately, revert on error)
7. **Pull-to-refresh** on all list screens

---

This API documentation covers all endpoints needed for the WalkPocket companion mobile app. Implement these Rails endpoints first, then build the React Native screens that consume them.

# WalkPocket Mobile - API Reference

**Backend URL:** `https://dog-walking-app.onrender.com`
**Last Updated:** January 17, 2026

This document provides complete API reference for the WalkPocket mobile app, including all endpoints, request/response structures, and data models.

---

## Table of Contents

1. [Authentication](#authentication)
2. [Core Endpoints](#core-endpoints)
3. [Data Models](#data-models)
4. [Critical Notes](#critical-notes)
5. [Error Handling](#error-handling)

---

## Authentication

### JWT Token Management

**Storage:** AsyncStorage with key `'jwt'`

**Request Header:**
```
Authorization: Bearer <token>
```

**Token Lifecycle:**
- Obtained via `/login` or `/signup`
- Stored locally in AsyncStorage
- Included in all authenticated requests
- Cleared on logout or 401 response

---

### POST /login

Authenticates user and returns JWT token.

**Request:**
```json
{
  "username": "john@example.com",
  "password": "password123"
}
```

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "john@example.com",
    "name": "John Walker",
    "email": "john@example.com"
  }
}
```

**Errors:**
- `401 Unauthorized`: Invalid credentials

---

### POST /signup

Creates new user account.

**Request:**
```json
{
  "username": "john@example.com",
  "password": "password123",
  "name": "John Walker"
}
```

**Response (201 Created):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "john@example.com",
    "name": "John Walker",
    "email": "john@example.com"
  }
}
```

**Errors:**
- `422 Unprocessable Entity`: Validation errors (username taken, password too short, etc.)

---

## Core Endpoints

### GET /me

**The most important endpoint** - Returns complete user data with all associations.

**Authorization:** Required

**Request:**
```
GET /me
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "id": 1,
  "username": "john@example.com",
  "name": "John Walker",
  "email": "john@example.com",
  "email_address": "john@example.com",

  "thirty": 25.00,           // 30-min walk rate (DOLLARS)
  "fortyfive": 35.00,        // 45-min walk rate (DOLLARS)
  "sixty": 45.00,            // 60-min walk rate (DOLLARS)
  "solo_rate": 10.00,        // Solo walk upcharge (DOLLARS)
  "training_rate": 15.00,    // Training walk upcharge (DOLLARS)
  "sibling_rate": 5.00,      // Sibling walk upcharge (DOLLARS)
  "pet_sitting_rate": 50.00, // Pet sitting daily rate (DOLLARS)

  "profile_pic_url": "https://...",
  "created_at": "2023-10-15T12:34:56.000Z",

  "pets": [
    {
      "id": 1,
      "name": "Max",
      "sex": "male",
      "spayed_or_neutered": true,
      "birthdate": "2020-05-15",
      "primary_address": "123 Main St, New York, NY 10001",
      "behavioral_notes": "Friendly with other dogs, pulls on leash",
      "supplies_location": "Closet by front door",
      "allergies": "None known",
      "active": true,
      "created_at": "2023-10-15T12:34:56.000Z",
      "client_id": null,
      "user_id": 1,
      "appointments": [...]  // Array of appointment objects for this pet
    }
  ],

  "appointments": [
    {
      "id": 1,
      "pet_id": 1,
      "user_id": 1,
      "start_time": "2000-01-01T10:00:00.000Z",  // Time only (year is dummy)
      "end_time": "2000-01-01T10:30:00.000Z",    // Time only
      "start_date": "2026-01-01",                // First occurrence date
      "end_date": null,                          // null = recurring forever

      // Walk type flags
      "group": true,
      "solo": false,
      "training": false,
      "sibling": false,

      // Recurring schedule (day-of-week flags)
      "monday": true,
      "tuesday": false,
      "wednesday": true,
      "thursday": false,
      "friday": true,
      "saturday": false,
      "sunday": false,

      "cancelled": false,    // Permanently cancelled if true
      "completed": false,    // IGNORE THIS - use invoices instead
      "created_at": "2023-10-15T12:34:56.000Z",
      "updated_at": "2023-10-15T12:34:56.000Z"
    }
  ],

  "invoices": [
    {
      "id": 123,
      "appointment_id": 1,
      "pet_sit_id": null,
      "pet_id": 1,
      "pet_name": "Max",  // Added by backend for convenience
      "date_completed": "2026-01-17T00:00:00.000Z",
      "compensation": 35.00,  // DOLLARS (not cents!)
      "paid": false,
      "pending": false,
      "title": "30 Minute Walk - Max",
      "cancelled": false,
      "created_at": "2026-01-17T10:30:00.000Z",
      "updated_at": "2026-01-17T10:30:00.000Z"
    }
  ],

  "training_sessions": [],
  "pet_sits": []
}
```

**Key Notes:**
- **All monetary values are DOLLARS** (decimals like 35.00, not cents like 3500)
- Appointments with `end_date: null` are recurring
- Check day-of-week flags (monday, tuesday, etc.) for recurring appointments
- Use `invoices` to determine completion status, NOT `appointment.completed`
- `start_time` and `end_time` use dummy year (2000-01-01) - only time matters

---

### POST /appointments/:id/complete_day

Completes a walk for a specific date, creating an invoice.

**Authorization:** Required

**Request:**
```json
POST /appointments/1/complete_day
Authorization: Bearer <token>

{
  "date": "2026-01-17"
}
```

**Response (200 OK):**
```json
{
  "message": "Walk completed successfully",
  "invoice": {
    "id": 124,
    "appointment_id": 1,
    "pet_id": 1,
    "date_completed": "2026-01-17",
    "compensation": 35.00,  // DOLLARS
    "paid": false,
    "pending": false,
    "title": "30 Minute Walk - Max",
    "cancelled": false
  }
}
```

**Errors:**
- `401 Unauthorized`: Not authenticated
- `403 Forbidden`: Not authorized for this appointment
- `404 Not Found`: Appointment doesn't exist
- `422 Unprocessable Entity`: Already completed for this date

**Notes:**
- Creates an invoice record for the specified date
- Compensation calculated from appointment duration and walk type
- Can complete same appointment multiple times for different dates (recurring)

---

### POST /cancellations

Creates a date-specific cancellation for a recurring appointment.

**Authorization:** Required

**Request:**
```json
POST /cancellations
Authorization: Bearer <token>

{
  "appointment_id": 1,
  "date": "2026-01-17",
  "note": "Client requested day off"
}
```

**Response (201 Created):**
```json
{
  "id": 45,
  "appointment_id": 1,
  "date": "2026-01-17",
  "note": "Client requested day off",
  "created_at": "2026-01-17T08:00:00.000Z"
}
```

**Errors:**
- `401 Unauthorized`: Not authenticated
- `403 Forbidden`: Not authorized for this appointment
- `404 Not Found`: Appointment doesn't exist
- `422 Unprocessable Entity`: Already cancelled for this date

**Notes:**
- Only affects the specified date (for recurring appointments)
- To permanently cancel, use `PATCH /appointments/:id { cancelled: true }`
- Cancellations are checked client-side when filtering today's walks

---

### PATCH /invoices/paid

Marks one or more invoices as paid.

**Authorization:** Required

**Request:**
```json
PATCH /invoices/paid
Authorization: Bearer <token>

{
  "id_array": [123, 124, 125]
}
```

**Response (200 OK):**
```json
[
  {
    "id": 123,
    "appointment_id": 1,
    "pet_id": 1,
    "date_completed": "2026-01-15",
    "compensation": 35.00,
    "paid": true,  // Updated to true
    "pending": false,
    "title": "30 Minute Walk - Max",
    "cancelled": false
  },
  {
    "id": 124,
    "appointment_id": 2,
    "pet_id": 1,
    "date_completed": "2026-01-16",
    "compensation": 45.00,
    "paid": true,
    "pending": false,
    "title": "60 Minute Walk - Max",
    "cancelled": false
  }
]
```

**Errors:**
- `401 Unauthorized`: Not authenticated
- `403 Forbidden`: Not authorized for these invoices
- `404 Not Found`: One or more invoice IDs don't exist

**Notes:**
- Accepts array of invoice IDs
- Only updates invoices that belong to the user's pets
- Returns updated invoice objects

---

### GET /appointments/my_earnings

Gets earnings data including both invoices and walker earnings (when covering for others).

**Authorization:** Required

**Request:**
```
GET /appointments/my_earnings?per_page=50
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "invoices": [
    {
      "id": 123,
      "appointment_id": 1,
      "pet_id": 1,
      "pet_name": "Max",
      "date_completed": "2026-01-15",
      "compensation": 35.00,  // DOLLARS
      "paid": false,
      "title": "30 Minute Walk",
      "pet": {
        "id": 1,
        "name": "Max"
      },
      "appointment": {
        "id": 1,
        "start_time": "2000-01-01T10:00:00.000Z",
        "end_time": "2000-01-01T10:30:00.000Z"
      }
    }
  ],
  "walker_earnings": [
    {
      "id": 456,
      "appointment_id": 78,
      "walker_id": 1,
      "pet_id": 34,
      "date_completed": "2026-01-14",
      "compensation": 17.50,  // DOLLARS (50% split example)
      "split_percentage": 50,
      "paid": false,
      "title": "Covered walk for Jane"
    }
  ],
  "totals": {
    "total_earnings": 52.50,            // DOLLARS
    "total_invoice_earnings": 35.00,    // DOLLARS
    "total_walker_earnings": 17.50,     // DOLLARS
    "total_unpaid": 52.50,              // DOLLARS
    "unpaid_invoices": 35.00,           // DOLLARS
    "unpaid_walker_earnings": 17.50     // DOLLARS
  },
  "pagination": {
    "current_page": 1,
    "per_page": 50
  }
}
```

**Notes:**
- Combines two types of earnings:
  - **invoices**: From your own pets
  - **walker_earnings**: From covering other walkers' appointments
- All amounts in DOLLARS
- Used on web app; mobile app currently only uses invoices from `/me`

---

## Data Models

### User Model

```typescript
interface User {
  id: number;
  username: string;
  name: string;
  email: string;
  email_address: string;

  // Pricing rates (ALL IN DOLLARS)
  thirty: number;           // 30-min walk rate
  fortyfive: number;        // 45-min walk rate
  sixty: number;            // 60-min walk rate
  solo_rate: number;        // Solo walk upcharge
  training_rate: number;    // Training walk upcharge
  sibling_rate: number;     // Sibling walk upcharge
  pet_sitting_rate: number; // Pet sitting daily rate

  profile_pic_url: string | null;
  created_at: string;  // ISO 8601
  updated_at: string;  // ISO 8601

  // Associations (from /me endpoint)
  pets: Pet[];
  appointments: Appointment[];
  invoices: Invoice[];
  training_sessions: TrainingSession[];
  pet_sits: PetSit[];
}
```

### Pet Model

```typescript
interface Pet {
  id: number;
  name: string;
  sex: 'male' | 'female';
  spayed_or_neutered: boolean;
  birthdate: string;  // ISO date string (YYYY-MM-DD)
  primary_address: string;
  behavioral_notes: string | null;
  supplies_location: string | null;
  allergies: string | null;
  active: boolean;
  created_at: string;  // ISO 8601
  updated_at: string;  // ISO 8601
  client_id: number | null;
  user_id: number;
  appointments: Appointment[];  // Pet's appointments
}
```

### Appointment Model

```typescript
interface Appointment {
  id: number;
  pet_id: number;
  user_id: number;

  // Time fields
  start_time: string;  // ISO 8601 with dummy year (2000-01-01T10:00:00.000Z)
  end_time: string;    // ISO 8601 with dummy year (2000-01-01T10:30:00.000Z)
  start_date: string;  // ISO date (YYYY-MM-DD) - first occurrence
  end_date: string | null;  // null = recurring forever

  // Walk type flags
  group: boolean;
  solo: boolean;
  training: boolean;
  sibling: boolean;

  // Recurring schedule (day-of-week flags)
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;

  // Status
  cancelled: boolean;  // Permanently cancelled
  completed: boolean;  // DEPRECATED - use invoices instead

  created_at: string;  // ISO 8601
  updated_at: string;  // ISO 8601
}
```

**Recurring Logic:**
- If `end_date` is `null`, appointment is recurring
- Check day-of-week flags to determine which days
- For specific date, check if `appointment[dayOfWeek]` is `true`
- Example: For Thursday, check `appointment.thursday === true`

**One-time Logic:**
- If `end_date` is not `null`, appointment happens once
- Match against `start_date` field

### Invoice Model

```typescript
interface Invoice {
  id: number;
  appointment_id: number | null;
  pet_sit_id: number | null;
  pet_id: number;
  pet_name: string;  // Added by backend for convenience

  date_completed: string;  // ISO 8601 (YYYY-MM-DDTHH:MM:SS.000Z)
  compensation: number;     // DOLLARS (e.g., 35.00 not 3500)

  paid: boolean;
  pending: boolean;
  title: string;
  cancelled: boolean;

  // Shared walk fields (optional)
  is_shared: boolean;
  split_percentage: number;
  owner_amount: number | null;
  walker_amount: number | null;
  completed_by_user_id: number | null;

  created_at: string;  // ISO 8601
  updated_at: string;  // ISO 8601
}
```

**CRITICAL: Compensation is in DOLLARS, not cents!**

**Validation:**
- Must have either `appointment_id` OR `pet_sit_id` (not both, not neither)

### Cancellation Model

```typescript
interface Cancellation {
  id: number;
  appointment_id: number;
  date: string;  // ISO date (YYYY-MM-DD)
  note: string | null;
  created_at: string;  // ISO 8601
  updated_at: string;  // ISO 8601
}
```

**Purpose:** Represents a date-specific cancellation for recurring appointments.

---

## Critical Notes

### 💰 Currency Format

**EXTREMELY IMPORTANT:**

All monetary values are stored and transmitted as **DECIMAL DOLLARS**, NOT integer cents.

```javascript
// ✅ CORRECT
compensation: 35.00  // $35.00
thirty: 25.00        // $25.00

// ❌ WRONG (this is NOT how it works)
compensation: 3500   // This would be $3500, not $35
```

**Display Format:**
```javascript
const formatCurrency = (amount) => {
  if (!amount) return '$0.00';
  return `$${amount.toFixed(2)}`;
};
```

**Do NOT divide by 100** - the values are already in dollars.

---

### 📅 Date Parsing

**CRITICAL:** Always parse dates in local timezone to avoid off-by-one errors.

```javascript
// ✅ CORRECT - Local timezone
const parseDate = (dateString) => {
  const [year, month, day] = dateString.split('-');
  return new Date(year, month - 1, day);
};

// ❌ WRONG - UTC timezone (causes bugs)
const date = new Date("2026-01-17");  // May become 2026-01-16 in some timezones
```

**Why:** JavaScript's `new Date("YYYY-MM-DD")` parses as UTC midnight, which may be the previous day in your local timezone.

---

### ✅ Completion Status

**Do NOT use `appointment.completed` field** - it's deprecated and unreliable.

Instead, check if an invoice exists:

```javascript
const isWalkCompleted = (appointment, invoices, date) => {
  return invoices.some(invoice =>
    invoice.appointment_id === appointment.id &&
    invoice.date_completed === date &&
    !invoice.cancelled
  );
};
```

**Why:** Completion is tracked by creating invoices. The `appointment.completed` field is not used by the app.

---

### 🔄 Recurring Appointments

Filter recurring appointments by checking day-of-week flags:

```javascript
const isAppointmentForDate = (appointment, date, cancellations) => {
  // Skip permanently cancelled
  if (appointment.cancelled) return false;

  // Skip date-specific cancellations
  const dateString = formatDate(date);  // YYYY-MM-DD
  const isCancelled = cancellations.some(c =>
    c.appointment_id === appointment.id &&
    c.date === dateString
  );
  if (isCancelled) return false;

  // For recurring (end_date is null)
  if (!appointment.end_date) {
    const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'lowercase' });
    return appointment[dayOfWeek] === true;
  }

  // For one-time (has end_date)
  return appointment.start_date === dateString;
};
```

---

## Error Handling

### HTTP Status Codes

| Code | Meaning | Action |
|------|---------|--------|
| 200 | OK | Success |
| 201 | Created | Resource created successfully |
| 401 | Unauthorized | Token invalid/expired - logout user |
| 403 | Forbidden | Not authorized for this resource |
| 404 | Not Found | Resource doesn't exist |
| 422 | Unprocessable Entity | Validation errors - show to user |
| 500 | Internal Server Error | Show generic error, log details |

### Error Response Format

```json
{
  "error": "Invalid credentials",
  "errors": ["Username is required", "Password is too short"]
}
```

### Handling in Code

```javascript
try {
  const response = await fetch(url, options);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    // Handle 401 - logout user
    if (response.status === 401) {
      await AsyncStorage.removeItem('jwt');
      // Navigate to login
      return;
    }

    // Extract error message
    let message = 'An error occurred';
    if (data.errors && Array.isArray(data.errors)) {
      message = data.errors.join(', ');
    } else if (data.error) {
      message = data.error;
    }

    throw new Error(message);
  }

  return await response.json();
} catch (error) {
  console.error('API Error:', error);
  throw error;
}
```

---

## Usage Examples

### Complete Daily Workflow

```javascript
// 1. Load user data on app start
const userData = await refreshUser();  // GET /me

// 2. Filter today's walks
const todaysWalks = filterTodaysAppointments(
  userData.appointments,
  userData.cancellations
);

// 3. Check which are completed
const completedWalks = todaysWalks.filter(walk =>
  isWalkCompleted(walk, userData.invoices, today)
);

// 4. Calculate today's earnings
const todaysEarnings = userData.invoices
  .filter(inv => inv.date_completed === todayString)
  .reduce((sum, inv) => sum + inv.compensation, 0);

// 5. Complete a walk
await completeWalk(appointmentId, todayString);  // POST /appointments/:id/complete_day

// 6. Refresh to get new invoice
await refreshUser();  // GET /me
```

### Invoice Management

```javascript
// 1. Filter invoices by month
const monthInvoices = user.invoices.filter(inv => {
  const date = new Date(inv.date_completed);
  return date.getMonth() === selectedMonth &&
         date.getFullYear() === selectedYear &&
         !inv.cancelled;
});

// 2. Group by pet
const invoicesByPet = {};
monthInvoices.forEach(inv => {
  if (!invoicesByPet[inv.pet_id]) {
    invoicesByPet[inv.pet_id] = { unpaid: [], paid: [] };
  }

  if (inv.paid) {
    invoicesByPet[inv.pet_id].paid.push(inv);
  } else {
    invoicesByPet[inv.pet_id].unpaid.push(inv);
  }
});

// 3. Mark multiple as paid
const unpaidIds = unpaidInvoices.map(inv => inv.id);
await markInvoicesPaid(unpaidIds);  // PATCH /invoices/paid

// 4. Refresh to get updated data
await refreshUser();  // GET /me
```

---

**Last Updated:** January 17, 2026
**Maintained by:** WalkPocket Development Team

For questions or clarifications, see:
- `MVP_IMPLEMENTATION_PLAN.md` - Project status and features
- `CLAUDE_CONTINUATION_PROMPT.md` - Development continuation guide

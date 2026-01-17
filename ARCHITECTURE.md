# Architecture Overview

This document explains the architecture decisions and patterns used in this starter template.

## Architecture Principles

### 1. Separation of Concerns
- **Screens**: User-facing views with business logic
- **Components**: Reusable UI elements
- **Context**: Global state management
- **Services**: External integrations (push notifications, analytics)
- **Utils**: Pure functions and helpers

### 2. Single Responsibility
Each file/function has one clear purpose. Large components are split into smaller, focused pieces.

### 3. DRY (Don't Repeat Yourself)
Common functionality is extracted into:
- Utility functions (`safeApiCall`, `handleApiError`)
- Shared styles (`commonStyles`)
- Reusable components (`LoadingIndicator`, `TabBar`)
- Custom hooks (`useLoadingState`)

## Core Patterns

### Authentication Pattern

**Flow:**
```
User Login → API Call → Store Token → Update Context → Navigate to App
    ↓
AsyncStorage → Persist Token
    ↓
App Restart → Load Token → Validate with /me → Restore Session
```

**Implementation:**
- `UserContext.js` manages auth state
- Token stored in AsyncStorage for persistence
- Auto-login on app startup
- Handles token expiration (401 responses)

**Why this pattern?**
- Simple and works for 90% of apps
- No additional dependencies
- Easy to understand and debug

### API Call Pattern

**Wrapper Architecture:**
```
Component → safeApiCall → fetch → Handle Response
                ↓
          Handle Errors → User-Friendly Messages
                ↓
          Timeout & Retry Logic
```

**Features:**
- 10-second timeout prevents hanging requests
- Automatic retry with exponential backoff
- Request ID tracking for debugging
- Normalized error handling

**Why this pattern?**
- Consistent error handling across app
- Better UX with timeout protection
- Easy debugging with request IDs
- Network resilience with retries

### Navigation Pattern

**Global Navigation Reference:**
```javascript
export const navigationRef = React.createRef();

export function navigate(name, params) {
  navigationRef.current?.navigate(name, params);
}
```

**Why this pattern?**
- Navigate from anywhere (services, utils, deep links)
- No prop drilling needed
- Centralized navigation logic

**When to use:**
- Push notification handlers
- Deep link handlers
- Service-triggered navigation
- API error handlers (redirect to login)

### State Management Pattern

**Context API + AsyncStorage:**
```
UserContext (Global State)
    ↓
AsyncStorage (Persistence)
    ↓
Component (Local State)
```

**Why Context API instead of Redux?**
- Less boilerplate for simple state
- Built into React
- Sufficient for most mobile apps
- Easy to migrate to Redux later if needed

**When to add Redux:**
- Complex state with many interconnected pieces
- Need time-travel debugging
- Multiple developers need strict patterns

### Error Handling Pattern

**Multi-Layer Approach:**
```
ErrorBoundary (React Errors)
    ↓
try/catch (Async Errors)
    ↓
handleApiError (API Errors)
    ↓
Alert/Toast (User Notification)
```

**Hierarchy:**
1. **ErrorBoundary**: Catches React render errors, shows fallback UI
2. **try/catch**: Handles async operations and API calls
3. **handleApiError**: Converts errors to user-friendly messages
4. **Logger**: Logs errors for debugging

**Why this pattern?**
- Prevents app crashes
- User-friendly error messages
- Debug information preserved
- Recoverable vs non-recoverable errors

## File Organization

### Why this structure?

```
/screens      - User-facing views
/components   - Reusable pieces
/context      - Global state
/services     - External integrations
/utils        - Pure functions
/hooks        - Custom React hooks
/styles       - Design system
```

**Benefits:**
- Easy to find files by purpose
- Clear boundaries between concerns
- Scales well as app grows
- New developers can navigate quickly

**When to add new folders:**
- `/models` - If you add TypeScript interfaces/types
- `/navigation` - If navigation becomes complex
- `/api` - If you have many API endpoints
- `/features` - If you adopt feature-based structure

## Design Decisions

### Environment Configuration

**Pattern:** `.env` files + `config.js`

**Why?**
- Easy to switch environments
- Single source of truth
- No hardcoded values
- Works with EAS Build

**Alternative:** Could use Expo Constants, but this is simpler and more explicit.

### Styling Approach

**Pattern:** StyleSheet + Theme Object

**Why not styled-components?**
- StyleSheet is built-in
- Better performance
- Simpler for React Native
- Theme object provides consistency

**Why not Tailwind?**
- NativeWind adds build complexity
- StyleSheet + theme is sufficient
- More explicit about platform differences

### Typography & Fonts

**Pattern:** Custom fonts (Montserrat) + theme system

**Why custom fonts?**
- Professional appearance
- Brand consistency
- iOS system fonts vary by OS version

**Loading:** Uses expo-font with useFonts hook for reliability

### Navigation Strategy

**Pattern:** Single Stack Navigator + Tab Bar Component

**Why not React Navigation Tabs?**
- More control over tab bar appearance
- Custom animations and transitions
- Simpler for iOS-focused apps

**When to switch:**
- If you need Android-specific tab behavior
- If you want built-in tab animations
- If complexity justifies built-in solution

## Performance Considerations

### Bundle Size
- **Current**: ~2.5MB (minimal dependencies)
- **Keep minimal**: Only add packages you need
- **Code splitting**: Use lazy loading for large features

### API Optimization
- **Timeouts**: Prevent hanging requests
- **Retries**: Handle transient failures
- **Request IDs**: Debug performance issues
- **Caching**: Can be added with React Query

### Rendering Performance
- **Memo**: Use React.memo for expensive components
- **Callback**: Use useCallback for event handlers
- **FlatList**: Use for long lists (not ScrollView)
- **Images**: Use expo-image for better performance

## Security Best Practices

### Token Storage
- **Current**: AsyncStorage (unencrypted)
- **Better**: expo-secure-store for sensitive data
- **Why AsyncStorage?**: Simpler, sufficient for most apps

### API Security
- **HTTPS**: Always use HTTPS in production
- **Timeout**: Prevents hanging requests
- **Error messages**: Don't expose sensitive info

### Input Validation
- **Client-side**: Basic validation for UX
- **Server-side**: Real validation happens on backend
- **Never trust client**: Always validate on server

## Testing Strategy

### What to test:
1. **Utils**: `safeApiCall`, `handleApiError` (unit tests)
2. **Components**: Render tests with React Testing Library
3. **Screens**: Integration tests
4. **User flows**: E2E tests with Detox

### Not included:
Tests aren't included in starter to keep it simple, but should be added for production apps.

## Extending the Template

### Adding New Features

1. **New Screen:**
   - Create in `/screens`
   - Add to navigator in `App.js`
   - Use existing patterns

2. **New API Endpoint:**
   - Add method in `UserContext.js` or create new context
   - Use `safeApiCall` or `safeAuthApiCall`
   - Handle errors with `handleApiError`

3. **New Reusable Component:**
   - Create in `/components`
   - Use theme from `styles/theme.js`
   - Make it configurable with props

4. **New Service:**
   - Create in `/services`
   - Export singleton instance
   - Use in `App.js` or contexts

### When to Refactor

**Move to Redux when:**
- State becomes deeply nested
- Many components need same data
- Complex state updates

**Split contexts when:**
- Single context has >200 lines
- Unrelated state grouped together
- Performance issues from re-renders

**Extract hooks when:**
- Logic used in multiple components
- Component becomes >300 lines
- Stateful logic can be reused

## Future Improvements

### Potential Additions:
- [ ] TypeScript support
- [ ] React Query for API caching
- [ ] Zustand for simpler state management
- [ ] Sentry for error tracking
- [ ] CodePush for OTA updates
- [ ] Detox for E2E testing
- [ ] Storybook for component development

### Why not included:
These add complexity. Start simple, add as needed.

---

**Remember:** Architecture should serve your needs. These patterns work for most iOS apps, but adapt them as your app grows.

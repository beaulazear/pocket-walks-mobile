# Setup Checklist for New Project

Use this checklist when creating a new app from this template.

## Initial Setup

- [ ] **Copy Template**: Copy entire `react-native-starter` folder to new project directory
- [ ] **Rename Project**: Update project name throughout codebase
  - [ ] Update `name` and `slug` in `app.config.js`
  - [ ] Update `name` in `package.json`
  - [ ] Update `APP_NAME` in `.env` files
  - [ ] Update scheme in `app.config.js` and `config.js`

## Configuration

- [ ] **Bundle Identifiers** (iOS)
  - [ ] Update `bundleIdentifier` in `app.config.js` (both dev and prod)
  - [ ] Format: `com.yourcompany.yourapp` or `com.yourcompany.yourapp.dev`

- [ ] **Expo Project**
  - [ ] Create new Expo project: `eas init`
  - [ ] Update `projectId` in `app.config.js` under `extra.eas`
  - [ ] Update `projectId` in `services/PushNotificationService.js`

- [ ] **Environment Variables**
  - [ ] Copy `.env.example` to `.env`
  - [ ] Update `API_URL` in `.env.development` with your dev API
  - [ ] Update `API_URL` in `.env.production` with your prod API
  - [ ] Run `npm run set-env:dev` to activate development environment

## Backend Integration

- [ ] **API Endpoints**: Ensure your backend has these endpoints:
  - [ ] `POST /login` - Returns `{ token, user }`
  - [ ] `POST /signup` - Returns `{ token, user }`
  - [ ] `GET /me` - Returns user object (requires auth)
  - [ ] `PATCH /users/:id` - Update user (requires auth)
  - [ ] `POST /logout` - Optional logout endpoint

- [ ] **User Object**: Update `UserContext.js` if your user structure differs
  - [ ] Check token field name (`token` vs `access_token`)
  - [ ] Check user fields (`id`, `email`, `name`, etc.)

## Branding & Design

- [ ] **Colors**: Update color scheme in `styles/theme.js`
  - [ ] Primary color
  - [ ] Secondary/accent colors
  - [ ] Success/warning/error colors
  - [ ] Background/surface colors

- [ ] **Typography**: Update fonts if needed
  - [ ] Update font imports in `App.js`
  - [ ] Update font families in `styles/theme.js`

- [ ] **Assets**
  - [ ] Replace app icon (`assets/icon.png`) - 1024x1024
  - [ ] Replace splash screen (`assets/splash.png`) - 2048x2048
  - [ ] Replace adaptive icon (`assets/adaptive-icon.png`) - 1024x1024
  - [ ] Add favicon (`assets/favicon.png`) - 48x48

## Features Configuration

- [ ] **Push Notifications**
  - [ ] Update project ID in `PushNotificationService.js`
  - [ ] Add backend endpoint to store push tokens
  - [ ] Update `UserContext.js` to send token to backend

- [ ] **Deep Linking** (if needed)
  - [ ] Uncomment `associatedDomains` in `app.config.js`
  - [ ] Update domain to your domain
  - [ ] Add deep link handling in `App.js`

- [ ] **Analytics** (optional)
  - [ ] Add analytics service (Segment, Mixpanel, etc.)
  - [ ] Track key events (signup, login, screen views)

## Dependencies

- [ ] **Install Dependencies**: Run `npm install`
- [ ] **Check for Updates**: Run `npm outdated` and update if needed
- [ ] **Add Project-Specific Packages**:
  - [ ] Image picker: `expo-image-picker` (if needed)
  - [ ] Camera: `expo-camera` (if needed)
  - [ ] Location: `expo-location` (if needed)
  - [ ] Maps: `react-native-maps` (if needed)

## Testing

- [ ] **Test on Expo Go**
  - [ ] Run `npm start`
  - [ ] Test on iOS device with Expo Go
  - [ ] Verify all screens load correctly

- [ ] **Test Authentication Flow**
  - [ ] Test signup with valid data
  - [ ] Test login with credentials
  - [ ] Test logout
  - [ ] Test token persistence (close app and reopen)

- [ ] **Test API Integration**
  - [ ] Verify API calls work
  - [ ] Test error handling (network errors, 401, 500, etc.)
  - [ ] Test with production API URL

## App Store Preparation

- [ ] **EAS Build Setup**
  - [ ] Run `eas build:configure`
  - [ ] Update credentials for iOS
  - [ ] Create development build: `eas build --profile development --platform ios`

- [ ] **App Store Connect**
  - [ ] Create app in App Store Connect
  - [ ] Fill in app information
  - [ ] Add screenshots
  - [ ] Add app description

- [ ] **Privacy Policy** (required for App Store)
  - [ ] Create privacy policy document
  - [ ] Host on website
  - [ ] Add link to app.config.js

## Pre-Launch

- [ ] **Version Numbers**
  - [ ] Set version to `1.0.0` in `app.config.js`
  - [ ] Set build number to `1`

- [ ] **Environment**
  - [ ] Switch to production: `npm run set-env:prod`
  - [ ] Verify production API URL is correct
  - [ ] Test with production API

- [ ] **Final Checks**
  - [ ] Remove console.logs (or verify logger disables them)
  - [ ] Test all critical user flows
  - [ ] Test on different iOS devices/simulators
  - [ ] Check app doesn't crash on errors

## Launch

- [ ] **Production Build**
  - [ ] Run `eas build --platform ios --profile production`
  - [ ] Submit to App Store: `eas submit --platform ios`

- [ ] **Post-Launch**
  - [ ] Monitor crash reports
  - [ ] Monitor API errors
  - [ ] Gather user feedback
  - [ ] Plan first update

## Optional Enhancements

- [ ] Add onboarding screens
- [ ] Add forgot password flow
- [ ] Add social login (Apple, Google)
- [ ] Add biometric authentication
- [ ] Add offline support
- [ ] Add pull-to-refresh on all lists
- [ ] Add skeleton loaders
- [ ] Add animations and transitions
- [ ] Add haptic feedback throughout app
- [ ] Add app ratings prompt
- [ ] Add share functionality
- [ ] Set up error tracking (Sentry)
- [ ] Set up performance monitoring

---

**Notes:**
- Keep this checklist updated as you add features to the template
- Mark items complete as you go
- Some items may not apply to every project

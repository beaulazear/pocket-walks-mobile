# WalkPocket Mobile - Deployment Guide

## 🎉 Current Status: MVP Complete & Ready for TestFlight!

All MVP screens have been built and are ready for deployment. This guide will walk you through testing on Expo Go and deploying to TestFlight.

---

## Testing on Expo Go

### Option 1: Expo Go App (Quick Testing)

The Expo development server is already running!

1. **On your iPhone**, open the **Expo Go** app
2. **Scan the QR code** from your terminal (or visit `http://localhost:19000` to see it)
3. The app will load and you can test all features

**Test these features:**
- ✅ Login/Signup
- ✅ Today's Walks screen (will be empty until you have data)
- ✅ Pets screen (will fetch from your API)
- ✅ Pet Details
- ✅ Navigation between tabs

### Option 2: iOS Simulator (If Xcode installed)

In the Expo terminal, press **`i`** to open the iOS Simulator

---

## Deploying to TestFlight

### Prerequisites

1. **Apple Developer Account** ($99/year) ✅ You have this
2. **Expo Account** - Sign up at https://expo.dev if you haven't
3. **App Store Connect** - Your app should exist there (you mentioned you have one already)

---

## Step 1: Login to Expo

```bash
eas login
```

Enter your Expo credentials (or create an account if new).

---

## Step 2: Configure Your Project

Update `eas.json` with your Apple details:

```json
{
  "submit": {
    "production": {
      "ios": {
        "appleId": "your-email@example.com",  // Your Apple ID
        "ascAppId": "1234567890",              // From App Store Connect
        "appleTeamId": "ABCD123456"            // Your Team ID
      }
    }
  }
}
```

**To find these values:**
- **Apple ID**: Your email used for Apple Developer account
- **ascAppId**: Go to App Store Connect → Your App → App Information → General → Apple ID
- **appleTeamId**: Go to https://developer.apple.com/account → Membership → Team ID

---

## Step 3: Build for TestFlight (Preview Build)

This creates an internal build you can test on real devices:

```bash
eas build --platform ios --profile preview
```

**What happens:**
1. EAS will ask you to configure iOS credentials (let it handle automatically)
2. It will upload your code to Expo's servers
3. Build will take 10-20 minutes
4. You'll get a build URL when complete

**Tips:**
- First build takes longer (creating certificates)
- Subsequent builds are faster
- You can close your terminal - build happens in the cloud

---

## Step 4: Install on Your iPhone (Internal Testing)

After the build completes:

**Option A: Via TestFlight**
```bash
eas submit --platform ios --latest
```

This submits your build to App Store Connect TestFlight.

**Option B: Direct Install (Faster for testing)**
1. Go to the build URL from step 3
2. Scan the QR code with your iPhone
3. Follow the prompts to install

---

## Step 5: Production Build (For App Store)

Once you've tested and are ready for the App Store:

```bash
# Build production version
eas build --platform ios --profile production

# Submit to App Store Connect
eas submit --platform ios --latest
```

---

## Step 6: App Store Connect Setup

### Required Assets

You'll need these for App Store submission:

#### 1. **App Icon** (1024x1024px)
- No transparency
- No rounded corners
- PNG format

#### 2. **Screenshots** (Required sizes)
- 6.7" iPhone (1290 x 2796 px) - 3-10 images
- 5.5" iPhone (1242 x 2208 px) - 3-10 images

**Pro tip:** Use the iOS Simulator to capture screenshots at the right sizes.

#### 3. **App Description**
Example:
```
WalkPocket helps professional dog walkers manage their business on the go.

Features:
• View today's walking schedule
• Track daily earnings in real-time
• Manage client pets and their details
• Complete walks with one tap
• Access pet notes and special instructions

Built for dog walkers, by dog walkers. Stay organized and never miss a walk!
```

#### 4. **Keywords** (100 characters max)
```
dog walking, pet care, walker schedule, dog walker, pet business, walk tracker
```

#### 5. **Privacy Policy URL**
You'll need to host a privacy policy. Quick option: Use GitHub Pages or your website.

#### 6. **Support URL**
Your contact page or support email.

---

## Build Profiles Explained

### Development
```bash
eas build --platform ios --profile development
```
- For simulator only
- Includes dev tools
- Not for real devices

### Preview (Recommended for Testing)
```bash
eas build --platform ios --profile preview
```
- For real devices
- Internal distribution (TestFlight)
- Faster iteration

### Production
```bash
eas build --platform ios --profile production
```
- For App Store release
- Optimized build
- Code signing for distribution

---

## Common Issues & Solutions

### Issue: Build fails with certificate error
**Solution:**
```bash
eas credentials
```
Select "Remove credentials" and rebuild - EAS will create new ones.

### Issue: "No bundle identifier"
**Solution:** Already set in `app.config.js` as `com.beaulazear.walkpocket` ✅

### Issue: Build succeeds but app crashes on open
**Solution:** Check these:
1. `.env` file has correct API URL
2. API is accessible (not localhost)
3. Check Expo dashboard logs

### Issue: Expo Go works but TestFlight build doesn't
**Solution:** Some native modules work differently. Use `preview` build profile for testing.

---

## Testing Checklist

Before submitting to App Store, test:

- [ ] Login with real credentials
- [ ] Fetch pets from production API
- [ ] View today's walks
- [ ] Navigate between all tabs
- [ ] Complete walk action
- [ ] Cancel walk action
- [ ] View pet details
- [ ] Pull-to-refresh on all screens
- [ ] App doesn't crash on empty states
- [ ] Profile screen shows user data
- [ ] Logout works correctly

---

## Next Steps After MVP

Once you have the app working in TestFlight, you can add:

### Phase 2 Features
- Calendar view (using react-native-calendars we installed)
- Create/edit appointments
- Add/edit pets
- Earnings screen
- Financial tracking

### Phase 3 Features
- Map view with routes
- Route optimization
- Team collaboration
- Appointment sharing

---

## Quick Reference Commands

```bash
# Start development server
npm start

# Build for TestFlight testing
eas build --platform ios --profile preview

# Build for App Store
eas build --platform ios --profile production

# Submit to TestFlight/App Store
eas submit --platform ios --latest

# Check build status
eas build:list

# View credentials
eas credentials

# Update environment variables
# Edit .env, then rebuild
```

---

## Environment Variables

Your app is currently configured to use:
- **API URL**: `https://dog-walking-app.onrender.com`
- **Environment**: Development

To switch to production:
```bash
cp .env.production .env
eas build --platform ios --profile production
```

---

## Support

**Expo Documentation:** https://docs.expo.dev/build/introduction/
**EAS Build:** https://docs.expo.dev/build/setup/
**App Store Review Guidelines:** https://developer.apple.com/app-store/review/guidelines/

**Having issues?** Check:
1. Expo dashboard: https://expo.dev/accounts/[your-account]/projects
2. Build logs in Expo dashboard
3. App Store Connect for submission status

---

## 🚀 You're Ready!

Your MVP is complete with:
- ✅ 3 core screens (Today's Walks, Pets, Pet Detail)
- ✅ API integration with production backend
- ✅ Navigation and tab bar
- ✅ Pull-to-refresh
- ✅ Empty states
- ✅ Loading indicators
- ✅ Error handling

Run `eas build --platform ios --profile preview` to get started!

---

**Last Updated:** January 16, 2026
**App Version:** 1.0.0
**Build Number:** 1

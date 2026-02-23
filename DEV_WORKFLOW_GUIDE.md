# Development & Deployment Workflow - Quick Reference

**Project:** WalkPocket Mobile (React Native iOS)
**Last Updated:** February 22, 2026

---

## 📋 Table of Contents

1. [Daily Development Workflow](#daily-development-workflow)
2. [Building & Testing](#building--testing)
3. [Production Deployment](#production-deployment)
4. [Configuration Reference](#configuration-reference)
5. [Troubleshooting](#troubleshooting)

---

## 🚀 Daily Development Workflow

### **Start Local Development Server**

```bash
cd /Users/beaulazear/Desktop/walkpocket-mobile

# Start dev server (use port 8082 if 8081 is taken by other projects)
npx expo start --port 8082

# OR with cache clearing
npx expo start --clear --port 8082
```

### **Connect Your iPhone**

1. **Open "Pocket Walks (Dev)"** app from TestFlight (Internal Testing)
2. **Scan QR code** from terminal
3. **Live reload enabled!** Edit → Save → Instant updates ⚡

### **Quick Tips**

- **Scoop on port 8081** / **WalkPocket on port 8082** - Can run both simultaneously!
- **No rebuild needed** for most changes (screens, components, styles)
- **Only rebuild** when adding native dependencies or changing config

---

## 🔨 Building & Testing

### **Development Client Build** (For Local Testing)

**When to use:** First time setup, or when adding native modules

```bash
# Build development client (Ad Hoc distribution)
npx eas-cli build --profile development --platform ios
```

**Timeline:**
- Build: ~15-20 minutes (EAS cloud servers)
- **Total: ~15-20 minutes**

**After build completes, install on your iPhone:**

**Method 1: Direct Install via EAS CLI (Recommended)**
```bash
npx eas-cli build:run --profile development --platform ios --latest
```
This downloads and installs via USB to your connected iPhone.

**Method 2: Install via Browser**
1. Copy the build URL from terminal (https://expo.dev/accounts/...)
2. Open link in Safari on your iPhone
3. Tap "Install"
4. Go to Settings → General → VPN & Device Management
5. Trust the developer profile

**After installation:**
1. Open **"Pocket Walks"** dev client app on iPhone
2. Scan QR code from dev server terminal
3. Start coding with live reload!

**Note:** Dev builds use Ad Hoc distribution and can't be submitted to TestFlight. They install directly on your device.

---

### **Production Build** (For TestFlight External/App Store)

**When to use:** Ready for beta testers or App Store submission

```bash
# Build for production
npx eas-cli build --profile release --platform ios

# After build completes, submit to TestFlight
npx eas-cli submit --profile release --platform ios
```

**Timeline:**
- Build: ~15-20 minutes
- Submit to App Store Connect: ~2-5 minutes
- Apple processing: ~5-30 minutes
- **First build:** Apple review (~1-2 days) before appearing in TestFlight
- **Subsequent builds:** Available immediately in TestFlight

**After submission:**
1. Go to [App Store Connect](https://appstoreconnect.apple.com/)
2. Navigate to **Pocket Walks** → **TestFlight**
3. Add external testers (if first build)
4. Wait for Apple review
5. Once approved, testers can download from TestFlight

---

## 🎯 Production Deployment

### **Full Production Deployment Steps**

1. **Final Testing**
   - Test all features in dev client
   - Check production API endpoint
   - Verify build number incremented

2. **Build for Production**
   ```bash
   npx eas-cli build --profile release --platform ios
   ```

3. **Submit to TestFlight**
   ```bash
   npx eas-cli submit --profile release --platform ios
   ```

4. **TestFlight Distribution**
   - External testers get update automatically
   - Collect feedback
   - Fix critical bugs if needed

5. **App Store Submission** (When ready for public release)
   - Go to App Store Connect
   - Select TestFlight build
   - Fill out App Store metadata
   - Submit for App Store review
   - Wait for approval (~1-3 days)
   - Release to App Store! 🎉

---

## ⚙️ Configuration Reference

### **Critical Files**

#### **eas.json** - Build Configuration

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": false  // ⚠️ MUST be false for device builds!
      }
    },
    "release": {
      "developmentClient": false,
      "distribution": "store"
    }
  },
  "submit": {
    "development": {
      "ios": {}  // ⚠️ Required for dev client TestFlight submission!
    },
    "release": {
      "ios": {}
    }
  }
}
```

**Common Mistakes:**
- ❌ `"simulator": true` - Creates `.tar.gz`, can't submit to TestFlight
- ✅ `"simulator": false` - Creates `.ipa`, can submit to TestFlight

---

#### **app.config.js** - App Configuration

**Required Settings:**

```javascript
module.exports = {
  expo: {
    name: 'walkpocket',  // MUST be static (no conditionals)
    slug: 'walkpocket',
    bundleIdentifier: 'com.beaulazear.walkpocket',  // MUST be hardcoded

    ios: {
      displayName: 'Pocket Walks',
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,  // ⚠️ Required for App Store!
        // ... other permissions
      }
    },

    plugins: [
      'expo-font',
      'expo-secure-store',
      'expo-notifications',
      'expo-dev-client',  // ⚠️ Required for dev client!
    ]
  }
}
```

**Common Issues:**
- ❌ Missing `ITSAppUsesNonExemptEncryption` → App Store processing fails
- ❌ Missing `expo-dev-client` in plugins → Dev client doesn't work properly
- ❌ Dynamic app name/bundle ID → Build errors

---

#### **.env Files** - Environment Variables

```bash
# .env (active environment)
APP_ENV=development
API_URL=https://dog-walking-app.onrender.com
APP_NAME=WalkPocket Dev

# .env.development
APP_ENV=development
API_URL=https://dog-walking-app.onrender.com
APP_NAME=WalkPocket Dev

# .env.production
APP_ENV=production
API_URL=https://dog-walking-app.onrender.com
APP_NAME=WalkPocket
```

---

## 🔍 Useful Commands

### **Check Build Status**

```bash
# List recent builds
npx eas-cli build:list --platform ios --limit 5

# Check specific profile builds
npx eas-cli build:list --platform ios --profile development --limit 3
npx eas-cli build:list --platform ios --profile release --limit 3
```

### **Check EAS Login**

```bash
npx eas-cli whoami
```

### **Update Dependencies**

```bash
# Update Expo SDK packages
npx expo install --fix

# Update EAS CLI
npm install -g eas-cli@latest
```

---

## 🐛 Troubleshooting

### **Issue: White app icon with cloud (can't install)**

**Cause:** Simulator build or device UDID not registered
**Fix:**
1. Check `eas.json`: `"simulator": false`
2. Install via EAS CLI: `npx eas-cli build:run --profile development --platform ios --latest`
3. Or open build URL in Safari on iPhone and trust profile in Settings

---

### **Issue: "Invalid Provisioning Profile for Apple App Store distribution"**

**Cause:** Trying to submit Ad Hoc build (`"distribution": "internal"`) to TestFlight
**Fix:** Development builds use Ad Hoc distribution and install directly - don't use `--auto-submit`
- Install via: `npx eas-cli build:run --profile development --platform ios --latest`
- Or open build URL in Safari on iPhone

---

### **Issue: Build succeeds but dev client doesn't connect**

**Cause:** Missing `expo-dev-client` in plugins
**Fix:** Add to `app.config.js`:
```javascript
plugins: [
  // ... other plugins
  'expo-dev-client',
]
```

---

### **Issue: Build artifacts expired**

**Cause:** Builds older than 30 days are deleted by EAS
**Fix:** Rebuild with `npx eas-cli build --profile [PROFILE] --platform ios --auto-submit`

---

### **Issue: App Store Connect processing stuck**

**Cause:** Missing `ITSAppUsesNonExemptEncryption` in infoPlist
**Fix:** Add to `app.config.js`:
```javascript
ios: {
  infoPlist: {
    ITSAppUsesNonExemptEncryption: false,
    // ... rest of plist
  }
}
```

---

### **Issue: Can't scan QR code / dev client won't connect**

**Possible causes:**
1. **Different WiFi networks** - Computer and phone must be on same WiFi
2. **Firewall blocking** - Check Mac firewall settings
3. **Wrong dev server** - Make sure running on correct port (8082)

**Fixes:**
```bash
# Try tunnel mode (works even with WiFi issues)
npx expo start --tunnel --port 8082

# Restart dev server
# Press 'r' in terminal to reload
```

---

### **Issue: Port 8081 already in use**

**Cause:** Another Expo project (scoop-mobile) is running
**Fix:** Use different port
```bash
npx expo start --port 8082
```

**Multiple projects:**
- Scoop: Port 8081
- WalkPocket: Port 8082
- Both can run simultaneously!

---

## 📱 Testing Workflow Comparison

### **Development Client (Internal TestFlight)**

**Pros:**
- ✅ Live reload (instant updates)
- ✅ Fast iteration
- ✅ Full native modules work
- ✅ Test with production API

**Cons:**
- ❌ Requires computer nearby
- ❌ Needs WiFi connection
- ❌ One-time build setup (~30 min)

**Best for:** Daily development, testing new features

---

### **Production Build (External TestFlight)**

**Pros:**
- ✅ Standalone app (no computer needed)
- ✅ Identical to App Store version
- ✅ Share with beta testers
- ✅ Real-world testing

**Cons:**
- ❌ No live reload
- ❌ 15-20 min per build
- ❌ Slower iteration

**Best for:** Beta testing, pre-release validation

---

## 🎯 Quick Decision Guide

**When should I build a new dev client?**
- ✅ First time setup
- ✅ Added new native module (expo-*, @react-native-*)
- ✅ Changed app.config.js or eas.json
- ✅ Major Expo SDK upgrade
- ❌ Changed screens, components, styles (just use live reload!)
- ❌ Changed API logic (just use live reload!)

**When should I build for production?**
- ✅ Ready for beta testers
- ✅ Ready for App Store submission
- ✅ Need to test without dev server
- ✅ Weekly release to testers
- ❌ Testing small UI changes (use dev client!)
- ❌ Still in active development (use dev client!)

---

## 🚀 Recommended Workflow

### **Weekly Cycle**

**Monday-Thursday:** Development
```bash
# Terminal 1: Dev server
npx expo start --port 8082

# Edit code → Save → See changes instantly
# No rebuilding needed!
```

**Friday:** TestFlight Update
```bash
# Build and submit production update
npx eas-cli build --profile release --platform ios
npx eas-cli submit --profile release --platform ios

# Share with testers via TestFlight
```

**As Needed:** Dev Client Rebuild
```bash
# Only when adding native modules or config changes
npx eas-cli build --profile development --platform ios

# Then install directly (don't submit to TestFlight)
npx eas-cli build:run --profile development --platform ios --latest
```

---

## 📞 Resources

- **App Store Connect:** https://appstoreconnect.apple.com/
- **Expo Dashboard:** https://expo.dev/accounts/beaulazear/projects/walkpocket
- **EAS Docs:** https://docs.expo.dev/build/introduction/
- **Backend API:** https://dog-walking-app.onrender.com

---

## 🎓 Key Learnings

### **What We Figured Out**

1. **Dev builds need TestFlight Internal Testing** - Can't direct install Ad Hoc builds easily
2. **Simulator builds don't work on devices** - Always use `"simulator": false`
3. **`ITSAppUsesNonExemptEncryption` is required** - App Store Connect fails without it
4. **`expo-dev-client` must be in plugins** - Not just dependencies
5. **Multiple projects can run simultaneously** - Just use different ports
6. **Build artifacts expire after 30 days** - Keep backups or rebuild as needed

---

**Happy coding! 🎉**

For questions, refer to this guide or check the project documentation files:
- `PROJECT_STATUS.md` - Current project status
- `MVP_IMPLEMENTATION_PLAN.md` - Feature implementation details
- `TESTFLIGHT_SUBMISSION_GUIDE.md` - TestFlight specific guidance

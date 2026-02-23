# WalkPocket TestFlight Submission Guide

## ✅ Current Status: First Build In Progress!

**EAS Project ID:** `daff5413-9f60-4f60-9f2d-ae21b407af11`
**Bundle ID:** `com.beaulazear.walkpocket`
**App Name:** walkpocket
**App Store Connect Name:** Pocket Walks
**Apple Team ID:** FX99WPY6FG (Voxxy AI, Inc.)

---

## Prerequisites Checklist

- [x] Apple Developer Account ($99/year)
- [x] Enrolled in Apple Developer Program
- [x] Apple Team ID: FX99WPY6FG
- [x] EAS CLI installed
- [x] EAS project initialized
- [x] App created in App Store Connect
- [x] Bundle ID registered in Apple Developer Portal
- [x] Apple credentials configured in EAS
- [ ] First build completing
- [ ] App submitted to TestFlight

---

## Completed Steps

### Step 1: Initialize EAS Project ✅

```bash
cd /Users/beaulazear/Desktop/walkpocket-mobile
npx eas-cli init
```

**Result:**
- Created project for @beaulazear/walkpocket
- Project ID: `daff5413-9f60-4f60-9f2d-ae21b407af11`

### Step 2: Add EAS Project ID to app.config.js ✅

Added to `app.config.js`:

```javascript
extra: {
  eas: {
    projectId: 'daff5413-9f60-4f60-9f2d-ae21b407af11'
  }
}
```

### Step 3: Create App in App Store Connect ✅

Created app with:
- **Platform:** iOS
- **Name:** Pocket Walks
- **Bundle ID:** `com.beaulazear.walkpocket`
- **SKU:** pocketwalks
- **Apple ID:** 6757970974

### Step 4: Configure Apple Credentials in EAS ✅

```bash
npx eas-cli credentials
```

Selected:
- **Build Credentials: Manage everything needed to build your project**
- **All: Set up all the required credentials**

**Result:**
- Distribution Certificate: Serial Number 62AC4997CBF12140E436A01A9439F3C9
- Provisioning Profile: Developer Portal ID 6MG2679C3Z
- Apple Team: FX99WPY6FG (Voxxy AI, Inc.)

### Step 5: Build for TestFlight 🔄 IN PROGRESS

```bash
npx eas-cli build --profile release --platform ios --clear-cache
```

Monitor at: https://expo.dev/accounts/beaulazear/projects/walkpocket/builds

---

## Critical Configuration Details

### app.config.js Settings

**IMPORTANT:** These settings were critical for build success:

```javascript
const IS_DEV = process.env.APP_ENV === 'development';

module.exports = {
  expo: {
    name: 'walkpocket',  // MUST be simple, no spaces, no conditional
    slug: 'walkpocket',  // Must match EAS project
    bundleIdentifier: 'com.beaulazear.walkpocket',  // Hardcoded, no conditional
  }
}
```

**Key Learnings:**
1. **App name must be static** - Cannot use IS_DEV conditional for name
2. **Bundle ID must be hardcoded** - Environment conditionals cause build failures
3. **Target name derived from app name** - iOS project target must match exactly
4. **Slug must match EAS project** - Created during `eas init`

### eas.json Configuration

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
    "release": {
      "developmentClient": false,
      "distribution": "store"
    }
  },
  "submit": {
    "release": {
      "ios": {}
    }
  }
}
```

**Note:** Uses "release" profile (not "production") to match Voxxy app pattern.

---

## Troubleshooting - Issues We Resolved

### Issue 1: "Could not find target 'PocketWalks' in project.pbxproj"

**Symptoms:**
- Build failed during "Configure Xcode project" step
- Error: "Could not find target 'X' in project.pbxproj"
- Target name kept changing (PocketWalks, Walkpocket, walkpocket, etc.)

**Root Cause:**
The app `name` field in app.config.js had a conditional based on `IS_DEV`:
```javascript
name: IS_DEV ? 'walkpocket dev' : 'walkpocket'
```

During EAS build, environment variables caused the name to be set differently than expected, creating a target name mismatch.

**Solution:**
Hardcode the app name:
```javascript
name: 'walkpocket',  // Always the same, no conditionals
```

### Issue 2: Bundle ID Mismatch

**Symptoms:**
- Provisioning profile for `com.beaulazear.walkpocket` doesn't match `com.beaulazear.walkpocket.dev`
- Build failed during Xcode configuration

**Root Cause:**
Bundle identifier was conditional:
```javascript
bundleIdentifier: IS_DEV ? 'com.beaulazear.walkpocket.dev' : 'com.beaulazear.walkpocket'
```

**Solution:**
Hardcode the bundle ID:
```javascript
bundleIdentifier: 'com.beaulazear.walkpocket',
```

### Issue 3: Multiple Bundle IDs Created

**Symptoms:**
- Confusion between `com.beaulazear.walkpocket` and `com.beaulazear.pocketwalks`
- Both registered in Apple Developer Portal
- Provisioning profile pointing to wrong one

**Root Cause:**
Changed app name multiple times during setup (WalkPocket → PocketWalks → walkpocket).

**Solution:**
- Settled on `com.beaulazear.walkpocket` to match original EAS project
- Updated App Store Connect app to use this bundle ID
- Deleted old provisioning profiles and regenerated

### Issue 4: Slug Mismatch

**Symptoms:**
```
Error: project:info command failed.
Project config: Slug for project identified by "extra.eas.projectId" (walkpocket) does not match the "slug" field (pocketwalks).
```

**Root Cause:**
Changed slug in app.config.js but EAS project was already created with "walkpocket".

**Solution:**
Changed slug back to match EAS project:
```javascript
slug: 'walkpocket',  // Must match what was set during eas init
```

### Issue 5: Old Provisioning Profiles Cached

**Symptoms:**
- Build kept failing even after fixing config
- Still referenced old bundle IDs in error messages

**Solution:**
1. Run `npx eas-cli credentials`
2. Select **Build Credentials**
3. Select **Provisioning Profile: Delete one from your project**
4. Delete old profile
5. Select **All: Set up all the required credentials**
6. Generate fresh provisioning profile

---

## App Store Connect Encryption Settings

When submitting, you'll be asked about encryption:

**Question:** What type of encryption algorithms does your app implement?

**Answer:** Select **"None of the algorithms mentioned above"**

**Explanation:**
- App only uses standard HTTPS (TLS/SSL)
- Uses iOS Keychain (Expo SecureStore)
- No custom or proprietary encryption
- This is exempt and requires no export documentation

---

## Next Steps: After Build Completes

### Step 6: Submit to TestFlight

Once the build completes successfully:

```bash
npx eas-cli submit --profile release --platform ios
```

This will:
1. Upload your .ipa file to App Store Connect
2. Make it available in the TestFlight section
3. Start processing (5-30 minutes)

### Step 7: Configure TestFlight

After submission appears in App Store Connect:

1. Go to https://appstoreconnect.apple.com
2. Select **Pocket Walks** → **TestFlight** tab
3. Wait for "Processing" to complete (~5-30 minutes)
4. Answer export compliance questions (see encryption settings above)
5. Add **Test Information** (what to test, login credentials, etc.)
6. Add your email as an **Internal Tester**
7. Accept the invitation email from Apple
8. Install TestFlight app on iPhone
9. Download and test the app!

**First Build Timeline:**
- EAS Build: 10-20 minutes ✅
- App Store Connect Processing: 5-30 minutes
- Apple First-Time Review: 1-2 days (required for first build only)
- Subsequent Builds: Available immediately in TestFlight (no review)

---

## Production Build Commands (For Future Updates)

### Build
```bash
npx eas-cli build --profile release --platform ios
```

### Submit
```bash
npx eas-cli submit --profile release --platform ios
```

### Clear Cache (if issues occur)
```bash
npx eas-cli build --profile release --platform ios --clear-cache
```

---

## Quick Reference Commands

```bash
# Check EAS login status
npx eas-cli whoami

# View project info
npx eas-cli project:info

# View build history
npx eas-cli build:list

# View specific build details
npx eas-cli build:view [BUILD_ID]

# Check credentials
npx eas-cli credentials

# Cancel a build
npx eas-cli build:cancel [BUILD_ID]
```

---

## Current App Configuration

**App Name (code):** walkpocket
**App Name (App Store):** Pocket Walks
**Bundle ID:** `com.beaulazear.walkpocket`
**Version:** 1.0.0
**Build Number:** 1
**EAS Project:** @beaulazear/walkpocket
**Team:** Voxxy AI, Inc. (FX99WPY6FG)

**Features Requiring Permissions:**
- Camera (profile photos)
- Photo Library (profile photos)
- Location Services (walk tracking)
- Push Notifications (walk reminders)

---

## Key Takeaways for Future Builds

1. **Keep names simple and static** - No spaces, no conditionals
2. **Hardcode bundle identifiers** - Don't use environment-based conditionals
3. **Slug must match EAS project** - Set during initialization, can't change easily
4. **Clear cache when configuration changes** - Use `--clear-cache` flag
5. **Delete old credentials when changing bundle IDs** - Generate fresh ones
6. **Use "release" profile** - Not "production" (matches Voxxy pattern)
7. **Monitor builds at expo.dev** - Don't rely only on terminal output

---

## Support Resources

- **EAS Build Docs:** https://docs.expo.dev/build/introduction/
- **TestFlight Docs:** https://developer.apple.com/testflight/
- **App Store Connect:** https://appstoreconnect.apple.com
- **EAS Dashboard:** https://expo.dev/accounts/beaulazear/projects/walkpocket
- **Apple Developer Portal:** https://developer.apple.com/account

---

**Last Updated:** January 18, 2026
**Status:** First build in progress 🔄
**Next Step:** Wait for build completion, then submit to TestFlight

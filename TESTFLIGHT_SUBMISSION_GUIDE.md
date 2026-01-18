# WalkPocket TestFlight Submission Guide

## Prerequisites Checklist

- [ ] Apple Developer Account ($99/year)
- [ ] Enrolled in Apple Developer Program
- [ ] Have your Apple ID and password ready
- [ ] Know your Apple Team ID (found at https://developer.apple.com/account)

## Step 1: Initialize EAS Project

```bash
cd /Users/beaulazear/Desktop/walkpocket-mobile
npx eas-cli init
```

**What happens:**
- You'll be prompted to create a project for @beaulazear/walkpocket
- Answer **Yes**
- EAS will create a project and give you a **Project ID** (looks like: `abc123de-4567-89fg-hijk-123456789012`)
- Save this Project ID - you'll need it for the next step

## Step 2: Add EAS Project ID to app.config.js

After getting your Project ID from step 1, add it to `app.config.js`:

```javascript
// In app.config.js, uncomment and update the extra section:
extra: {
  eas: {
    projectId: 'YOUR_PROJECT_ID_HERE'  // Replace with actual ID from step 1
  }
}
```

## Step 3: Create App in App Store Connect

1. Go to https://appstoreconnect.apple.com
2. Click "My Apps"
3. Click the "+" button → "New App"
4. Fill in:
   - **Platform:** iOS
   - **Name:** WalkPocket
   - **Primary Language:** English (US)
   - **Bundle ID:** Select `com.beaulazear.walkpocket` (must match app.config.js)
   - **SKU:** Can be anything unique, suggest: `walkpocket-2025`
   - **User Access:** Full Access

5. After creating, note the **App ID** (numeric, like 1234567890)

## Step 4: Configure Apple Credentials in EAS

Run this command to configure your Apple credentials:

```bash
npx eas-cli credentials
```

**Select:**
- Platform: **iOS**
- Build profile: **production**

**What you'll need:**
- Your **Apple ID** email
- Your **Apple password** (or app-specific password if using 2FA)
- Your **Apple Team ID** from developer.apple.com

EAS will:
- Connect to your Apple Developer account
- Create/manage certificates and provisioning profiles automatically
- Store credentials securely in EAS

## Step 5: Build for TestFlight

Now you're ready to build! Run:

```bash
npx eas-cli build --platform ios --profile production
```

**What happens:**
- EAS uploads your code to their build servers
- They compile your app with proper certificates
- Build takes ~10-20 minutes
- You'll get a download link when done

**Monitor the build:**
- You can watch progress at: https://expo.dev/accounts/beaulazear/projects/walkpocket/builds
- You'll get notifications when build completes

## Step 6: Submit to TestFlight

Once the build succeeds, submit it:

```bash
npx eas-cli submit --platform ios --profile production
```

**OR** use the web interface:
1. Go to https://expo.dev/accounts/beaulazear/projects/walkpocket/builds
2. Find your completed build
3. Click "Submit to App Store Connect"
4. EAS will automatically upload to TestFlight

**Important:** First submission requires manual review by Apple (1-2 days)

## Step 7: Configure TestFlight

After submission appears in App Store Connect:

1. Go to https://appstoreconnect.apple.com
2. Select your app → TestFlight tab
3. Wait for "Processing" to complete (~5-30 minutes)
4. Once "Ready to Test":
   - Add **Test Information** (required)
   - Add your email as an **Internal Tester**
   - Accept the invite email from Apple

## Troubleshooting Common Issues

### Issue: "Missing compliance"
**Solution:** In App Store Connect → TestFlight → Compliance → Answer the export compliance questions
- Does your app use encryption? → **Yes** (for HTTPS)
- Is it exempt? → **Yes** (standard HTTPS is exempt)

### Issue: "Invalid Bundle Identifier"
**Solution:** Make sure `com.beaulazear.walkpocket` is registered in:
- Apple Developer Portal → Identifiers
- App Store Connect app settings
- app.config.js ios.bundleIdentifier

### Issue: "Build failed - missing certificates"
**Solution:** Run `npx eas-cli credentials` again and regenerate certificates

### Issue: "Expo SDK version mismatch"
**Solution:** Your app uses Expo SDK 54 - make sure it's compatible with latest EAS Build

## Quick Reference Commands

```bash
# Check EAS login status
npx eas-cli whoami

# View project info
npx eas-cli project:info

# View build history
npx eas-cli build:list

# Check credentials
npx eas-cli credentials

# View detailed build logs
npx eas-cli build:view [BUILD_ID]

# Cancel a build
npx eas-cli build:cancel [BUILD_ID]
```

## Expected Timeline

- **EAS Build:** 10-20 minutes
- **App Store Connect Processing:** 5-30 minutes
- **First TestFlight Review:** 1-2 days (Apple reviews first build)
- **Subsequent Builds:** Available in TestFlight immediately (no review)

## Current App Configuration

**Bundle ID:** `com.beaulazear.walkpocket`
**Version:** 1.0.0
**Build Number:** 1

**Features Requiring Permissions:**
- Camera (profile photos)
- Photo Library (profile photos)
- Location Services (location features)
- Push Notifications (walk updates)

## Next Steps After TestFlight Approval

1. Install TestFlight app on your iPhone
2. Accept the invitation email
3. Download and test WalkPocket
4. Send TestFlight invites to other testers (up to 10,000 external testers)
5. Gather feedback and iterate

## Support Resources

- **EAS Build Docs:** https://docs.expo.dev/build/introduction/
- **TestFlight Docs:** https://developer.apple.com/testflight/
- **App Store Connect:** https://appstoreconnect.apple.com
- **EAS Dashboard:** https://expo.dev/accounts/beaulazear/projects/walkpocket

---

**Ready to begin?** Start with Step 1 and work through sequentially. Each step builds on the previous one.

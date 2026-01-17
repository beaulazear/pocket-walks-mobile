# Quick Start Guide

Get your app running in 5 minutes!

## Prerequisites Check

```bash
node --version   # Should be 18+
npm --version    # Should be 9+
expo --version   # Should be latest (or install: npm install -g expo-cli)
```

## Installation Steps

### 1. Copy Template to New Project

```bash
cp -r ~/Desktop/react-native-starter ~/Desktop/my-new-app
cd ~/Desktop/my-new-app
```

### 2. Install Dependencies

```bash
npm install
```

This will take 2-3 minutes.

### 3. Configure Environment

The template is pre-configured with a default `.env` file. For a quick test, you can use a mock API or update `.env` with your backend URL:

```bash
# Edit .env file
API_URL=http://localhost:3000  # or your API URL
```

### 4. Start Development Server

```bash
npm start
```

This will:
- Start Metro bundler
- Show QR code
- Open Expo DevTools in browser

### 5. Run on Device/Simulator

**Option A: iOS Simulator (requires Xcode)**
```bash
# Press 'i' in terminal
# Or run:
npm run ios
```

**Option B: Expo Go on iPhone**
1. Install Expo Go from App Store
2. Scan QR code from terminal
3. App will load on your phone

## Testing the Template

The template includes mock screens you can test immediately:

### Test Authentication Flow
1. App opens to Login screen
2. Enter any email/password
3. Press "Sign In"
4. Will show error (no backend connected yet)

### Test Navigation
Once logged in (after connecting backend):
1. Home tab shows welcome screen
2. Profile tab shows user info
3. Settings tab has logout option
4. Tap tab bar to navigate

## Connecting Your Backend

### Required Endpoints

Your backend needs these endpoints:

```
POST /login
Body: { email: string, password: string }
Response: { token: string, user: { id, name, email, ... } }

POST /signup
Body: { email: string, password: string, name: string }
Response: { token: string, user: { id, name, email, ... } }

GET /me
Headers: { Authorization: "Bearer <token>" }
Response: { id, name, email, ... }
```

### Update UserContext

If your API response format is different, update `context/UserContext.js`:

```javascript
// Example: If your API returns access_token instead of token
const login = async (email, password) => {
  const data = await safeApiCall(`${API_URL}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  // Change this line:
  const token = data.access_token; // instead of data.token

  await AsyncStorage.setItem('jwt', token);
  setUser({ ...data.user, token });
  return { success: true };
};
```

## Common Issues

### "Network request failed"
- Your backend isn't running
- Wrong API_URL in `.env`
- For localhost on device, use computer's IP: `http://192.168.1.x:3000`

### Fonts not loading
```bash
npm start -- --clear
```

### TypeScript errors (if you see them)
This template uses JavaScript. TypeScript definitions from expo packages are optional.

## Next Steps

1. **Customize Branding**
   - Update colors in `styles/theme.js`
   - Replace app name in `app.config.js`

2. **Add Your Screens**
   - Create new screen in `screens/`
   - Add to `App.js` navigator
   - Start building features

3. **Connect Backend**
   - Update API endpoints in `UserContext.js`
   - Test login/signup flow
   - Add more API calls as needed

4. **Read Full Docs**
   - `README.md` - Complete documentation
   - `SETUP_CHECKLIST.md` - New project setup
   - `ARCHITECTURE.md` - Architecture patterns

## Development Workflow

```bash
# Start development
npm start

# Switch to development environment
npm run set-env:dev

# Switch to production environment
npm run set-env:prod

# Clear cache and restart
npm start -- --clear
```

## Building for Device

### Development Build (for testing)
```bash
eas build --profile development --platform ios
```

### Production Build (for App Store)
```bash
eas build --platform ios
```

## Help

- Expo Docs: https://docs.expo.dev
- React Navigation: https://reactnavigation.org
- This template's README.md for detailed info

---

**You're ready to build!** 🚀

Start customizing screens, connect your backend, and build your iOS app.

# StarterApp - React Native iOS Starter Template

A production-ready React Native starter template with authentication, navigation, and essential utilities built-in. Perfect for quickly bootstrapping new iOS applications with Expo.

## Features

- **Authentication System**: JWT-based auth with login/signup screens and persistent sessions
- **Navigation**: React Navigation with stack navigator and tab bar
- **State Management**: Context API with AsyncStorage for persistence
- **API Layer**: Robust API utilities with timeout, retry, and error handling
- **Push Notifications**: Expo notifications with permission handling
- **Error Handling**: Global error boundary and user-friendly error messages
- **Theming**: Consistent design system with colors, typography, and spacing
- **Environment Configuration**: Easy switching between dev/production environments
- **Production Ready**: Logging, security, and best practices built-in

## Prerequisites

- Node.js 18+ and npm/yarn
- Expo CLI: `npm install -g expo-cli`
- iOS Simulator (Xcode) or Expo Go app on your iPhone
- A backend API with authentication endpoints (or use mock data)

## Quick Start

### 1. Install Dependencies

```bash
cd react-native-starter
npm install
```

### 2. Configure Environment

Edit `.env` file with your API URL:

```
APP_ENV=development
API_URL=http://localhost:3000
APP_NAME=StarterApp Dev
```

For production:
```bash
npm run set-env:prod
```

For development:
```bash
npm run set-env:dev
```

### 3. Update Configuration

#### Update Expo Project ID

Edit `app.config.js` and replace:
- `com.yourcompany.starterapp` with your bundle identifier
- `your-project-id` with your Expo project ID

Edit `services/PushNotificationService.js` and replace:
- `your-project-id` with your Expo project ID

#### Update API Endpoints

The template expects these backend endpoints:
- `POST /login` - Login with email/password, returns `{ token, user }`
- `POST /signup` - Signup with name/email/password, returns `{ token, user }`
- `GET /me` - Get current user data (requires auth token)
- `PATCH /users/:id` - Update user data (requires auth token)
- `POST /logout` - Optional logout endpoint (requires auth token)

### 4. Run the App

```bash
npm start
```

Then:
- Press `i` for iOS Simulator
- Scan QR code with Expo Go app on your iPhone

## Project Structure

```
starterapp/
├── screens/              # Screen components
│   ├── LoginScreen.js
│   ├── SignupScreen.js
│   ├── HomeScreen.js
│   ├── ProfileScreen.js
│   └── SettingsScreen.js
│
├── components/           # Reusable components
│   ├── ErrorBoundary.js
│   ├── LoadingIndicator.js
│   └── TabBar.js
│
├── context/             # React Context providers
│   └── UserContext.js   # Auth & user state
│
├── services/            # External services
│   └── PushNotificationService.js
│
├── utils/               # Utility functions
│   ├── safeApiCall.js   # API wrapper
│   ├── handleApiError.js # Error handling
│   └── logger.js        # Logging utility
│
├── hooks/               # Custom React hooks
│   └── useLoadingState.js
│
├── styles/              # Styling
│   ├── theme.js         # Design tokens
│   └── commonStyles.js  # Shared styles
│
├── scripts/             # Build scripts
│   └── set-env.js       # Environment switcher
│
├── App.js               # Root component & navigation
├── app.config.js        # Expo configuration
├── config.js            # App configuration
└── .env                 # Environment variables
```

## Core Concepts

### Authentication Flow

1. User enters credentials on LoginScreen/SignupScreen
2. API call returns JWT token
3. Token stored in AsyncStorage
4. UserContext provides user data to entire app
5. On app restart, token auto-loaded and validated

```javascript
import { useContext } from 'react';
import { UserContext } from './context/UserContext';

function MyComponent() {
  const { user, login, logout } = useContext(UserContext);

  // user.id, user.email, user.name, etc.
}
```

### API Calls

Use the safe API wrapper for all network requests:

```javascript
import { safeApiCall, safeAuthApiCall } from './utils/safeApiCall';
import { API_URL } from './config';

// Unauthenticated request
const data = await safeApiCall(`${API_URL}/public`, {
  method: 'GET'
});

// Authenticated request
const userData = await safeAuthApiCall(
  `${API_URL}/users/${userId}`,
  userToken,
  { method: 'GET' }
);
```

Features:
- 10-second timeout
- Automatic retry with exponential backoff
- Request ID tracking
- User-friendly error messages

### Navigation

Navigate from anywhere using global ref:

```javascript
import { navigate } from './App';

// Navigate to screen
navigate('Profile', { userId: 123 });

// Go back
import { goBack } from './App';
goBack();
```

### Environment Management

Switch environments easily:

```bash
# Development (localhost API)
npm run set-env:dev

# Production (live API)
npm run set-env:prod
```

Then restart Expo:
```bash
npm start -- --clear
```

### Theming

Consistent design tokens in `styles/theme.js`:

```javascript
import { colors, spacing, typography } from './styles/theme';

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    fontSize: typography.sizes.md,
  },
});
```

### Push Notifications

Already set up! Just update the project ID:

1. Edit `services/PushNotificationService.js`
2. Replace `your-project-id` with your Expo project ID
3. Notifications will register automatically for logged-in users

Handle notification taps in `App.js`:

```javascript
PushNotificationService.setupNotificationListeners(
  (notification) => {
    // Foreground notification
  },
  (response) => {
    // User tapped notification
    const { screen, params } = response.notification.request.content.data;
    navigate(screen, params);
  }
);
```

## Customization Guide

### 1. Change App Name & Branding

- **App Name**: Update in `app.config.js` and `.env` files
- **Bundle ID**: Update `bundleIdentifier` in `app.config.js`
- **Colors**: Update `colors` in `styles/theme.js`
- **Fonts**: Add fonts to `App.js` useFonts hook

### 2. Add New Screens

1. Create screen file in `screens/`:

```javascript
// screens/NewScreen.js
export const NewScreen = ({ navigation }) => {
  return (
    <SafeAreaView>
      <Text>New Screen</Text>
    </SafeAreaView>
  );
};
```

2. Add to navigator in `App.js`:

```javascript
import { NewScreen } from './screens/NewScreen';

// Inside AppNavigator Stack.Navigator:
<Stack.Screen name="New" component={NewScreen} />
```

3. Navigate to it:

```javascript
navigation.navigate('New');
```

### 3. Add Backend Integration

Update `UserContext.js` with your API structure:

```javascript
const login = async (email, password) => {
  const data = await safeApiCall(`${API_URL}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  // Adapt to your API response structure
  const token = data.access_token; // or data.token
  const user = data.user;

  await AsyncStorage.setItem('jwt', token);
  setUser({ ...user, token });
};
```

### 4. Add Deep Linking

Uncomment in `app.config.js`:

```javascript
associatedDomains: [
  'applinks:yourdomain.com',
  'webcredentials:yourdomain.com'
]
```

Then handle in `App.js` with `expo-linking`.

## Building for Production

### 1. iOS App Store Build

```bash
# Install EAS CLI
npm install -g eas-cli

# Configure EAS
eas build:configure

# Build for iOS
eas build --platform ios
```

### 2. Environment Setup

Make sure `.env.production` has your production API URL:

```bash
npm run set-env:prod
```

### 3. Update Version

Update in `app.config.js`:
- `version`: "1.0.0" → "1.0.1"
- `buildNumber`: "1" → "2"

## Testing

### Run on Expo Go (Development)

```bash
npm start
```
Scan QR code with Expo Go app.

### Run on iOS Simulator

```bash
npm run ios
```

### Run on Physical Device (Development Build)

```bash
eas build --profile development --platform ios
```

Then install the .ipa on your device.

## Troubleshooting

### "Network request failed"
- Check API_URL in `.env`
- Make sure backend is running
- For localhost on device, use your computer's IP address

### Fonts not loading
- Clear cache: `npm start -- --clear`
- Check font names match in `App.js`

### Push notifications not working
- Only work on physical devices
- Update project ID in `PushNotificationService.js`
- Check permissions in iOS Settings

### Environment not switching
- Run `npm run set-env:dev` or `set-env:prod`
- Restart Expo with `--clear` flag
- Check `.env` file was updated

## Next Steps

1. **Replace placeholder assets**: Add your app icon, splash screen in `assets/`
2. **Implement your features**: Add screens and components for your app
3. **Connect your backend**: Update API endpoints in UserContext
4. **Customize design**: Update colors and fonts in `styles/theme.js`
5. **Add analytics**: Integrate analytics service in `utils/analytics.js`
6. **Set up CI/CD**: Configure EAS Build and Submit

## Architecture Decisions

### Why Context API instead of Redux?
For most mobile apps, Context API provides sufficient state management with less boilerplate. If your app grows complex, Redux can be added later.

### Why Expo instead of bare React Native?
Expo provides:
- Faster development with Expo Go
- Easy OTA updates
- Simplified native module integration
- Great for 90% of apps

If you need custom native code, you can eject with `expo prebuild`.

### Why JWT tokens?
JWT tokens are:
- Stateless (no server-side sessions)
- Self-contained (include user data)
- Industry standard for mobile apps

Store in AsyncStorage for persistence across app restarts.

## Resources

- [Expo Documentation](https://docs.expo.dev/)
- [React Navigation](https://reactnavigation.org/)
- [React Native Documentation](https://reactnative.dev/)

## License

MIT License - Feel free to use this template for personal or commercial projects.

## Support

For issues or questions about this template:
1. Check the Troubleshooting section
2. Review Expo docs
3. Search Stack Overflow
4. Open an issue on your project repo

---

Built with ❤️ using React Native and Expo

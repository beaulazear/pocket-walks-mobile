const IS_DEV = process.env.APP_ENV === 'development';

module.exports = {
  expo: {
    name: 'walkpocket',
    slug: 'walkpocket',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    scheme: 'walkpocket',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff'
    },
    assetBundlePatterns: [
      '**/*'
    ],
    ios: {
      supportsTablet: false,
      bundleIdentifier: 'com.beaulazear.walkpocket',
      buildNumber: '3',
      displayName: 'Pocket Walks',  // Public-facing app name
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,  // Required for App Store Connect
        NSCameraUsageDescription: 'This app uses the camera to take profile photos.',
        NSPhotoLibraryUsageDescription: 'This app accesses your photo library to select profile photos.',
        NSLocationWhenInUseUsageDescription: 'This app uses your location to provide relevant content.',
        UIBackgroundModes: ['remote-notification'],
      },
      // Uncomment and configure for deep linking / universal links
      // associatedDomains: [
      //   'applinks:yourdomain.com',
      //   'webcredentials:yourdomain.com'
      // ]
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff'
      },
      package: 'com.beaulazear.walkpocket',
      versionCode: 3,
      permissions: [
        'CAMERA',
        'READ_EXTERNAL_STORAGE',
        'WRITE_EXTERNAL_STORAGE',
        'ACCESS_FINE_LOCATION',
        'ACCESS_COARSE_LOCATION',
      ],
      // Uncomment for deep linking
      // intentFilters: [
      //   {
      //     action: 'VIEW',
      //     autoVerify: true,
      //     data: [
      //       {
      //         scheme: 'https',
      //         host: 'yourdomain.com',
      //       },
      //       {
      //         scheme: 'starterapp',
      //       },
      //     ],
      //     category: ['BROWSABLE', 'DEFAULT'],
      //   },
      // ],
    },
    web: {
      favicon: './assets/favicon.png'
    },
    plugins: [
      'expo-font',
      'expo-secure-store',
      'expo-notifications',
      'expo-dev-client',
    ],
    extra: {
      eas: {
        projectId: 'daff5413-9f60-4f60-9f2d-ae21b407af11'
      }
    }
  }
};

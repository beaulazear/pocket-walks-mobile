const IS_DEV = process.env.APP_ENV === 'development';

module.exports = {
  expo: {
    name: IS_DEV ? 'WalkPocket Dev' : 'WalkPocket',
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
      bundleIdentifier: IS_DEV ? 'com.beaulazear.walkpocket.dev' : 'com.beaulazear.walkpocket',
      buildNumber: '1',
      infoPlist: {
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
      package: IS_DEV ? 'com.beaulazear.walkpocket.dev' : 'com.beaulazear.walkpocket',
      versionCode: 1,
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
    ]
    // Uncomment and add your EAS project ID when ready to use push notifications
    // extra: {
    //   eas: {
    //     projectId: 'your-eas-project-id-here'
    //   }
    // }
  }
};

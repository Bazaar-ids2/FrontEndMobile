import { ConfigContext, ExpoConfig } from 'expo/config';

const APP_IDS = {
  development: {
    name: 'Bazaar Dev',
    packageName: 'com.bazaar.mobile.dev',
    scheme: 'bazaar-dev',
    googleServicesFile: './google-services-dev.json',
  },
  preview: {
    name: 'Bazaar Preview',
    packageName: 'com.bazaar.mobile.preview',
    scheme: 'bazaar-preview',
    googleServicesFile: './google-services-preview.json',
  },
  production: {
    name: 'Bazaar',
    packageName: 'com.bazaar.mobile',
    scheme: 'bazaar',
    googleServicesFile: './google-services.json',
  },
} as const;

type AppVariant = keyof typeof APP_IDS;

function resolveVariant(): AppVariant {
  const value = process.env.APP_VARIANT;
  if (value === 'development' || value === 'preview' || value === 'production') {
    return value;
  }
  return 'production';
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = resolveVariant();
  const variantConfig = APP_IDS[variant];
  const slug = config.slug ?? 'bazaar-mobile';

  return {
    ...config,
    slug,
    name: variantConfig.name,
    scheme: variantConfig.scheme,
    android: {
      ...config.android,
      package: variantConfig.packageName,
      googleServicesFile: variantConfig.googleServicesFile,
    },
    ios: {
      ...config.ios,
      bundleIdentifier: variantConfig.packageName,
    },
  };
};

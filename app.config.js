// Sabit ayarlar app.json'da; burada yalnizca .env'e bagli olanlar eklenir.
module.exports = ({ config }) => {
  const androidGoogleMapsApiKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  return {
    ...config,
    plugins: [
      ...config.plugins,
      ...(androidGoogleMapsApiKey ? [['react-native-maps', { androidGoogleMapsApiKey }]] : []),
    ],
    extra: { ...config.extra, hasAndroidMapsKey: Boolean(androidGoogleMapsApiKey) },
  };
};

const { AndroidConfig, withAndroidManifest, withXcodeProject } = require('expo/config-plugins');

/**
 * `ios.appleTeamId` paylasim eklentisine uygulanmiyor; takim tum hedeflere burada yazilir.
 * Eklenti listesinde ilk sirada olmali: Expo degisiklikleri sondan basa uygular, boylece
 * diger eklentilerin olusturdugu hedefler de kapsanir.
 */
const withTeamOnAllTargets = (config, teamId) =>
  withXcodeProject(config, (mod) => {
    for (const entry of Object.values(mod.modResults.pbxXCBuildConfigurationSection())) {
      if (entry.buildSettings?.PRODUCT_BUNDLE_IDENTIFIER) {
        entry.buildSettings.DEVELOPMENT_TEAM = teamId;
      }
    }
    return mod;
  });

/**
 * Widget ve paylasim eklentilerinin Info.plist dosyalari projeye ayni referansla ekleniyor;
 * Xcode bir referansin iki grupta olmasini kabul etmeyip projeyi acmiyor. Tekrar edene kendi
 * referansi verilir. Yukaridaki nedenle bu da diger eklentilerden once listelenmeli.
 */
const withUniqueGroupFiles = (config) =>
  withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    const files = project.pbxFileReferenceSection();
    const seen = new Set();
    for (const group of Object.values(project.hash.project.objects.PBXGroup)) {
      for (const child of group.children ?? []) {
        if (seen.has(child.value) && files[child.value]) {
          const id = project.generateUuid();
          files[id] = { ...files[child.value] };
          files[`${id}_comment`] = files[`${child.value}_comment`];
          child.value = id;
        }
        seen.add(child.value);
      }
    }
    return mod;
  });

/**
 * Yazi ya da ekran boyutu ayari degisince Android etkinligi yeniden baslatip formu siliyordu;
 * bu iki degisikligi artik React Native kendisi uygular.
 */
const withSizeChanges = (config) =>
  withAndroidManifest(config, (mod) => {
    const { $: attributes } = AndroidConfig.Manifest.getMainActivityOrThrow(mod.modResults);
    const current = (attributes['android:configChanges'] ?? '').split('|').filter(Boolean);
    attributes['android:configChanges'] = [...new Set([...current, 'fontScale', 'density'])].join('|');
    return mod;
  });

// Sabit ayarlar app.json'da; burada .env'e bagli olanlar ve hazir eklentisi olmayan yerel ayarlar eklenir.
module.exports = ({ config }) => {
  const androidGoogleMapsApiKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  const appleTeamId = process.env.APPLE_TEAM_ID;
  return {
    ...config,
    plugins: [
      withUniqueGroupFiles,
      ...(appleTeamId ? [[withTeamOnAllTargets, appleTeamId]] : []),
      ...config.plugins,
      withSizeChanges,
      ...(androidGoogleMapsApiKey ? [['react-native-maps', { androidGoogleMapsApiKey }]] : []),
    ],
    extra: { ...config.extra, hasAndroidMapsKey: Boolean(androidGoogleMapsApiKey) },
  };
};

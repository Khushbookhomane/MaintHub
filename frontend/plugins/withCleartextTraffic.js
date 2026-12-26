const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Ensures android:usesCleartextTraffic="true" is preserved across `expo prebuild --clean`
 * so the Android app can reach a local HTTP backend server over LAN/USB.
 */
module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app && app.$) {
      app.$['android:usesCleartextTraffic'] = 'true';
    }
    return cfg;
  });
};

const { withAndroidManifest, withDangerousMod, withAppBuildGradle } = require('@expo/config-plugins');
const path = require('path');
const fs = require('fs');

const ICON_NAMES = [
  'Neon', 'Circuit', 'Aurora', 'Ember', 'Cosmos',
  'Storm', 'Vaporwave', 'Midnight', 'Glitch', 'Sakura',
  'Snow', 'Sky', 'Marble', 'Void', 'BloodMoon',
  'DeepSea', 'Jungle', 'Gold', 'Sunset', 'Matrix',
];

const DENSITIES = [
  { folder: 'mipmap-mdpi',    size: 48 },
  { folder: 'mipmap-hdpi',    size: 72 },
  { folder: 'mipmap-xhdpi',   size: 96 },
  { folder: 'mipmap-xxhdpi',  size: 144 },
  { folder: 'mipmap-xxxhdpi', size: 192 },
];

function withActivityAliases(config) {
  return withAndroidManifest(config, (config) => {
    const app = config.modResults.manifest.application[0];

    // Remove launcher intent-filter from MainActivity — aliases handle it
    const mainActivity = app.activity?.find(
      (a) => a.$?.['android:name'] === '.MainActivity'
    );
    if (mainActivity?.['intent-filter']) {
      mainActivity['intent-filter'] = mainActivity['intent-filter'].filter(
        (f) => !f.action?.some((a) => a.$?.['android:name'] === 'android.intent.action.MAIN')
      );
    }

    if (!app['activity-alias']) app['activity-alias'] = [];

    // Remove stale aliases from previous runs
    app['activity-alias'] = app['activity-alias'].filter(
      (a) => !ICON_NAMES.some((n) => a.$?.['android:name'] === `.MainActivity${n}`)
        && a.$?.['android:name'] !== '.MainActivityDefault'
    );

    // Default alias required by react-native-change-icon for reset
    app['activity-alias'].push({
      $: {
        'android:name': '.MainActivityDefault',
        'android:enabled': 'true',
        'android:exported': 'true',
        'android:icon': '@mipmap/ic_launcher',
        'android:roundIcon': '@mipmap/ic_launcher_round',
        'android:targetActivity': '.MainActivity',
      },
      'intent-filter': [{
        action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
        category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
      }],
    });

    for (const name of ICON_NAMES) {
      const lower = name.toLowerCase();
      app['activity-alias'].push({
        $: {
          'android:name': `.MainActivity${name}`,
          'android:enabled': 'false',
          'android:exported': 'true',
          'android:icon': `@mipmap/ic_launcher_${lower}`,
          'android:roundIcon': `@mipmap/ic_launcher_${lower}_round`,
          'android:targetActivity': '.MainActivity',
        },
        'intent-filter': [{
          action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
          category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
        }],
      });
    }

    return config;
  });
}

function withIconAssets(config) {
  return withDangerousMod(config, ['android', (config) => {
    const projectRoot = config.modRequest.projectRoot;
    const srcDir = path.join(projectRoot, 'assets', 'icons');
    const resDir = path.join(projectRoot, 'android', 'app', 'src', 'main', 'res');

    if (!fs.existsSync(srcDir)) return config;

    for (const name of ICON_NAMES) {
      const lower = name.toLowerCase();
      for (const d of DENSITIES) {
        const destDir = path.join(resDir, d.folder);
        if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

        const src = path.join(srcDir, `ic_launcher_${lower}_${d.size}.png`);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(destDir, `ic_launcher_${lower}.png`));
          fs.copyFileSync(src, path.join(destDir, `ic_launcher_${lower}_round.png`));
        }
      }
    }

    return config;
  }]);
}

function withStandaloneDebugBuild(config) {
  return withAppBuildGradle(config, (config) => {
    const src = config.modResults.contents;
    const marker = '// debuggableVariants = ["liteDebug", "prodDebug"]';
    const injection = `${marker}\n    debuggableVariants = []`;
    if (!src.includes('debuggableVariants = []')) {
      config.modResults.contents = src.replace(marker, injection);
    }
    return config;
  });
}

module.exports = function withAppIcons(config) {
  config = withActivityAliases(config);
  config = withIconAssets(config);
  config = withStandaloneDebugBuild(config);
  return config;
};

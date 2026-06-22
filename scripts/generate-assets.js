const { Jimp } = require('jimp');
const path = require('path');

const ASSETS_DIR = path.join(__dirname, '..', 'assets');
const ICON_PATH = path.join(ASSETS_DIR, 'icon.png');
const ADAPTIVE_PATH = path.join(ASSETS_DIR, 'adaptive-icon.png');
const SPLASH_PATH = path.join(ASSETS_DIR, 'splash.png');

const SPLASH_WIDTH = 1284;
const SPLASH_HEIGHT = 2778;
const ICON_SIZE_ON_SPLASH = 512;

async function generate() {
  console.log('Reading icon.png...');
  const icon = await Jimp.read(ICON_PATH);

  // adaptive-icon.png — 512×512
  console.log('Generating adaptive-icon.png...');
  const adaptive = icon.clone().resize({ w: 512, h: 512 });
  await adaptive.write(ADAPTIVE_PATH);
  console.log('  ✓ adaptive-icon.png (512×512)');

  // splash.png — black canvas with icon centered
  console.log('Generating splash.png...');
  const splash = new Jimp({ width: SPLASH_WIDTH, height: SPLASH_HEIGHT, color: 0x000000ff });
  const iconForSplash = icon.clone().resize({ w: ICON_SIZE_ON_SPLASH, h: ICON_SIZE_ON_SPLASH });

  const x = Math.floor((SPLASH_WIDTH - ICON_SIZE_ON_SPLASH) / 2);
  const y = Math.floor((SPLASH_HEIGHT - ICON_SIZE_ON_SPLASH) / 2);

  splash.composite(iconForSplash, x, y);
  await splash.write(SPLASH_PATH);
  console.log(`  ✓ splash.png (${SPLASH_WIDTH}×${SPLASH_HEIGHT}, icon centered)`);

  console.log('\nAll assets generated successfully!');
}

generate().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});

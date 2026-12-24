/**
 * Pure Node.js Android branding & safe-area script for 《好孕护航》.
 * Apple iOS-inspired warm porcelain (#F6F4F0) & dusty rose gold (#C47B6E) system.
 * Generates genuine PNG launcher icons, adaptive icons, warm splash screens,
 * light status/navigation bar themes, and tel: dialer manifest queries with zero external deps.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const ANDROID_RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const ANDROID_MANIFEST = path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

if (!fs.existsSync(ANDROID_RES)) {
  console.log('[branding] android/ directory not found yet, skipping.');
  process.exit(0);
}

/* -------------------- Minimal CRC32 + PNG Encoder -------------------- */
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

/* -------------------- Dusty Rose Gold Heart & Sprout Rasterizer -------------------- */
function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function isInsideHeart(nx, ny) {
  const x = nx * 1.18;
  const y = -ny * 1.18 + 0.12;
  const a = x * x + y * y - 1;
  return (a * a * a - x * x * y * y * y) <= 0;
}

function isInsideSprout(nx, ny) {
  const sx = (ny - 0.15) * -0.17;
  const stem = ny > -0.11 && ny < 0.33 && Math.abs(nx - sx) < 0.038;
  const lx = (nx + 0.135) * 0.8 + (ny - 0.0) * 0.6;
  const ly = -(nx + 0.135) * 0.6 + (ny - 0.0) * 0.8;
  const leftLeaf = (lx * lx) / (0.16 * 0.16) + (ly * ly) / (0.08 * 0.08) <= 1;
  const rx = (nx - 0.145) * 0.78 - (ny + 0.08) * 0.62;
  const ry = (nx - 0.145) * 0.62 + (ny + 0.08) * 0.78;
  const rightLeaf = (rx * rx) / (0.17 * 0.17) + (ry * ry) / (0.08 * 0.08) <= 1;
  return stem || leftLeaf || rightLeaf;
}

function renderIcon(size, mode) {
  // mode: 'square' | 'round' | 'foreground'
  const buf = Buffer.alloc(size * size * 4);
  // Generous Apple-style breathing room
  const scale = mode === 'foreground' ? 0.52 : 0.72;
  const samples = 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rAcc = 0, gAcc = 0, bAcc = 0, aAcc = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const u = ((x + (sx + 0.5) / samples) / size) * 2 - 1;
          const v = ((y + (sy + 0.5) / samples) / size) * 2 - 1;

          let pr = 0, pg = 0, pb = 0, pa = 0;

          if (mode !== 'foreground') {
            let inBg = true;
            if (mode === 'round') {
              inBg = (u * u + v * v) <= 0.96 * 0.96;
            } else {
              const rx = Math.max(0, Math.abs(u) - 0.58);
              const ry = Math.max(0, Math.abs(v) - 0.58);
              inBg = (rx * rx + ry * ry) <= 0.38 * 0.38;
            }
            if (inBg) {
              // Dusty Rose Gold gradient: #D48F82 -> #B86D60
              const grad = clamp01((u + v + 2) / 4);
              pr = 212 + (184 - 212) * grad;
              pg = 143 + (109 - 143) * grad;
              pb = 130 + (96 - 130) * grad;
              pa = 1;

              // Subtle champagne highlight at top-right
              const dOrb = Math.hypot(u - 0.52, v + 0.56);
              if (dOrb < 0.75) {
                const glow = (1 - smoothstep(0, 0.75, dOrb)) * 0.15;
                pr = pr + (250 - pr) * glow;
                pg = pg + (247 - pg) * glow;
                pb = pb + (244 - pb) * glow;
              }
            }
          }

          // Warm porcelain white heart (#FAF7F4)
          const hx = u / scale;
          const hy = (v - 0.03) / scale;
          if (isInsideHeart(hx, hy)) {
            pr = 250;
            pg = 247;
            pb = 244;
            pa = 1;

            if (isInsideSprout(hx, hy)) {
              pr = 196; // #C47B6E
              pg = 123;
              pb = 110;
            }
          }

          rAcc += pr * pa;
          gAcc += pg * pa;
          bAcc += pb * pa;
          aAcc += pa;
        }
      }

      const n = samples * samples;
      const alpha = aAcc / n;
      const idx = (y * size + x) * 4;
      if (alpha > 0.001) {
        buf[idx] = Math.round(rAcc / aAcc);
        buf[idx + 1] = Math.round(gAcc / aAcc);
        buf[idx + 2] = Math.round(bAcc / aAcc);
        buf[idx + 3] = Math.round(alpha * 255);
      } else {
        buf[idx] = 0;
        buf[idx + 1] = 0;
        buf[idx + 2] = 0;
        buf[idx + 3] = 0;
      }
    }
  }
  return encodePNG(size, size, buf);
}

function renderSplash(width, height) {
  const buf = Buffer.alloc(width * height * 4);
  const iconRadius = Math.min(width, height) * 0.16;
  const cx = width / 2;
  const cy = height / 2;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Cashmere warm porcelain background #F6F4F0
      let r = 246, g = 244, b = 240;
      const dx = (x - cx) / iconRadius;
      const dy = (y - cy) / iconRadius;
      const dist = Math.hypot(dx, dy);

      if (dist <= 1.0) {
        const grad = clamp01((dx + dy + 2) / 4);
        r = Math.round(212 + (184 - 212) * grad);
        g = Math.round(143 + (109 - 143) * grad);
        b = Math.round(130 + (96 - 130) * grad);
        const hx = dx / 0.62;
        const hy = (dy - 0.03) / 0.62;
        if (isInsideHeart(hx, hy)) {
          r = 250; g = 247; b = 244;
          if (isInsideSprout(hx, hy)) {
            r = 196; g = 123; b = 110;
          }
        }
      }

      const idx = (y * width + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
    }
  }
  return encodePNG(width, height, buf);
}

function writeFileEnsure(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

/* -------------------- 1. Generate Mipmap Icons -------------------- */
const mipmaps = [
  { dir: 'mipmap-mdpi',    icon: 48,  fg: 108 },
  { dir: 'mipmap-hdpi',    icon: 72,  fg: 162 },
  { dir: 'mipmap-xhdpi',   icon: 96,  fg: 216 },
  { dir: 'mipmap-xxhdpi',  icon: 144, fg: 324 },
  { dir: 'mipmap-xxxhdpi', icon: 192, fg: 432 }
];

for (const m of mipmaps) {
  const dirPath = path.join(ANDROID_RES, m.dir);
  writeFileEnsure(path.join(dirPath, 'ic_launcher.png'), renderIcon(m.icon, 'square'));
  writeFileEnsure(path.join(dirPath, 'ic_launcher_round.png'), renderIcon(m.icon, 'round'));
  writeFileEnsure(path.join(dirPath, 'ic_launcher_foreground.png'), renderIcon(m.fg, 'foreground'));
}

// Adaptive icon XMLs (Android 8+)
writeFileEnsure(
  path.join(ANDROID_RES, 'values', 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#C47B6E</color>\n</resources>\n`
);

const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
writeFileEnsure(path.join(ANDROID_RES, 'mipmap-anydpi-v26', 'ic_launcher.xml'), adaptiveXml);
writeFileEnsure(path.join(ANDROID_RES, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'), adaptiveXml);

/* -------------------- 2. Replace Splash Screens -------------------- */
const splashTargets = [
  ['drawable', 320, 480],
  ['drawable-port-mdpi', 320, 480],
  ['drawable-port-hdpi', 480, 800],
  ['drawable-port-xhdpi', 720, 1280],
  ['drawable-port-xxhdpi', 960, 1600],
  ['drawable-port-xxxhdpi', 1280, 1920],
  ['drawable-land-mdpi', 480, 320],
  ['drawable-land-hdpi', 800, 480],
  ['drawable-land-xhdpi', 1280, 720],
  ['drawable-land-xxhdpi', 1600, 960],
  ['drawable-land-xxxhdpi', 1920, 1280]
];

for (const [dir, w, h] of splashTargets) {
  const target = path.join(ANDROID_RES, dir, 'splash.png');
  if (fs.existsSync(path.join(ANDROID_RES, dir)) || dir === 'drawable') {
    writeFileEnsure(target, renderSplash(w, h));
  }
}

/* -------------------- 3. Porcelain Light Status & Nav Bar Theme -------------------- */
writeFileEnsure(
  path.join(ANDROID_RES, 'values', 'colors.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#F6F4F0</color>
    <color name="colorPrimaryDark">#F6F4F0</color>
    <color name="colorAccent">#C47B6E</color>
    <color name="porcelainBackground">#F6F4F0</color>
</resources>
`
);

writeFileEnsure(
  path.join(ANDROID_RES, 'values', 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/porcelainBackground</item>
        <item name="android:background">@color/porcelainBackground</item>
        <item name="android:statusBarColor">@color/porcelainBackground</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:fitsSystemWindows">true</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:windowBackground">@drawable/splash</item>
        <item name="android:background">@drawable/splash</item>
        <item name="android:statusBarColor">@color/porcelainBackground</item>
        <item name="android:navigationBarColor">@color/porcelainBackground</item>
        <item name="android:windowLightStatusBar">true</item>
    </style>
</resources>
`
);

// Enable light navigation bar icons cleanly on Android 8.1+ (API 27+)
writeFileEnsure(
  path.join(ANDROID_RES, 'values-v27', 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/porcelainBackground</item>
        <item name="android:background">@color/porcelainBackground</item>
        <item name="android:statusBarColor">@color/porcelainBackground</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:fitsSystemWindows">true</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:windowBackground">@drawable/splash</item>
        <item name="android:background">@drawable/splash</item>
        <item name="android:statusBarColor">@color/porcelainBackground</item>
        <item name="android:navigationBarColor">@color/porcelainBackground</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
    </style>
</resources>
`
);

// Opt out of Android 15 (API 35) forced edge-to-edge overlap while keeping light bars
writeFileEnsure(
  path.join(ANDROID_RES, 'values-v35', 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/porcelainBackground</item>
        <item name="android:background">@color/porcelainBackground</item>
        <item name="android:statusBarColor">@color/porcelainBackground</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:fitsSystemWindows">true</item>
        <item name="android:windowOptOutEdgeToEdgeEnforcement">true</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:windowBackground">@drawable/splash</item>
        <item name="android:background">@drawable/splash</item>
        <item name="android:statusBarColor">@color/porcelainBackground</item>
        <item name="android:navigationBarColor">@color/porcelainBackground</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
    </style>
</resources>
`
);

/* -------------------- 4. Ensure AndroidManifest has tel: query -------------------- */
if (fs.existsSync(ANDROID_MANIFEST)) {
  let manifest = fs.readFileSync(ANDROID_MANIFEST, 'utf8');
  if (!manifest.includes('android.intent.action.DIAL')) {
    const queryBlock = `    <queries>
        <intent>
            <action android:name="android.intent.action.DIAL" />
            <data android:scheme="tel" />
        </intent>
    </queries>
</manifest>`;
    manifest = manifest.replace('</manifest>', queryBlock);
    fs.writeFileSync(ANDROID_MANIFEST, manifest, 'utf8');
  }
}

console.log('[branding] Applied Apple iOS-inspired rose gold icons, porcelain splash screens, and light system bars!');

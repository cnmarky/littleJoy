#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
APP_NAME="LittleJoy"
BUILD_DIR="$ROOT/build"
APP_BUNDLE="$BUILD_DIR/$APP_NAME.app"
DMG_STAGING="$BUILD_DIR/dmg_staging"
OUT_DMG="$ROOT/$APP_NAME.dmg"

echo "==> 1. Generating pixel Clawd app icon..."
python3 "$ROOT/make_icon.py"

echo "==> 2. Preparing app bundle structure..."
rm -rf "$BUILD_DIR" "$OUT_DMG"
mkdir -p "$APP_BUNDLE/Contents/MacOS" "$APP_BUNDLE/Contents/Resources"

echo "==> 3. Compiling native Swift binary (arm64)..."
swiftc -O -target arm64-apple-macos13.0 \
  -framework Cocoa \
  -framework ServiceManagement \
  -framework WebKit \
  "$ROOT/Sources/LittleJoy.swift" \
  -o "$APP_BUNDLE/Contents/MacOS/$APP_NAME"

echo "==> 4. Copying resources & license notices..."
cp "$ROOT/Resources/"* "$APP_BUNDLE/Contents/Resources/"
cp "$ROOT/assets/AppIcon.icns" "$APP_BUNDLE/Contents/Resources/AppIcon.icns"
cp "$ROOT/LICENSE" "$APP_BUNDLE/Contents/Resources/LICENSE"
cp "$ROOT/NOTICE" "$APP_BUNDLE/Contents/Resources/NOTICE"
cp "$ROOT/THIRD_PARTY_NOTICES.md" "$APP_BUNDLE/Contents/Resources/THIRD_PARTY_NOTICES.md"

cat > "$APP_BUNDLE/Contents/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>zh_CN</string>
  <key>CFBundleDisplayName</key>
  <string>LittleJoy</string>
  <key>CFBundleExecutable</key>
  <string>LittleJoy</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleIdentifier</key>
  <string>com.littlejoy.desktoppet</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>LittleJoy</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0.0</string>
  <key>CFBundleVersion</key>
  <string>1</string>
  <key>LSMinimumSystemVersion</key>
  <string>13.0</string>
  <key>LSUIElement</key>
  <true/>
  <key>NSHighResolutionCapable</key>
  <true/>
  <key>NSAppTransportSecurity</key>
  <dict>
    <key>NSAllowsLocalNetworking</key>
    <true/>
  </dict>
</dict>
</plist>
EOF

echo "==> 5. Ad-hoc signing app bundle..."
codesign --force --deep --sign - "$APP_BUNDLE"

echo "==> 6. Packaging DMG installer..."
mkdir -p "$DMG_STAGING"
cp -R "$APP_BUNDLE" "$DMG_STAGING/"
ln -s /Applications "$DMG_STAGING/Applications"
hdiutil create -volname "$APP_NAME" \
  -srcfolder "$DMG_STAGING" \
  -ov -format UDZO \
  "$OUT_DMG"

echo "==> Done! Output:"
ls -lh "$OUT_DMG" "$APP_BUNDLE"

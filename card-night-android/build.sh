#!/usr/bin/env bash
# Builds, signs and checks the release APK, then packs the source.
# Settings (environment variables):
#   WEB_DIR       folder with the web game (index.html, *.js, fonts/);
#                 default /home/claude/appweb if it exists, else the folder above
#   OUT_DIR       where the APK and the source zip go; default ../out
#   KEY_PROPS     signing settings, kept outside the repo; default ../keys/key.properties
#   ANDROID_HOME  Android SDK; default ../sdk
#   NDK_HOME      default: NDK 27.2.12479018 inside the SDK
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
ROOT=$PWD
if [ -z "${WEB_DIR:-}" ]; then
  if [ -d /home/claude/appweb ]; then WEB_DIR=/home/claude/appweb; else WEB_DIR=$(dirname "$ROOT"); fi
fi
OUT_DIR=${OUT_DIR:-$(dirname "$ROOT")/out}
KEY_PROPS=${KEY_PROPS:-$(dirname "$ROOT")/keys/key.properties}
export ANDROID_HOME=${ANDROID_HOME:-$(dirname "$ROOT")/sdk}
export NDK_HOME=${NDK_HOME:-$ANDROID_HOME/ndk/27.2.12479018}
export CARGO_BUILD_JOBS=${CARGO_BUILD_JOBS:-2}
TOOLS=$ANDROID_HOME/build-tools/36.0.0
VERSION=$(node -p "require('./src-tauri/tauri.conf.json').version")
APK=$OUT_DIR/card-night-$VERSION.apk
ZIP=$OUT_DIR/card-night-android-source.zip
say() { printf '\n== %s\n' "$*"; }
prop() { sed -n "s/^$1=//p" "$KEY_PROPS"; }
[ -f "$KEY_PROPS" ] || { echo "No signing settings at $KEY_PROPS (see README.md)"; exit 1; }
WORK=$(mktemp -d); trap 'rm -rf "$WORK"' EXIT
mkdir -p "$OUT_DIR"

say "Copy web files from $WEB_DIR"
[ -f "$WEB_DIR/index.html" ] || { echo "No index.html in $WEB_DIR"; exit 1; }
rm -rf frontend && mkdir frontend
cp "$WEB_DIR"/index.html "$WEB_DIR"/*.js frontend/
for extra in "$WEB_DIR"/*.css "$WEB_DIR"/fonts; do
  if [ -e "$extra" ]; then cp -r "$extra" frontend/; fi
done
if grep -rnoE "(src|href)=[\"']?https?://[^\"' >]*|url\([\"']?https?://[^)]*" frontend --include='*.html' --include='*.js' --include='*.css'; then
  echo "WARNING: these addresses are blocked in the app, which is offline."
fi

say "Back button tests"
[ -x node_modules/.bin/tauri ] || npm ci --no-fund --no-audit
npm test --silent

say "Build"
rm -rf src-tauri/gen/android/app/build/outputs
chmod +x src-tauri/gen/android/gradlew
npx tauri android build --apk --ci --target aarch64 armv7
UNSIGNED=$(find src-tauri/gen/android/app/build/outputs/apk/universal/release -name '*.apk')
[ -f "$UNSIGNED" ] || { echo "No single APK came out of the build"; exit 1; }

say "Align and sign"
"$TOOLS/zipalign" -f -P 16 4 "$UNSIGNED" "$WORK/app.apk"
STORE_PASS=$(prop storePassword) KEY_PASS=$(prop keyPassword) \
  "$TOOLS/apksigner" sign --ks "$(prop storeFile)" --ks-key-alias "$(prop keyAlias)" \
  --ks-pass env:STORE_PASS --key-pass env:KEY_PASS \
  --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true \
  --v4-signing-enabled false --min-sdk-version 24 "$WORK/app.apk"

say "Check"
"$TOOLS/apksigner" verify --verbose --print-certs "$WORK/app.apk" | tee "$WORK/sig"
grep -q 'v2 scheme.*: true' "$WORK/sig"; grep -q 'v3 scheme.*: true' "$WORK/sig"
"$TOOLS/zipalign" -c -P 16 4 "$WORK/app.apk" && echo "zip alignment: OK (16 KB for libraries)"
"$TOOLS/aapt2" dump badging "$WORK/app.apk" | grep -E "^(package|uses-permission|minSdk|sdkVersion|targetSdk|application-label:|launchable|native-code|application-debuggable)"
mkdir "$WORK/x"; unzip -q "$WORK/app.apk" -d "$WORK/x"
READELF=$(echo "$NDK_HOME"/toolchains/llvm/prebuilt/*/bin/llvm-readelf)
for abi in arm64-v8a:0x4000 armeabi-v7a:0x1000; do
  for so in "$WORK/x/lib/${abi%:*}"/*.so; do
    for align in $("$READELF" -lW "$so" | awk '$1=="LOAD"{print $NF}'); do
      (( align >= ${abi#*:} )) || { echo "${abi%:*}/${so##*/}: page alignment $align is too small"; exit 1; }
    done
    echo "${abi%:*}/${so##*/}: page alignment $align"
  done
  # File names sit in the library as plain text; the contents are compressed.
  (cd frontend && find . -type f | sed 's/^\.//') | while read -r f; do
    grep -qaF -- "$f" "$WORK/x/lib/${abi%:*}/libcard_night_lib.so" || { echo "$f is not in ${abi%:*}"; exit 1; }
  done
done
echo "every web file is listed in both libraries"

say "Pack"
mv -f "$WORK/app.apk" "$APK"
LIST=$WORK/list
find . \( -name node_modules -o -path ./frontend -o -path ./src-tauri/target -o -path ./src-tauri/gen/schemas \
  -o -name build -o -name .gradle -o -name .kotlin -o -name jniLibs -o -name generated \
  -o -name .tauri -o -name .git -o -name assets \) -prune -o -type f \
  ! -name '*.jks' ! -name '*.keystore' ! -name 'key*.properties' ! -name local.properties \
  ! -name tauri.settings.gradle ! -name tauri.build.gradle.kts ! -name tauri.properties \
  ! -name proguard-tauri.pro -print | sort > "$LIST"
mkdir "$WORK/zip"; mkdir "$WORK/zip/card-night-android"
tar -cf - -T "$LIST" | tar -C "$WORK/zip/card-night-android" -xf -
(cd "$WORK/zip" && zip -qrX "$WORK/source.zip" card-night-android)
mv -f "$WORK/source.zip" "$ZIP"
ls -l "$APK" "$ZIP"

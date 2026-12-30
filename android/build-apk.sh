#!/usr/bin/env bash
set -euo pipefail

# Build a signed, installable NILA FANCY STORE Android APK directly with Android SDK build-tools
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SDK_ROOT="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="${SDK_ROOT}/build-tools/35.0.0"
PLATFORM_JAR="${SDK_ROOT}/platforms/android-35/android.jar"

SRC_DIR="${SCRIPT_DIR}/app/src/main"
BUILD_DIR="${SCRIPT_DIR}/build"
GEN_DIR="${BUILD_DIR}/gen"
OBJ_DIR="${BUILD_DIR}/obj"
DEX_DIR="${BUILD_DIR}/dex"
RES_ZIP="${BUILD_DIR}/res.zip"
UNALIGNED_APK="${BUILD_DIR}/app-unaligned.apk"
ALIGNED_APK="${BUILD_DIR}/app-aligned.apk"
OUT_APK="${BUILD_DIR}/nila-fancy-store.apk"

KEYSTORE="${ANDROID_KEYSTORE:-${SCRIPT_DIR}/nila-release.jks}"
KEY_ALIAS="${ANDROID_KEY_ALIAS:-nilafancy}"
KEY_PASS="${ANDROID_KEY_PASS:-}"

rm -rf "${BUILD_DIR}"
mkdir -p "${GEN_DIR}" "${OBJ_DIR}" "${DEX_DIR}"

echo "[1/6] Compiling Android resources with aapt2..."
"${BUILD_TOOLS}/aapt2" compile --dir "${SRC_DIR}/res" -o "${RES_ZIP}"

echo "[2/6] Linking resources & generating R.java..."
"${BUILD_TOOLS}/aapt2" link \
  --manifest "${SRC_DIR}/AndroidManifest.xml" \
  -I "${PLATFORM_JAR}" \
  -R "${RES_ZIP}" \
  --java "${GEN_DIR}" \
  --auto-add-overlay \
  -o "${UNALIGNED_APK}"

echo "[3/6] Compiling Java sources (target 11)..."
javac --release 11 \
  -cp "${PLATFORM_JAR}" \
  -d "${OBJ_DIR}" \
  "${GEN_DIR}/com/nilafancystore/app/R.java" \
  "${SRC_DIR}/java/com/nilafancystore/app/MainActivity.java"

echo "[4/6] Converting bytecode to classes.dex with d8..."
find "${OBJ_DIR}" -name "*.class" | xargs "${BUILD_TOOLS}/d8" \
  --lib "${PLATFORM_JAR}" \
  --min-api 24 \
  --output "${DEX_DIR}"

echo "[5/6] Adding classes.dex and aligning APK..."
(cd "${DEX_DIR}" && zip -q -u "${UNALIGNED_APK}" classes.dex)
"${BUILD_TOOLS}/zipalign" -f -p 4 "${UNALIGNED_APK}" "${ALIGNED_APK}"

if [[ ! -f "${KEYSTORE}" ]]; then
  if [[ -z "${KEY_PASS}" ]]; then
    KEY_PASS="nilafancy-dev-store"
  fi
  echo "Generating local signing keystore at ${KEYSTORE} (excluded from git)..."
  keytool -genkeypair -v \
    -keystore "${KEYSTORE}" \
    -alias "${KEY_ALIAS}" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -storepass "${KEY_PASS}" \
    -keypass "${KEY_PASS}" \
    -dname "CN=NILA FANCY STORE, OU=Retail, O=Nila Fancy Store, L=India, C=IN" >/dev/null 2>&1
elif [[ -z "${KEY_PASS}" ]]; then
  KEY_PASS="nilafancy-dev-store"
fi

echo "[6/6] Signing APK with v1+v2+v3 signatures..."
"${BUILD_TOOLS}/apksigner" sign \
  --ks "${KEYSTORE}" \
  --ks-key-alias "${KEY_ALIAS}" \
  --ks-pass "pass:${KEY_PASS}" \
  --key-pass "pass:${KEY_PASS}" \
  --out "${OUT_APK}" \
  "${ALIGNED_APK}"

"${BUILD_TOOLS}/apksigner" verify --print-certs "${OUT_APK}"
ls -lh "${OUT_APK}"
echo "SUCCESS: ${OUT_APK}"

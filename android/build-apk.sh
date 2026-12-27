#!/usr/bin/env bash
set -euo pipefail

# Builds a signed, installable Android APK using only the local Android SDK
# (aapt2 + javac + d8 + zipalign + apksigner) — zero Maven/network dependencies.

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
SDK_DIR="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="${SDK_DIR}/build-tools/35.0.0"
PLATFORM_JAR="${SDK_DIR}/platforms/android-35/android.jar"

SRC_DIR="${ROOT_DIR}/app/src/main"
OUT_DIR="${ROOT_DIR}/app/build/cli"
RES_DIR="${OUT_DIR}/res_compiled"
GEN_DIR="${OUT_DIR}/gen"
OBJ_DIR="${OUT_DIR}/obj"
DEX_DIR="${OUT_DIR}/dex"
APK_UNALIGNED="${OUT_DIR}/saitama-unaligned.apk"
APK_ALIGNED="${OUT_DIR}/saitama-aligned.apk"
APK_FINAL="${ROOT_DIR}/Saitama-Coach.apk"
KEYSTORE="${ROOT_DIR}/saitama-release.keystore"

rm -rf "${OUT_DIR}"
mkdir -p "${RES_DIR}" "${GEN_DIR}" "${OBJ_DIR}" "${DEX_DIR}"

echo "[1/6] Compiling Android resources with aapt2..."
"${BUILD_TOOLS}/aapt2" compile --dir "${SRC_DIR}/res" -o "${RES_DIR}/resources.zip"

echo "[2/6] Linking resources & AndroidManifest..."
"${BUILD_TOOLS}/aapt2" link \
  -I "${PLATFORM_JAR}" \
  --manifest "${SRC_DIR}/AndroidManifest.xml" \
  --java "${GEN_DIR}" \
  --min-sdk-version 26 \
  --target-sdk-version 35 \
  --version-code 3 \
  --version-name "1.2.0" \
  -o "${APK_UNALIGNED}" \
  "${RES_DIR}/resources.zip"

echo "[3/6] Compiling Java sources..."
javac -source 11 -target 11 \
  -classpath "${PLATFORM_JAR}" \
  -d "${OBJ_DIR}" \
  "${GEN_DIR}/com/ahmadhafi/saitamacoach/R.java" \
  "${SRC_DIR}/java/com/ahmadhafi/saitamacoach/MainActivity.java"

echo "[4/6] Converting bytecode to DEX with d8..."
"${BUILD_TOOLS}/d8" \
  --min-api 26 \
  --lib "${PLATFORM_JAR}" \
  --output "${DEX_DIR}" \
  $(find "${OBJ_DIR}" -name '*.class')

echo "[5/6] Packaging classes.dex & aligning APK..."
(cd "${DEX_DIR}" && zip -q -u "${APK_UNALIGNED}" classes.dex)
"${BUILD_TOOLS}/zipalign" -f -p 4 "${APK_UNALIGNED}" "${APK_ALIGNED}"

echo "[6/6] Signing & verifying APK..."
if [ ! -f "${KEYSTORE}" ]; then
  keytool -genkeypair -v \
    -keystore "${KEYSTORE}" \
    -storepass saitama2027 \
    -keypass saitama2027 \
    -alias saitama \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=Saitama Coach, OU=Mobile, O=SaitamaCoach, L=ID, S=ID, C=ID" >/dev/null 2>&1
fi

"${BUILD_TOOLS}/apksigner" sign \
  --ks "${KEYSTORE}" \
  --ks-pass pass:saitama2027 \
  --key-pass pass:saitama2027 \
  --ks-key-alias saitama \
  --out "${APK_FINAL}" \
  "${APK_ALIGNED}"

"${BUILD_TOOLS}/apksigner" verify --verbose "${APK_FINAL}"
ls -lh "${APK_FINAL}"
echo "SUCCESS: Signed APK ready at ${APK_FINAL}"

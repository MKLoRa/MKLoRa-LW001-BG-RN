#!/usr/bin/env bash
# RN 新架构下 ./gradlew clean 会因 CMake codegen 目录缺失而失败。
# 改用手动删 build/.cxx 再 run-android，可完整重编 ble-plx 等原生模块。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "[android:rebuild] Removing stale Android/CMake build dirs..."
rm -rf \
  android/app/.cxx \
  android/app/build \
  android/build \
  node_modules/react-native-ble-plx/android/build \
  node_modules/@react-native-async-storage/async-storage/android/build \
  node_modules/react-native-screens/android/build \
  node_modules/react-native-safe-area-context/android/build

echo "[android:rebuild] Running react-native run-android (full native rebuild)..."
npx react-native run-android "$@"

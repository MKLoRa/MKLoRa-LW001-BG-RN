#!/usr/bin/env python3
"""Bootstrap MKLoRaWANBG from PB template + native MKLoRaWAN-BG SDK."""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BG_MODULE = Path('/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-BG/MKLoRaWAN-BG')
BG_SDK = BG_MODULE / 'Classes/SDK'
RN_ASSETS = ROOT / 'assets/images'

CONTENT_SUBS = [
    ('MKLoRaWAN-BG', 'MKLoRaWAN-BG'),
    ('MKLoRaWANBG', 'MKLoRaWANBG'),
    ('LW001-BG', 'LW001-BG'),
    ('LW001_BG', 'LW001_BG'),
    ('MKBGInterfaceConfig', 'MKBGInterfaceConfig'),
    ('MKBGConfigSupport', 'MKBGConfigSupport'),
    ('MKBGSDKDataAdopter', 'MKBGSDKDataAdopter'),
    ('MKBGTaskAdopter', 'MKBGTaskAdopter'),
    ('MKBGConnectModel', 'MKBGConnectModel'),
    ('MKBGCentralManager', 'MKBGCentralManager'),
    ('MKBGInterface', 'MKBGInterface'),
    ('MKBGSDKDefines', 'MKBGSDKDefines'),
    ('MKBGNative', 'MKBGNative'),
    ('mk_bg_', 'mk_bg_'),
    ('bgApi', 'bgApi'),
    ('bgScanAdvertisement', 'bgScanAdvertisement'),
    ('bgSession', 'bgSession'),
    ('bg_scan_', 'bg_scan_'),
    ('bg_lora_', 'bg_lora_'),
    ('bg_position_', 'bg_position_'),
    ('bg_setting_', 'bg_setting_'),
    ('bg_device_', 'bg_device_'),
    ('bg_about', 'bg_about'),
    ('bg_switch', 'bg_switch'),
    ('bg_slotSave', 'bg_slotSave'),
    ('bg_goNext', 'bg_goNext'),
    ('bg_sync_', 'bg_sync_'),
    ('bg_export_', 'bg_export_'),
    ('bg_delete_', 'bg_delete_'),
    ('bg_debugger', 'bg_debugger'),
    ('mk_bg_passwordKey', 'mk_bg_passwordKey'),
    ('com.mklorawanbg', 'com.mklorawanbg'),
    ('MKBG', 'MKBG'),
    ('MokoBG', 'MokoBG'),
    ('MKBGDfu', 'MKBGDfu'),
    ('MKBGDfuService', 'MKBGDfuService'),
    ('MKBGNativeModule', 'MKBGNativeModule'),
    ('MKBGNativePackage', 'MKBGNativePackage'),
    ('MKLoRaWANBG', 'MKLoRaWANBG'),
]

SDK_RENAMES = {
    'MKBGCentralManager.ts': 'MKBGCentralManager.ts',
    'MKBGConnectModel.ts': 'MKBGConnectModel.ts',
    'MKBGSDKDefines.ts': 'MKBGSDKDefines.ts',
    'MKBGSDKDataAdopter.ts': 'MKBGSDKDataAdopter.ts',
    'MKBGConfigSupport.ts': 'MKBGConfigSupport.ts',
    'MKBGTaskAdopter.ts': 'MKBGTaskAdopter.ts',
    'MKBGInterface.ts': 'MKBGInterface.ts',
    'MKBGInterfaceConfig.ts': 'MKBGInterfaceConfig.ts',
}

UTIL_RENAMES = {
    'bgApi.ts': 'bgApi.ts',
    'bgScanAdvertisement.ts': 'bgScanAdvertisement.ts',
    'bgSession.ts': 'bgSession.ts',
    'msbApi.ts': 'bgMsbApi.ts',
}

NATIVE_RENAMES = {
    'MKBGNative.ts': 'MKBGNative.ts',
}


def rename_files(mapping: dict[str, str], folder: Path) -> None:
    for old, new in mapping.items():
        src = folder / old
        if src.exists():
            src.rename(folder / new)


def apply_content_subs(path: Path) -> None:
    if path.suffix not in {
        '.ts', '.tsx', '.js', '.json', '.gradle', '.xml', '.plist',
        '.m', '.mm', '.h', '.kt', '.java', '.md', '.py', '.properties',
    }:
        return
    try:
        text = path.read_text(encoding='utf-8')
    except (UnicodeDecodeError, OSError):
        return
    orig = text
    for a, b in CONTENT_SUBS:
        text = text.replace(a, b)
    if text != orig:
        path.write_text(text, encoding='utf-8')


def walk_apply_subs() -> None:
    skip = {'node_modules', '.git', 'build', 'Pods', '.gradle', '.cxx'}
    for p in ROOT.rglob('*'):
        if p.is_dir() or any(s in p.parts for s in skip):
            continue
        apply_content_subs(p)


def patch_package_json() -> None:
    (ROOT / 'package.json').write_text(
        '''{
  "name": "MKLoRaWANBG",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "android": "react-native run-android",
    "android:reverse": "adb reverse tcp:8081 tcp:8081",
    "ios": "react-native run-ios",
    "lint": "eslint .",
    "start": "react-native start",
    "test": "jest",
    "generate:sdk": "python3 scripts/generate_operation_id.py && python3 scripts/generate_interface.py && python3 scripts/generate_interface_config.py && python3 scripts/generate_task_adopter.py"
  },
  "dependencies": {
    "@react-native-async-storage/async-storage": "^3.1.1",
    "@react-native/new-app-screen": "0.85.3",
    "@react-navigation/bottom-tabs": "^7.16.2",
    "@react-navigation/native": "^7.2.5",
    "@react-navigation/native-stack": "^7.16.0",
    "@reduxjs/toolkit": "^2.12.0",
    "buffer": "^6.0.3",
    "react": "19.2.3",
    "react-native": "0.85.3",
    "react-native-ble-plx": "^3.5.1",
    "react-native-loading-spinner-overlay": "^3.0.1",
    "react-native-root-siblings": "^5.0.1",
    "react-native-root-toast": "^4.0.1",
    "react-native-safe-area-context": "^5.5.2",
    "react-native-screens": "^4.25.2",
    "react-redux": "^9.3.0"
  },
  "devDependencies": {
    "@babel/core": "^7.25.2",
    "@babel/preset-env": "^7.25.3",
    "@babel/runtime": "^7.25.0",
    "@react-native-community/cli": "20.1.0",
    "@react-native-community/cli-platform-android": "20.1.0",
    "@react-native-community/cli-platform-ios": "20.1.0",
    "@react-native/babel-preset": "0.85.3",
    "@react-native/eslint-config": "0.85.3",
    "@react-native/jest-preset": "0.85.3",
    "@react-native/metro-config": "0.85.3",
    "@react-native/typescript-config": "0.85.3",
    "@types/jest": "^29.5.13",
    "@types/react": "^19.2.0",
    "@types/react-test-renderer": "^19.1.0",
    "eslint": "^8.19.0",
    "jest": "^29.6.3",
    "prettier": "2.8.8",
    "react-test-renderer": "19.2.3",
    "typescript": "^5.8.3"
  },
  "engines": {
    "node": ">= 22.11.0"
  }
}
'''
    )
    (ROOT / 'app.json').write_text(
        '{"name": "MKLoRaWANBG", "displayName": "LW001-BG"}\n'
    )


def patch_generators() -> None:
    patches = {
        'generate_operation_id.py': [
            (
                "MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGOperationID.h",
                "MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGOperationID.h",
            ),
            ('mk_bg_', 'mk_bg_'),
        ],
        'generate_interface.py': [
            (
                "MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGInterface.m",
                "MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGInterface.m",
            ),
            ('MKBGInterface.m', 'MKBGInterface.m'),
            ('MKBGInterface.ts', 'MKBGInterface.ts'),
            ('MKBGCentralManager', 'MKBGCentralManager'),
            ('pb_', 'bg_'),
            ('+ \\(void\\)pb_', '+ \\(void\\)bg_'),
        ],
        'generate_interface_config.py': [
            (
                "MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGInterface+MKBGConfig.m",
                "MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGInterface+MKBGConfig.m",
            ),
            ('MKBGInterface+MKBGConfig.m', 'MKBGInterface+MKBGConfig.m'),
            ('MKBGInterfaceConfig.ts', 'MKBGInterfaceConfig.ts'),
            ('mk_bg_', 'mk_bg_'),
            ('MKBGInterfaceConfig', 'MKBGInterfaceConfig'),
            ('MKBGSDKDefines', 'MKBGSDKDefines'),
            ('MKBGSDKDataAdopter', 'MKBGSDKDataAdopter'),
            ('MKBGConfigSupport', 'MKBGConfigSupport'),
            ('+ \\(void\\)pb_', '+ \\(void\\)bg_'),
        ],
        'generate_task_adopter.py': [
            (
                "MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGTaskAdopter.m",
                "MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGTaskAdopter.m",
            ),
            ('MKBGTaskAdopter.m', 'MKBGTaskAdopter.m'),
            ('MKBGTaskAdopter.ts', 'MKBGTaskAdopter.ts'),
            ('mk_bg_', 'mk_bg_'),
            ('MKBGSDKDataAdopter', 'MKBGSDKDataAdopter'),
        ],
    }
    for name, subs in patches.items():
        path = ROOT / 'scripts' / name
        if not path.exists():
            continue
        text = path.read_text()
        for a, b in subs:
            text = text.replace(a, b)
        path.write_text(text)


def rename_android_java_package() -> None:
    old = ROOT / 'android/app/src/main/java/com/mklorawanpb'
    new = ROOT / 'android/app/src/main/java/com/mklorawanbg'
    if old.exists():
        new.parent.mkdir(parents=True, exist_ok=True)
        if new.exists():
            shutil.rmtree(new)
        shutil.move(str(old), str(new))
    for f in new.rglob('*') if new.exists() else []:
        if f.is_file():
            apply_content_subs(f)


def rename_ios_native() -> None:
    old_dir = ROOT / 'ios/MKLoRaWANBG'
    new_dir = ROOT / 'ios/MKLoRaWANBG'
    if old_dir.exists() and not new_dir.exists():
        shutil.move(str(old_dir), str(new_dir))
    old_xcodeproj = ROOT / 'ios/MKLoRaWANBG.xcodeproj'
    new_xcodeproj = ROOT / 'ios/MKLoRaWANBG.xcodeproj'
    if old_xcodeproj.exists() and not new_xcodeproj.exists():
        shutil.move(str(old_xcodeproj), str(new_xcodeproj))
    old_xcworkspace = ROOT / 'ios/MKLoRaWANBG.xcworkspace'
    new_xcworkspace = ROOT / 'ios/MKLoRaWANBG.xcworkspace'
    if old_xcworkspace.exists() and not new_xcworkspace.exists():
        shutil.move(str(old_xcworkspace), str(new_xcworkspace))
    for old_name, new_name in [
        ('MKBGNative.m', 'MKBGNative.m'),
        ('MKBGNative.h', 'MKBGNative.h'),
    ]:
        old = new_dir / old_name
        if old.exists():
            old.rename(new_dir / new_name)


def copy_tab_assets_from_pb() -> None:
    """BG pod assets not in repo; reuse PB tab icons renamed to bg_* for now."""
    RN_ASSETS.mkdir(parents=True, exist_ok=True)
    for src in RN_ASSETS.glob('pb_*'):
        dest = RN_ASSETS / src.name.replace('pb_', 'bg_', 1)
        if not dest.exists():
            shutil.copy2(src, dest)


def update_sdk_index() -> None:
    (ROOT / 'src/sdk/index.ts').write_text(
        "export {default as MKBGCentralManager} from './MKBGCentralManager';\n"
        "export * from './MKBGSDKDefines';\n"
        "export {default as MKBGConnectModel} from './MKBGConnectModel';\n"
    )


def run_generators() -> None:
    for name in [
        'generate_operation_id.py',
        'generate_interface.py',
        'generate_interface_config.py',
        'generate_task_adopter.py',
    ]:
        script = ROOT / 'scripts' / name
        if script.exists():
            subprocess.run([sys.executable, str(script)], check=True, cwd=ROOT)


def main() -> None:
    rename_files(SDK_RENAMES, ROOT / 'src/sdk')
    rename_files(UTIL_RENAMES, ROOT / 'src/utils')
    rename_files(NATIVE_RENAMES, ROOT / 'src/native')
    walk_apply_subs()
    patch_package_json()
    patch_generators()
    rename_android_java_package()
    rename_ios_native()
    copy_tab_assets_from_pb()
    run_generators()
    walk_apply_subs()
    update_sdk_index()
    print('BG project bootstrap done.')


if __name__ == '__main__':
    main()

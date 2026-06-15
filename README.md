# MKLoRaWANBG (React Native)

LW001-BG 定位追踪器 React Native 应用，从原生模块 [MKLoRaWAN-BG](/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-BG) 移植。

## 与 PB/MP/PIR 的差异（必读）

| 项 | LW001-BG | PB 等 |
|----|----------|-------|
| 入口 | **Options** → PRO-A / PRO-B → Scan | 直接 Scan |
| 扫描过滤 | Service Data **AA02**（11 字节） | PB: AA07 Manufacturer |
| BLE 命令通道 | **AA02** 单一 custom 特征 | PB: AA04 |
| 存储/日志 | AA03 存储、AA05 日志 | 各产品不同 |
| 时间同步 | `ed010304` + `%1lx` | PB: `ed011004` 等 |
| Tab | LORA / **POSITION** / GENERAL / DEVICE | PB 类似但子页不同 |
| 独有功能 | WiFi 定位、统一 FilterCondition、BatteryConsumption、SynData、BroadcastSettings、LGpsFix vs GpsPosition | SOS/Alarm（BG 无） |

## 工程结构

```
MKLoRaWANBG/
├── src/sdk/           # BLE SDK（由原生自动生成 + 手调）
│   ├── MKBGCentralManager.ts
│   ├── MKBGTaskAdopter.ts      # 自 MKBGTaskAdopter.m
│   ├── MKBGInterface.ts
│   ├── MKBGInterfaceConfig.ts
│   └── MKBGConnectModel.ts
├── src/screens/       # UI（逐步对齐原生 35 页）
├── scripts/
│   ├── setup_bg_project.py     # 首次 bootstrap
│   └── generate_*.py           # 从原生 SDK 同步
└── ios/android BGNatives       # DFU 等原生桥
```

## 开发

### 从模板创建 / 重命名工程

编辑 `scripts/project_config.json` 中的 `to` 段（工程名、显示名、包名等），然后：

```bash
# 预览将要修改的内容
python3 scripts/create_rn_project.py --dry-run

# 在 target_dir 不存在时：从 source_template 复制并自动改名
# 在 target_dir 已存在时：在当前目录内批量替换/重命名
python3 scripts/create_rn_project.py

# 创建完成后安装依赖
python3 scripts/create_rn_project.py --install

# 强制删除 target_dir 后从模板重新复制
python3 scripts/create_rn_project.py --force-copy
```

配置说明见 `scripts/project_config.example.json`。关键字段：

| 字段 | 示例 | 用途 |
|------|------|------|
| `to.rn_project` | `MKLoRaWANBG` | RN 工程名（`package.json` / AppRegistry） |
| `to.display_name` | `LW001-BG` | 手机桌面显示名 |
| `to.sdk_prefix` | `MKBG` | SDK 类前缀 |
| `to.api_prefix` | `bg` | 工具函数、图片资源前缀 |
| `to.android_package` | `com.mklorawanbg` | Android 包名 |

```bash
cd /Users/aa/Desktop/RN/LoRa/MKLoRaWANBG
npm install
npm start
npm run ios    # 或 npm run android
```

### 从原生重新生成 SDK

```bash
npm run generate:sdk
```

## 当前进度

- [x] 工程骨架、命名空间 `mk_bg_*`
- [x] TaskOperationID / TaskAdopter / Interface 自动生成（226 个 operation）
- [x] AA02 扫描解析、连接、时间同步、读固件
- [x] Options → Scan → 四 Tab 导航
- [ ] 各子页 API/UI 逐项对齐原生（Position/FilterCondition/SynData 等 BG 独有页）
- [ ] MKBGInterfaceConfig 全量从 `MKBGInterface+MKBGConfig.m` 重新生成（部分 API 待对齐原生）

## 原生对照

| RN | 原生 |
|----|------|
| `OptionsScreen` | `MKBGOptionsController` |
| `ScanScreen` | `MKBGScanController` |
| `LoRaScreen` | `MKBGLoRaController` |
| `PositionScreen` | `MKBGPositionController` |
| `GeneralScreen` | `MKBGGeneralController` |
| `DeviceSettingScreen` | `MKBGDeviceController` |

原生路径：`/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-BG/MKLoRaWAN-BG/Classes`

/** Auto-generated from MKBGInterface.m */
import MKBGCentralManager from "./MKBGCentralManager";
import {TaskOperationID} from "./TaskOperationID";
import {buildPacketReadCommand, buildReadCommand} from "./protocol/CommandBuilder";

type SucBlock = (data: {msg: string; code: string; result: unknown}) => void;
type FailedBlock = (error: Error) => void;

const central = () => MKBGCentralManager.shared();

function readData(
  taskID: TaskOperationID,
  cmdFlag: string,
  suc?: SucBlock,
  failed?: FailedBlock,
) {
  central().addTaskWithTaskID(taskID, buildReadCommand(cmdFlag), suc, failed);
}

function readGatt(
  taskID: TaskOperationID,
  uuid: string,
  suc?: SucBlock,
  failed?: FailedBlock,
) {
  central().addReadTaskWithTaskID(taskID, uuid, suc, failed);
}

export const MKBGInterface = {
  read_time_zone(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadTimeZoneOperation, "04", suc, failed);
  },
  read_password(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadPasswordOperation, "05", suc, failed);
  },
  read_work_mode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadWorkModeOperation, "06", suc, failed);
  },
  read_repowered_default_mode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadRepoweredDefaultModeOperation, "07", suc, failed);
  },
  read_device_heartbeat_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadDeviceHeartbeatIntervalOperation, "08", suc, failed);
  },
  read_off_by_magnet_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadOffByMagnetStatusOperation, "09", suc, failed);
  },
  read_shutdown_payload_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadShutdownPayloadStatusOperation, "0a", suc, failed);
  },
  read_offline_fix_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadOfflineFixStatusOperation, "0b", suc, failed);
  },
  read_low_power_params(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLowPowerParamsOperation, "0c", suc, failed);
  },
  read_indicator_settings(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadIndicatorSettingsOperation, "0d", suc, failed);
  },
  read_temperature_of_chip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadTemperatureOfChipOperation, "0e", suc, failed);
  },
  read_current_system_time_zone_time(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadCurrentSystemTimeZoneTimeOperation, "0f", suc, failed);
  },
  read_battery_level(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBatteryLevelOperation, "11", suc, failed);
  },
  read_mac_address(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMacAddressOperation, "12", suc, failed);
  },
  read_pcba_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadPCBAStatusOperation, "13", suc, failed);
  },
  read_selftest_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadSelftestStatusOperation, "14", suc, failed);
  },
  read_on_off_method(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadOnOffMethodOperation, "15", suc, failed);
  },
  read_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBatteryInformationOperation, "17", suc, failed);
  },
  read_last_cycle_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLastCycleBatteryInformationOperation, "18", suc, failed);
  },
  read_all_cycle_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadAllCycleBatteryInformationOperation, "19", suc, failed);
  },
  read_low_power_payload_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLowPowerPayloadStatusOperation, "1a", suc, failed);
  },
  read_low_power_prompt(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLowPowerPromptOperation, "1b", suc, failed);
  },
  read_auto_power_on_after_charging(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadAutoPowerOnAfterChargingOperation, "1d", suc, failed);
  },
  read_periodic_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadPeriodicModePositioningStrategyOperation, "20", suc, failed);
  },
  read_periodic_mode_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadPeriodicModeReportIntervalOperation, "21", suc, failed);
  },
  read_timing_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadTimingModePositioningStrategyOperation, "22", suc, failed);
  },
  read_timing_mode_reporting_time_point(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadTimingModeReportingTimePointOperation, "23", suc, failed);
  },
  read_motion_mode_events(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMotionModeEventsOperation, "24", suc, failed);
  },
  read_motion_mode_number_of_fix_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMotionModeNumberOfFixOnStartOperation, "25", suc, failed);
  },
  read_motion_mode_pos_strategy_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMotionModePosStrategyOnStartOperation, "26", suc, failed);
  },
  read_motion_mode_report_interval_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMotionModeReportIntervalInTripOperation, "27", suc, failed);
  },
  read_motion_mode_pos_strategy_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMotionModePosStrategyInTripOperation, "28", suc, failed);
  },
  read_motion_mode_trip_end_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMotionModeTripEndTimeoutOperation, "29", suc, failed);
  },
  read_motion_mode_number_of_fix_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMotionModeNumberOfFixOnEndOperation, "2a", suc, failed);
  },
  read_motion_mode_report_interval_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMotionModeReportIntervalOnEndOperation, "2b", suc, failed);
  },
  read_motion_mode_pos_strategy_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMotionModePosStrategyOnEndOperation, "2c", suc, failed);
  },
  read_downlink_for_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadDownlinkForPositioningStrategyOperation, "2d", suc, failed);
  },
  read_wifi_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadWifiPositioningTimeoutOperation, "30", suc, failed);
  },
  read_wifi_number_of_bssid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadWifiNumberOfBSSIDOperation, "31", suc, failed);
  },
  read_ble_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBLEPositioningTimeoutOperation, "32", suc, failed);
  },
  read_ble_number_of_mac(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBLENumberOfMacOperation, "33", suc, failed);
  },
  read_ble_logical_relationship(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBLELogicalRelationshipOperation, "34", suc, failed);
  },
read_ble_filter_status_with_type(type: number, suc?: SucBlock, failed?: FailedBlock) {
  const cmd = type === 0 ? "35" : "3e";
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskReadBLEFilterAStatusOperation 
    : TaskOperationID.mk_bg_taskReadBLEFilterBStatusOperation;
  central().addTaskWithTaskID(taskID, buildReadCommand(cmd), suc, failed);
},
read_ble_filter_device_name_with_type(type: number, suc?: SucBlock, failed?: FailedBlock) {
  const cmd = type === 0 ? "36" : "3f";
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskReadBLEFilterADeviceNameOperation 
    : TaskOperationID.mk_bg_taskReadBLEFilterBDeviceNameOperation;
  central().addTaskWithTaskID(taskID, buildReadCommand(cmd), suc, failed);
},
read_ble_filter_device_mac_with_type(type: number, suc?: SucBlock, failed?: FailedBlock) {
  const cmd = type === 0 ? "37" : "40";
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskReadBLEFilterADeviceMacOperation 
    : TaskOperationID.mk_bg_taskReadBLEFilterBDeviceMacOperation;
  central().addTaskWithTaskID(taskID, buildReadCommand(cmd), suc, failed);
},
read_ble_filter_device_major_with_type(type: number, suc?: SucBlock, failed?: FailedBlock) {
  const cmd = type === 0 ? "38" : "41";
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskReadBLEFilterAMajorOperation 
    : TaskOperationID.mk_bg_taskReadBLEFilterBMajorOperation;
  central().addTaskWithTaskID(taskID, buildReadCommand(cmd), suc, failed);
},
read_ble_filter_device_minor_with_type(type: number, suc?: SucBlock, failed?: FailedBlock) {
  const cmd = type === 0 ? "39" : "42";
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskReadBLEFilterAMinorOperation 
    : TaskOperationID.mk_bg_taskReadBLEFilterBMinorOperation;
  central().addTaskWithTaskID(taskID, buildReadCommand(cmd), suc, failed);
},
read_ble_filter_device_raw_data_with_type(type: number, suc?: SucBlock, failed?: FailedBlock) {
  const cmd = type === 0 ? "3a" : "43";
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskReadBLEFilterARawDataOperation 
    : TaskOperationID.mk_bg_taskReadBLEFilterBRawDataOperation;
  central().addTaskWithTaskID(taskID, buildReadCommand(cmd), suc, failed);
},
read_ble_filter_device_uuid_with_type(type: number, suc?: SucBlock, failed?: FailedBlock) {
  const cmd = type === 0 ? "3b" : "44";
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskReadBLEFilterAUUIDOperation 
    : TaskOperationID.mk_bg_taskReadBLEFilterBUUIDOperation;
  central().addTaskWithTaskID(taskID, buildReadCommand(cmd), suc, failed);
},
read_ble_filter_device_rssi_with_type(type: number, suc?: SucBlock, failed?: FailedBlock) {
  const cmd = type === 0 ? "3c" : "45";
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskReadBLEFilterARssiOperation 
    : TaskOperationID.mk_bg_taskReadBLEFilterBRssiOperation;
  central().addTaskWithTaskID(taskID, buildReadCommand(cmd), suc, failed);
},
  read_gps_cold_stard_time(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsColdStardTimeOperation, "47", suc, failed);
  },
  read_gps_coarse_accuracy_mask(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsCoarseAccuracyMaskOperation, "48", suc, failed);
  },
  read_gps_fine_accuracy_target(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsFineAccuracyTargetOperation, "49", suc, failed);
  },
  read_gps_coarse_time(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsCoarseTimeOperation, "4a", suc, failed);
  },
  read_gps_fine_time(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsFineTimeOperation, "4b", suc, failed);
  },
  read_gps_pdop_limit(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsPDOPLimitOperation, "4c", suc, failed);
  },
  read_gps_fix_mode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsFixModeOperation, "4d", suc, failed);
  },
  read_gps_mode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsModeOperation, "4e", suc, failed);
  },
  read_gps_time_budget(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsTimeBudgetOperation, "4f", suc, failed);
  },
  read_gps_autonomous_aiding_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsAutonomousAidingStatusOperation, "50", suc, failed);
  },
  read_gps_ading_accuracy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsAdingAccuracyOperation, "51", suc, failed);
  },
  read_gps_aiding_time(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsAidingTimeOperation, "52", suc, failed);
  },
  read_gps_extreme_mode_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadGpsExtremeModeStatusOperation, "53", suc, failed);
  },
  read_lorawan_region(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanRegionOperation, "60", suc, failed);
  },
  read_lorawan_modem(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanModemOperation, "61", suc, failed);
  },
  read_lorawan_network_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanNetworkStatusOperation, "62", suc, failed);
  },
  read_lorawan_deveui(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanDEVEUIOperation, "63", suc, failed);
  },
  read_lorawan_appeui(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanAPPEUIOperation, "64", suc, failed);
  },
  read_lorawan_appkey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanAPPKEYOperation, "65", suc, failed);
  },
  read_lorawan_devaddr(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanDEVADDROperation, "66", suc, failed);
  },
  read_lorawan_appskey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanAPPSKEYOperation, "67", suc, failed);
  },
  read_lorawan_nwkskey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanNWKSKEYOperation, "68", suc, failed);
  },
  read_lorawan_message_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanMessageTypeOperation, "69", suc, failed);
  },
  read_lorawan_ch(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanCHOperation, "6a", suc, failed);
  },
  read_lorawan_dr(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanDROperation, "6b", suc, failed);
  },
  read_lorawan_uplink_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanUplinkStrategyOperation, "6c", suc, failed);
  },
  read_lorawan_duty_cycle_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanDutyCycleStatusOperation, "6d", suc, failed);
  },
  read_lorawan_time_sync_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanDevTimeSyncIntervalOperation, "6e", suc, failed);
  },
  read_lorawan_reconnect_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadLorawanReconnectIntervalOperation, "6f", suc, failed);
  },
  read_beacon_mode_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBeaconModeStatusOperation, "70", suc, failed);
  },
  read_beacon_adv_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBeaconAdvIntervalOperation, "71", suc, failed);
  },
  read_device_connectable(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadDeviceConnectableOperation, "72", suc, failed);
  },
  read_device_broadcast_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadDeviceBroadcastTimeoutOperation, "73", suc, failed);
  },
  read_beacon_proximity_uuid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBeaconProximityUUIDOperation, "74", suc, failed);
  },
  read_beacon_major(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBeaconMajorOperation, "75", suc, failed);
  },
  read_beacon_minor(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadBeaconMinorOperation, "76", suc, failed);
  },
  read_measured_power(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadMeasuredPowerOperation, "77", suc, failed);
  },
  read_tx_power(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadTxPowerOperation, "78", suc, failed);
  },
  read_device_name(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadDeviceNameOperation, "79", suc, failed);
  },
  read_scanning_phy_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadScanningPHYTypeOperation, "7a", suc, failed);
  },
  read_three_axis_wakeup_conditions(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadThreeAxisWakeupConditionsOperation, "80", suc, failed);
  },
  read_three_axis_motion_parameters(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadThreeAxisMotionParametersOperation, "81", suc, failed);
  },
  read_vibration_detection_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadVibrationDetectionStatusOperation, "82", suc, failed);
  },
  read_vibration_thresholds(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadVibrationThresholdsOperation, "83", suc, failed);
  },
  read_vibration_detection_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadVibrationDetectionReportIntervalOperation, "84", suc, failed);
  },
  read_vibration_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadVibrationTimeoutOperation, "85", suc, failed);
  },
  read_man_down_detection(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadManDownDetectionOperation, "86", suc, failed);
  },
  read_idle_detection_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadIdleDetectionTimeoutOperation, "87", suc, failed);
  },
  read_tamper_alarm_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadTamperAlarmStatusOperation, "88", suc, failed);
  },
  read_active_state_count_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadActiveStateCountStatusOperation, "89", suc, failed);
  },
  read_active_state_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_bg_taskReadActiveStateTimeoutOperation, "8a", suc, failed);
  },
  read_manufacturer(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_bg_taskReadManufacturerOperation, "2A29", suc, failed);
  },
  read_device_model(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_bg_taskReadDeviceModelOperation, "2A24", suc, failed);
  },
  read_hardware(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_bg_taskReadHardwareOperation, "2A27", suc, failed);
  },
  read_software(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_bg_taskReadSoftwareOperation, "2A28", suc, failed);
  },
  read_firmware(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_bg_taskReadFirmwareOperation, "2A26", suc, failed);
  },
  read_battery_power(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_bg_taskReadBatteryPowerOperation, "2A19", suc, failed);
  },
};

export default MKBGInterface;
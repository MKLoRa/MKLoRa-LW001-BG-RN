import React from 'react';
import {Image} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {RootStackParamList, MainTabParamList} from '../types/navigation';
import {NAVBAR_COLOR, NAVBAR_TINT} from '../theme/colors';
import NavBackButton from '../components/NavBackButton';

import ScanScreen from '../screens/ScanScreen';
import OptionsScreen from '../screens/OptionsScreen';
import LoRaScreen from '../screens/LoRaScreen';
import PositionScreen from '../screens/PositionScreen';
import GeneralScreen from '../screens/GeneralScreen';
import DeviceSettingScreen from '../screens/DeviceSettingScreen';
import LoRaSettingsScreen from '../screens/LoRaSettingsScreen';
import LoRaAppScreen from '../screens/LoRaAppScreen';
import DownlinkScreen from '../screens/DownlinkScreen';
import GpsFixScreen from '../screens/GpsFixScreen';
import WifiFixScreen from '../screens/WifiFixScreen';
import BleFixScreen from '../screens/BleFixScreen';
import OnOffSettingsScreen from '../screens/OnOffSettingsScreen';
import BleSettingsScreen from '../screens/BleSettingsScreen';
import DeviceInfoScreen from '../screens/DeviceInfoScreen';
import UpdateScreen from '../screens/UpdateScreen';
import SelftestScreen from '../screens/SelftestScreen';
import DebuggerScreen from '../screens/DebuggerScreen';
import AboutScreen from '../screens/AboutScreen';
import DeviceModeScreen from '../screens/DeviceModeScreen';
import PeriodicModeScreen from '../screens/PeriodicModeScreen';
import TimingModeScreen from '../screens/TimingModeScreen';
import MotionModeScreen from '../screens/MotionModeScreen';
import AuxiliaryScreen from '../screens/AuxiliaryScreen';
import ShockDetectionScreen from '../screens/ShockDetectionScreen';
import AxisSettingScreen from '../screens/AxisSettingScreen';
import ManDownScreen from '../screens/ManDownScreen';
import ActiveStateCountScreen from '../screens/ActiveStateCountScreen';
import {useTabBarDisconnectAlerts} from '../hooks/useTabBarDisconnectAlerts';
import FilterConditionScreen from '../screens/FilterConditionScreen';
import BroadcastContentScreen from '../screens/BroadcastContentScreen';
import IndicatorSettingsScreen from '../screens/IndicatorSettingsScreen';
import LocalDataSyncScreen from '../screens/LocalDataSyncScreen';
import {navigationRef} from './navigationRef';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const stackScreenOptions = {
  headerStyle: {backgroundColor: NAVBAR_COLOR},
  headerTintColor: NAVBAR_TINT,
  headerTitleStyle: {fontWeight: '600' as const, color: NAVBAR_TINT},
  headerShadowVisible: false,
  headerBackTitleVisible: false,
  headerBackTitle: '',
  headerBackVisible: false,
  headerLeft: ({canGoBack, onPress}: {canGoBack?: boolean; onPress?: () => void}) =>
    canGoBack && onPress ? (
      <NavBackButton onPress={onPress} />
    ) : null,
};

function DisconnectAlertHost() {
  useTabBarDisconnectAlerts();
  return null;
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: NAVBAR_COLOR,
        tabBarInactiveTintColor: '#999',
      }}>
      <Tab.Screen
        name="LORA"
        component={LoRaScreen}
        options={{
          tabBarLabel: 'LORA',
          tabBarIcon: ({focused}) => (
            <Image
              source={
                focused
                  ? require('../../assets/images/bg_lora_tabBarSelected.png')
                  : require('../../assets/images/bg_lora_tabBarUnselected.png')
              }
              style={{width: 24, height: 24}}
            />
          ),
        }}
      />
      <Tab.Screen
        name="POSITION"
        component={PositionScreen}
        options={{
          tabBarLabel: 'POSITION',
          tabBarIcon: ({focused}) => (
            <Image
              source={
                focused
                  ? require('../../assets/images/bg_position_tabBarSelected.png')
                  : require('../../assets/images/bg_position_tabBarUnselected.png')
              }
              style={{width: 24, height: 24}}
            />
          ),
        }}
      />
      <Tab.Screen
        name="GENERAL"
        component={GeneralScreen}
        options={{
          tabBarLabel: 'GENERAL',
          tabBarIcon: ({focused}) => (
            <Image
              source={
                focused
                  ? require('../../assets/images/bg_setting_tabBarSelected.png')
                  : require('../../assets/images/bg_setting_tabBarUnselected.png')
              }
              style={{width: 24, height: 24}}
            />
          ),
        }}
      />
      <Tab.Screen
        name="DEVICE"
        component={DeviceSettingScreen}
        options={{
          tabBarLabel: 'DEVICE',
          tabBarIcon: ({focused}) => (
            <Image
              source={
                focused
                  ? require('../../assets/images/bg_device_tabBarSelected.png')
                  : require('../../assets/images/bg_device_tabBarUnselected.png')
              }
              style={{width: 24, height: 24}}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer ref={navigationRef}>
      <DisconnectAlertHost />
      <Stack.Navigator
        initialRouteName="Options"
        screenOptions={stackScreenOptions}>
        <Stack.Screen
          name="Options"
          component={OptionsScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="Scan"
          component={ScanScreen}
          options={{headerShown: false, animation: 'none'}}
        />
        <Stack.Screen
          name="About"
          component={AboutScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="LoRaSettings"
          component={LoRaSettingsScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="LoRaApp"
          component={LoRaAppScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="Downlink"
          component={DownlinkScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="GpsFix"
          component={GpsFixScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="GpsPosition"
          component={GpsFixScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="WifiPosition"
          component={WifiFixScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="BleFix"
          component={BleFixScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="OnOffSettings"
          component={OnOffSettingsScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="BleSettings"
          component={BleSettingsScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="DeviceInfo"
          component={DeviceInfoScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="Update"
          component={UpdateScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="Selftest"
          component={SelftestScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="Debugger"
          component={DebuggerScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="DeviceMode"
          component={DeviceModeScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="PeriodicMode"
          component={PeriodicModeScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="TimingMode"
          component={TimingModeScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="MotionMode"
          component={MotionModeScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="Auxiliary"
          component={AuxiliaryScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="Vibration"
          component={ShockDetectionScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="ManDown"
          component={ManDownScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="ActiveStateCount"
          component={ActiveStateCountScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="AxisSetting"
          component={AxisSettingScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="FilterCondition"
          component={FilterConditionScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="BroadcastContent"
          component={BroadcastContentScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="IndicatorSettings"
          component={IndicatorSettingsScreen}
          options={{headerShown: false}}
        />
        <Stack.Screen
          name="LocalDataSync"
          component={LocalDataSyncScreen}
          options={{headerShown: false}}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
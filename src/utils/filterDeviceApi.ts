import MKBGInterface from '../sdk/MKBGInterface';
import MKBGInterfaceConfig from '../sdk/MKBGInterfaceConfig';
import {
  DeviceMode,
  PositioningStrategy,
} from '../sdk/MKBGSDKDefines';
import type {BLEFilterRawData} from '../sdk/MKBGSDKDefines';
import type {TimingModeTimePoint} from '../sdk/MKBGSDKDataAdopter';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './bgApi';

import type {MotionModeState, TimingTimePoint} from './deviceModeModel';
import {
  DEFAULT_MOTION_MODE,
  SAVE_VALIDATION_MSG as DEVICE_SAVE_MSG,
  validateMotionMode,
  validatePeriodicInterval,
} from './deviceModeModel';

import {formatHexForDisplay} from './filterByListModel';

export {apiErrorMessage, waitForBleReady, waitForBleIdle};

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

async function readStep(
  msg: string,
  read: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await read();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return Number(v) === 1;
}

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

async function configRun(msg: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
    await new Promise<void>(r => setTimeout(r, 120));
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(
      detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
    );
  }
}


// —— Device mode ——

export async function readWorkMode(): Promise<number> {
  await waitForBleIdle();
  const res = await readStep('Read Work Mode Error', () =>
    readPromise(MKBGInterface.read_work_mode as ReadFn),
  );
  return numField(res, 'mode');
}

export async function configWorkMode(mode: DeviceMode): Promise<void> {
  await configRun('Config Work Mode Error', () =>
    configPromise((s, f) => MKBGInterfaceConfig.configWorkMode(mode, s, f)),
  );
}

export async function readPeriodicMode(): Promise<{
  strategy: number;
  interval: string;
}> {
  await waitForBleIdle();
  const stratRes = await readStep('Read Positioning Strategy Error', () =>
    readPromise(MKBGInterface.read_periodic_mode_positioning_strategy as ReadFn),
  );
  const intRes = await readStep('Read Report Interval Error', () =>
    readPromise(MKBGInterface.read_periodic_mode_report_interval as ReadFn),
  );
  return {
    strategy: numField(stratRes, 'strategy'),
    interval: strField(intRes, 'interval') || '60',
  };
}

export async function configPeriodicMode(
  strategy: PositioningStrategy,
  interval: string,
): Promise<void> {
  if (!validatePeriodicInterval(interval)) {
    throw new Error(DEVICE_SAVE_MSG);
  }
  await configRun('Config Positioning Strategy Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configPeriodicModePositioningStrategy(strategy, s, f),
    ),
  );
  await configRun('Config Report Interval Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configPeriodicModeReportInterval(
        parseInt(interval, 10),
        s,
        f,
      ),
    ),
  );
}

export async function readTimingMode(): Promise<{
  strategy: number;
  points: TimingTimePoint[];
}> {
  await waitForBleIdle();
  const stratRes = await readStep('Read Positioning Strategy Error', () =>
    readPromise(MKBGInterface.read_timing_mode_positioning_strategy as ReadFn),
  );
  const ptRes = await readStep('Read Reporting Time Point Error', () =>
    readPromise(MKBGInterface.read_timing_mode_reporting_time_point as ReadFn),
  );
  const pointList = ptRes.pointList;
  const points = Array.isArray(pointList)
    ? (pointList as Array<{hour: number; minuteGear: number}>).map(p => ({
        hour: numField(p as Record<string, unknown>, 'hour'),
        minuteGear: numField(p as Record<string, unknown>, 'minuteGear'),
      }))
    : [];
  return {strategy: numField(stratRes, 'strategy'), points};
}

export async function configTimingMode(
  strategy: PositioningStrategy,
  points: TimingTimePoint[],
): Promise<void> {
  const list: TimingModeTimePoint[] = points.map(p => ({
    hour: p.hour,
    minuteGear: p.minuteGear,
  }));
  await configRun('Config Positioning Strategy Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configTimingModePositioningStrategy(strategy, s, f),
    ),
  );
  await configRun('Config Reporting Time Point Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configTimingModeReportingTimePoint(list, s, f),
    ),
  );
}

export async function readMotionMode(): Promise<MotionModeState> {
  await waitForBleIdle();
  const s = {...DEFAULT_MOTION_MODE};
  const r = async (
    msg: string,
    fn: unknown,
    apply: (res: Record<string, unknown>) => void,
  ) => {
    const res = await readStep(msg, () => readPromise(fn as ReadFn));
    apply(res);
  };
  await r('Read Motion Mode Events Error', MKBGInterface.read_motion_mode_events, res => {
    s.notifyEventOnStart = boolField(res, 'notifyEventOnStart');
    s.fixOnStart = boolField(res, 'fixOnStart');
    s.notifyEventInTrip = boolField(res, 'notifyEventInTrip');
    s.fixInTrip = boolField(res, 'fixInTrip');
    s.notifyEventOnEnd = boolField(res, 'notifyEventOnEnd');
    s.fixOnEnd = boolField(res, 'fixOnEnd');
  });
  await r('Read Number Of Fix On Start Error', MKBGInterface.read_motion_mode_number_of_fix_on_start, res => {
    s.numberOfFixOnStart = strField(res, 'number') || '1';
  });
  await r('Read Pos-Strategy On Start Error', MKBGInterface.read_motion_mode_pos_strategy_on_start, res => {
    s.posStrategyOnStart = numField(res, 'strategy');
  });
  await r('Read Report Interval In Trip Error', MKBGInterface.read_motion_mode_report_interval_in_trip, res => {
    s.reportIntervalInTrip = strField(res, 'interval') || '60';
  });
  await r('Read Pos-Strategy In Trip Error', MKBGInterface.read_motion_mode_pos_strategy_in_trip, res => {
    s.posStrategyInTrip = numField(res, 'strategy');
  });
  await r('Read Trip End Timeout Error', MKBGInterface.read_motion_mode_trip_end_timeout, res => {
    s.tripEndTimeout = strField(res, 'time') || strField(res, 'timeout') || '30';
  });
  await r('Read Number Of Fix On End Error', MKBGInterface.read_motion_mode_number_of_fix_on_end, res => {
    s.numberOfFixOnEnd = strField(res, 'number') || '1';
  });
  await r('Read Report Interval On End Error', MKBGInterface.read_motion_mode_report_interval_on_end, res => {
    s.reportIntervalOnEnd = strField(res, 'interval') || '60';
  });
  await r('Read Pos-Strategy On End Error', MKBGInterface.read_motion_mode_pos_strategy_on_end, res => {
    s.posStrategyOnEnd = numField(res, 'strategy');
  });
  return s;
}

export async function configMotionMode(state: MotionModeState): Promise<void> {
  if (!validateMotionMode(state)) {
    throw new Error(DEVICE_SAVE_MSG);
  }
  const steps: Array<[string, () => Promise<void>]> = [
    ['Config Motion Mode Events Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configMotionModeEvents(
          {
            notifyEventOnStart: state.notifyEventOnStart,
            fixOnStart: state.fixOnStart,
            notifyEventInTrip: state.notifyEventInTrip,
            fixInTrip: state.fixInTrip,
            notifyEventOnEnd: state.notifyEventOnEnd,
            fixOnEnd: state.fixOnEnd,
          },
          s,
          f,
        ),
      )],
    ['Config Number Of Fix On Start Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configMotionModeNumberOfFixOnStart(
          parseInt(state.numberOfFixOnStart, 10),
          s,
          f,
        ),
      )],
    ['Config Pos-Strategy On Start Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configMotionModePosStrategyOnStart(
          state.posStrategyOnStart as PositioningStrategy,
          s,
          f,
        ),
      )],
    ['Config Report Interval In Trip Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configMotionModeReportIntervalInTrip(
          parseInt(state.reportIntervalInTrip, 10),
          s,
          f,
        ),
      )],
    ['Config Pos-Strategy In Trip Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configMotionModePosStrategyInTrip(
          state.posStrategyInTrip as PositioningStrategy,
          s,
          f,
        ),
      )],
    ['Config Trip End Timeout Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configMotionModeTripEndTimeout(
          parseInt(state.tripEndTimeout, 10),
          s,
          f,
        ),
      )],
    ['Config Number Of Fix On End Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configMotionModeNumberOfFixOnEnd(
          parseInt(state.numberOfFixOnEnd, 10),
          s,
          f,
        ),
      )],
    ['Config Report Interval On End Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configMotionModeReportIntervalOnEnd(
          parseInt(state.reportIntervalOnEnd, 10),
          s,
          f,
        ),
      )],
    ['Config Pos-Strategy On End Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configMotionModePosStrategyOnEnd(
          state.posStrategyOnEnd as PositioningStrategy,
          s,
          f,
        ),
      )],
  ];
  for (const [msg, fn] of steps) {
    await configRun(msg, fn);
  }
}


import MKBGInterface from '../sdk/MKBGInterface';
import MKBGInterfaceConfig from '../sdk/MKBGInterfaceConfig';
import {
  type GpsFixState,
  validateGpsFix,
  SAVE_VALIDATION_MSG_GPS,
} from './gpsFixModel';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  readStep,
  waitForBleIdle,
  waitForBleReady,
} from './bgApi';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (error: Error) => void,
) => void;

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v == null ? '' : String(v);
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return Number(v) === 1;
}

export async function readBgGpsFixSettings(): Promise<GpsFixState> {
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  await waitForBleIdle();
  const timeoutRes = await readStep('Read Coarse Timeout Error', () =>
    readPromise(MKBGInterface.read_gps_coarse_time as ReadFn),
  );
  const pdopRes = await readStep('Read PDOP Limit Error', () =>
    readPromise(MKBGInterface.read_gps_pdop_limit as ReadFn),
  );
  const budgetRes = await readStep('Read Time Budget Error', () =>
    readPromise(MKBGInterface.read_gps_time_budget as ReadFn),
  );
  const extremeRes = await readStep('Read Extreme mode Error', () =>
    readPromise(MKBGInterface.read_gps_extreme_mode_status as ReadFn),
  );
  return {
    timeout: strField(timeoutRes, 'time') || '60',
    pdop: strField(pdopRes, 'value') || '25',
    timeBudget: strField(budgetRes, 'time') || '0',
    extremeMode: boolField(extremeRes, 'extremeMode'),
  };
}

export async function configBgGpsFixSettings(state: GpsFixState): Promise<void> {
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  if (!validateGpsFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_GPS);
  }
  await waitForBleIdle();
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Coarse Timeout Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configGpsCoarseTime(parseInt(state.timeout, 10), s, f),
    ),
  );
  await run('Config PDOP Limit Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configGpsPDOPLimit(parseInt(state.pdop, 10), s, f),
    ),
  );
  await run('Config Time Budget Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configGpsTimeBudget(parseInt(state.timeBudget, 10), s, f),
    ),
  );
  await run('Config Extreme mode Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configGpsExtremeModeStatus(state.extremeMode, s, f),
    ),
  );
}

export {apiErrorMessage};

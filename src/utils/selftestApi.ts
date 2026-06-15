import MKBGInterface from '../sdk/MKBGInterface';
import {binaryByHex} from './BleHexUtils';
import {
  apiErrorMessage,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './bgApi';
import {type SelftestFormState} from './selftestModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

export type SelftestState = SelftestFormState;

async function readStep(
  msg: string,
  fn: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await fn();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

/** 对齐 MKBGSelftestModel readDataWithSucBlock */
export async function readSelftest(): Promise<SelftestState> {
  await ensureBle();

  const pcbaRes = await readStep('Read PCBA Status Error', () =>
    readPromise(MKBGInterface.read_pcba_status as ReadFn),
  );
  const selfRes = await readStep('Read Self Test Status Error', () =>
    readPromise(MKBGInterface.read_selftest_status as ReadFn),
  );

  const statusHex = strField(selfRes, 'status');
  const binary = binaryByHex(statusHex);
  const gps = binary.length > 7 ? binary.charAt(7) : '0';
  const acceData = binary.length > 6 ? binary.charAt(6) : '0';

  return {
    pcbaStatus: strField(pcbaRes, 'status'),
    gps,
    acceData,
  };
}

export function selftestStatusDisplay(
  gps: string,
  acceData: string,
): Record<number, string> {
  const gpsN = parseInt(gps, 10);
  const acceN = parseInt(acceData, 10);
  const out: Record<number, string> = {};
  if (gpsN === 0 && acceN === 0) {
    out[0] = '0';
  }
  if (gpsN === 1) {
    out[1] = '1';
  }
  if (acceN === 1) {
    out[2] = '2';
  }
  return out;
}

export function pcbaStatusDisplay(status: string): Record<number, string> {
  const n = parseInt(status, 10);
  const out: Record<number, string> = {};
  if (n === 0) {
    out[0] = '0';
  } else if (n === 1) {
    out[1] = '1';
  } else if (n === 2) {
    out[2] = '2';
  }
  return out;
}

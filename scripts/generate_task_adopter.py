#!/usr/bin/env python3
"""Generate MKBGTaskAdopter.ts from MKBGTaskAdopter.m"""
import re
from pathlib import Path

M_PATH = Path('/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGTaskAdopter.m')
OUT_PATH = Path(__file__).resolve().parent.parent / 'src/sdk/MKBGTaskAdopter.ts'

src = M_PATH.read_text()


def extract_method_body(signature_fragment: str) -> str:
    idx = src.find(signature_fragment)
    if idx < 0:
        raise ValueError(f'Method not found: {signature_fragment}')
    brace = src.find('{', idx)
    depth = 1
    i = brace + 1
    while i < len(src) and depth > 0:
        if src[i] == '{':
            depth += 1
        elif src[i] == '}':
            depth -= 1
        i += 1
    return src[brace + 1 : i - 1]


def convert_objc_body(body: str, use_result_dic: bool = True) -> str:
    b = body
    b = re.sub(r'mk_bg_taskOperationID operationID = mk_bg_defaultTaskOperationID;\s*', '', b)
    b = re.sub(r'NSDictionary \*resultDic = @\{\};\s*', '', b)
    b = re.sub(r'BOOL success = \[content isEqualToString:@"01"\];\s*', '', b)
    b = re.sub(
        r'return \[self dataParserGetDataSuccess:resultDic operationID:operationID\];\s*',
        '',
        b,
    )
    b = re.sub(
        r'return \[self dataParserGetDataSuccess:@\{@"success":@\((\w+)\)\} operationID:operationID\];\s*',
        '',
        b,
    )

    b = re.sub(r'operationID = (mk_bg_\w+);', r'operationID = TaskOperationID.\1;', b)
    b = re.sub(r'resultDic = ', 'result = ', b)

    # NSDictionary *x = [MKBGSDKDataAdopter ...]
    b = re.sub(
        r'NSDictionary \*indicatorSettings = \[MKBGSDKDataAdopter fetchIndicatorSettings:content\];',
        'const indicatorSettings = fetchIndicatorSettings(content);',
        b,
    )
    b = re.sub(r'NSArray \*(\w+) = \[MKBGSDKDataAdopter (\w+):content\];', r'const \1 = \2(content);', b)
    b = re.sub(
        r'NSString \*relationship = \[MKBGSDKDataAdopter parseOtherRelationship:content\];',
        'const relationship = parseOtherRelationship(content);',
        b,
    )
    b = re.sub(
        r'NSArray \*conditionList = \[MKBGSDKDataAdopter parseOtherFilterConditionList:content\];',
        'const conditionList = parseOtherFilterConditionList(content);',
        b,
    )
    b = re.sub(
        r'NSString \*txPower = \[MKBGSDKDataAdopter fetchTxPowerValueString:content\];',
        'const txPower = fetchTxPowerValueString(content);',
        b,
    )

    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalStringWithHex:content range:NSMakeRange\((\d+), content\.length\)\]',
        r'getDecimalStringWithHex(content, \1, content.length)',
        b,
    )
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalStringWithHex:content range:NSMakeRange\((\d+), (\d+)\)\]',
        r'getDecimalStringWithHex(content, \1, \2)',
        b,
    )
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalStringWithHex:readString range:NSMakeRange\((\d+), (\d+)\)\]',
        r'getDecimalStringWithHex(readString, \1, \2)',
        b,
    )
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalWithHex:readString range:NSMakeRange\((\d+), (\d+)\)\]',
        r'getDecimalWithHex(readString, \1, \2)',
        b,
    )
    b = re.sub(r'\[MKBLEBaseSDKAdopter signedHexTurnString:content\]', 'signedHexTurnString(content)', b)
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter signedHexTurnString:\[content substringWithRange:NSMakeRange\((\d+), (\d+)\)\]\]',
        r'signedHexTurnString(hexSubstring(content, \1, \2))',
        b,
    )
    b = re.sub(r'\[MKBLEBaseSDKAdopter binaryByhex:content\]', 'binaryByHex(content)', b)
    b = re.sub(
        r'NSString \*binary = binaryByHex\(content\);',
        'const binary = binaryByHex(content);',
        b,
    )
    b = re.sub(
        r'NSString \*temperature = \[NSString stringWithFormat:@"%ld",\(long\)\[\[MKBLEBaseSDKAdopter signedHexTurnString:\[content substringWithRange:NSMakeRange\(0, content\.length\)\]\] integerValue\]\];',
        'const temperature = String(parseInt(signedHexTurnString(content), 10) || 0);',
        b,
    )
    b = re.sub(
        r'NSString \*measuredPower = \[NSString stringWithFormat:@"%ld",\(long\)\[\[MKBLEBaseSDKAdopter signedHexTurnString:\[content substringWithRange:NSMakeRange\(0, content\.length\)\]\] integerValue\]\];',
        'const measuredPower = String(parseInt(signedHexTurnString(content), 10) || 0);',
        b,
    )
    b = re.sub(
        r'if \((\w+)\.length == 1\) \{\s*\1 = \[@"0" stringByAppendingString:\1\];\s*\}',
        r"if (\1.length === 1) { \1 = '0' + \1; }",
        b,
        flags=re.S,
    )
    for field in ('year', 'month', 'day', 'hour', 'minute', 'second'):
        b = b.replace(f'NSString *{field} = ', f'let {field} = ')

    b = re.sub(
        r'\[(\w+) substringWithRange:NSMakeRange\((\d+), (\w+)\.length - (\d+)\)\]',
        r'hexSubstring(\1, \2, \3.length - \4)',
        b,
    )
    b = re.sub(
        r'\[(\w+) substringWithRange:NSMakeRange\((\d+), (\d+)\)\]',
        r'hexSubstring(\1, \2, \3)',
        b,
    )
    b = re.sub(
        r'\[readString substringWithRange:NSMakeRange\((\d+), (\d+)\)\]',
        r'readString.substring(\1, \1 + \2)',
        b,
    )

    if 'NSString *macAddress' in b:
        b = b.replace(
            'NSString *macAddress = [NSString stringWithFormat:@"%@:%@:%@:%@:%@:%@",[content substringWithRange:NSMakeRange(0, 2)],[content substringWithRange:NSMakeRange(2, 2)],[content substringWithRange:NSMakeRange(4, 2)],[content substringWithRange:NSMakeRange(6, 2)],[content substringWithRange:NSMakeRange(8, 2)],[content substringWithRange:NSMakeRange(10, 2)]];',
            'const macAddress = `${hexSubstring(content, 0, 2)}:${hexSubstring(content, 2, 2)}:${hexSubstring(content, 4, 2)}:${hexSubstring(content, 6, 2)}:${hexSubstring(content, 8, 2)}:${hexSubstring(content, 10, 2)}`;',
        )
    b = re.sub(r'\[macAddress uppercaseString\]', 'macAddress.toUpperCase()', b)

    b = b.replace(
        'NSString *temperature = [NSString stringWithFormat:@"%@",[MKBLEBaseSDKAdopter signedHexTurnString:content]];',
        'const temperature = `${signedHexTurnString(content)}`;',
    )
    b = b.replace(
        'NSString *min = [NSString stringWithFormat:@"%@",[MKBLEBaseSDKAdopter signedHexTurnString:[content substringWithRange:NSMakeRange(0, 2)]]];',
        'const min = `${signedHexTurnString(hexSubstring(content, 0, 2))}`;',
    )
    b = b.replace(
        'NSString *max = [NSString stringWithFormat:@"%@",[MKBLEBaseSDKAdopter signedHexTurnString:[content substringWithRange:NSMakeRange(2, 2)]]];',
        'const max = `${signedHexTurnString(hexSubstring(content, 2, 2))}`;',
    )
    b = b.replace(
        '@"rssi":[NSString stringWithFormat:@"%ld",(long)[[MKBLEBaseSDKAdopter signedHexTurnString:content] integerValue]],',
        'rssi: String(parseInt(signedHexTurnString(content), 10) || 0),',
    )

    b = re.sub(r'BOOL (\w+) = \[content isEqualToString:@"01"\];', r"const \1 = content === '01';", b)
    b = re.sub(r'BOOL (\w+) = \(\[content isEqualToString:@"01"\]\);', r"const \1 = content === '01';", b)
    b = re.sub(r'BOOL need = \(\[content isEqualToString:@"01"\]\);', "const need = content === '01';", b)
    b = re.sub(
        r'BOOL (\w+) = \(\[\[content substringWithRange:NSMakeRange\((\d+), (\d+)\)\] isEqualToString:@"01"\]\);',
        r"const \1 = hexSubstring(content, \2, \3) === '01';",
        b,
    )

    b = re.sub(
        r'BOOL (\w+) = \(\[\[binary substringWithRange:NSMakeRange\((\d+), 1\)\] isEqualToString:@"1"\]\);',
        r"const \1 = binary.charAt(\2) === '1';",
        b,
    )

    b = re.sub(
        r'const prompt = hexSubstring\(binary, (\d+), (\d+)\);',
        r'const prompt = binary.charAt(\1);',
        b,
    )
    b = re.sub(r'\[(\w+) integerValue\]', r'parseInt(\1, 10)', b)
    b = re.sub(r'\[(\w+) substringFromIndex:(\d+)\]', r'\1.substring(\2)', b)
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalWithHex:(\w+) range:NSMakeRange\((\w+) \+ (\d+), (\w+) \* 2\)\]',
        r'getDecimalWithHex(\1, \2 + \3, \4 * 2)',
        b,
    )
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalWithHex:(\w+) range:NSMakeRange\((\w+), (\d+)\)\]',
        r'getDecimalWithHex(\1, \2, \3)',
        b,
    )
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalStringWithHex:(\w+) range:NSMakeRange\((\w+), (\d+)\)\]',
        r'getDecimalStringWithHex(\1, \2, \3)',
        b,
    )
    b = re.sub(
        r'NSNumber \*(\w+) = \[MKBLEBaseSDKAdopter signedHexTurnString:content\];',
        r'const \1 = signedHexTurnString(content);',
        b,
    )
    b = re.sub(
        r'const txPower = \[self fetchTxPower:content\];',
        'const txPower = fetchTxPowerValueString(content);',
        b,
    )
    b = re.sub(
        r'(\w+) = \[\[NSString alloc\] initWithData:\[data subdataWithRange:NSMakeRange\(5, data\.length - 5\)\] encoding:NSUTF8StringEncoding\];',
        r'\1 = utf8StringFromData(data, 5);',
        b,
    )
    b = re.sub(
        r'if \(!isValidStr\((\w+)\)\) \{\s*\1 = \'\';\s*\}',
        r"if (!isValidStr(\1)) { \1 = ''; }",
        b,
        flags=re.S,
    )
    b = re.sub(
        r'NSMutableArray \*filterList = \[NSMutableArray array\];\s*if \(\[rule integerValue\] > 0\) \{[\s\S]*?\}\s*',
        'const filterList = parseInt(rule, 10) > 0 ? parseBleFilterRawDataList(content) : [];\n        ',
        b,
    )
    b = re.sub(
        r'const uuid = \'\';\s*NSMutableArray \*array = \[NSMutableArray arrayWithObjects:[\s\S]*?for \(NSString \*string in array\) \{[\s\S]*?\}\s*',
        'const uuid = formatBeaconUuidFromHex(content);\n        ',
        b,
    )

    b = re.sub(r'NSString \*(\w+) = ', r'const \1 = ', b)

    b = re.sub(
        r'NSData \*passwordData = \[data subdataWithRange:NSMakeRange\(4, data\.length - 4\)\];\s*NSString \*password = \[\[NSString alloc\] initWithData:passwordData encoding:NSUTF8StringEncoding\];',
        'const password = utf8StringFromData(data, 4);',
        b,
    )
    b = re.sub(
        r'NSData \*nameData = \[data subdataWithRange:NSMakeRange\(5, data\.length - 5\)\];\s*NSString \*deviceName = \[\[NSString alloc\] initWithData:nameData encoding:NSUTF8StringEncoding\];',
        'const deviceName = utf8StringFromData(data, 5);',
        b,
    )
    b = re.sub(
        r'NSString \*url = @"";\s*if \(content\.length > 0\) \{\s*NSData \*urlData = \[data subdataWithRange:NSMakeRange\(5, data\.length - 5\)\];\s*url = \[\[NSString alloc\] initWithData:urlData encoding:NSUTF8StringEncoding\];\s*\}',
        "let url = '';\n        if (content.length > 0) {\n          url = utf8StringFromData(data, 5);\n        }",
        b,
        flags=re.S,
    )

    b = re.sub(r'@\{', '{', b)
    b = re.sub(r'@\((\w+)\)', r'\1', b)
    b = re.sub(r'@""', "''", b)
    b = re.sub(r'@\[\]', '[]', b)
    b = re.sub(r'\(MKValidStr\((\w+)\) \? \1 : ""\)', r'(isValidStr(\1) ? \1 : \'\')', b)
    b = re.sub(r'\(MKValidArray\((\w+)\) \? \1 : \[\]\)', r'(isValidArray(\1) ? \1 : [])', b)

    b = re.sub(r'if \(\[cmd isEqualToString:@"([^"]+)"\]\)', r"if (cmd === '\1')", b)
    b = re.sub(r'\}else if \(\[cmd isEqualToString:@"([^"]+)"\]\)', r"} else if (cmd === '\1')", b)

    # inline dict values still using bracket syntax
    b = re.sub(r'@"(\w+)":', r'\1:', b)

    # cleanup leftover MKBLE in dict literals
    b = re.sub(
        r':\[MKBLEBaseSDKAdopter getDecimalStringWithHex:content range:NSMakeRange\((\d+), content\.length\)\]',
        r': getDecimalStringWithHex(content, \1, content.length)',
        b,
    )
    b = re.sub(
        r':\[MKBLEBaseSDKAdopter getDecimalStringWithHex:content range:NSMakeRange\((\d+), (\d+)\)\]',
        r': getDecimalStringWithHex(content, \1, \2)',
        b,
    )
    b = re.sub(r':\[MKBLEBaseSDKAdopter signedHexTurnString:content\]', ': signedHexTurnString(content)', b)

    b = re.sub(
        r'NSInteger (\w+) = \[MKBLEBaseSDKAdopter getDecimalWithHex:content range:NSMakeRange\(0, content\.length\)\];',
        r'const \1 = getDecimalWithHex(content, 0, content.length);',
        b,
    )
    b = re.sub(r'const (\w+) = @"(\d+)";', r"let \1 = '\2';", b)
    b = re.sub(r'(\w+) = @"(\d+)";', r"\1 = '\2';", b)
    b = re.sub(r'(\w+):\[NSString stringWithFormat:@"%ld",(\w+)\]', r'\1: String(\2)', b)
    b = re.sub(r'(\w+):\[NSString stringWithFormat:@"%@",(\w+)\]', r'\1: String(\2)', b)
    b = re.sub(
        r'const macAddress = \[NSString stringWithFormat:@"%@:%@:%@:%@:%@:%@",hexSubstring\(content, 0, 2\),hexSubstring\(content, 2, 2\),hexSubstring\(content, 4, 2\),hexSubstring\(content, 6, 2\),hexSubstring\(content, 8, 2\),hexSubstring\(content, 10, 2\)\];',
        'const macAddress = `${hexSubstring(content, 0, 2)}:${hexSubstring(content, 2, 2)}:${hexSubstring(content, 4, 2)}:${hexSubstring(content, 6, 2)}:${hexSubstring(content, 8, 2)}:${hexSubstring(content, 10, 2)}`;',
        b,
    )
    b = re.sub(
        r'NSData \*(\w+) = \[data subdataWithRange:NSMakeRange\(4, data\.length - 4\)\];\s*const (\w+) = \[\[NSString alloc\] initWithData:\1 encoding:NSUTF8StringEncoding\];',
        r'const \2 = utf8StringFromData(data, 4);',
        b,
    )
    b = re.sub(r'MKValidStr\((\w+)\)', r'isValidStr(\1)', b)
    b = re.sub(
        r'BOOL (\w+) = \(\[content isEqualToString:@"([^"]+)"\]\);',
        r"const \1 = content === '\2';",
        b,
    )
    b = re.sub(
        r'BOOL (\w+) = \(\[hexSubstring\(content, (\d+), (\d+)\) isEqualToString:@"([^"]+)"\]\);',
        r"const \1 = hexSubstring(content, \2, \3) === '\4';",
        b,
    )
    b = re.sub(
        r'const binaryHex = \[MKBLEBaseSDKAdopter binaryByhex:\[content substringWithRange:NSMakeRange\(0, content\.length\)\]\];',
        'const binaryHex = binaryByHex(content);',
        b,
    )
    b = re.sub(
        r'BOOL (\w+) = \[\[binaryHex substringWithRange:NSMakeRange\((\d+), 1\)\] isEqualToString:@"1"\];',
        r"const \1 = binaryHex.charAt(\2) === '1';",
        b,
    )
    b = re.sub(
        r'rssi:\[NSString stringWithFormat:@"%ld",\(long\)\[signedHexTurnString\(content\) integerValue\]\]',
        'rssi: String(parseInt(signedHexTurnString(content), 10) || 0)',
        b,
    )
    b = re.sub(
        r'NSNumber \*(\w+) = signedHexTurnString\(hexSubstring\(content, (\d+), (\d+)\)\);',
        r'const \1 = signedHexTurnString(hexSubstring(content, \2, \3));',
        b,
    )
    b = re.sub(
        r'const url = \'\';\s*if \(content\.length > 0\) \{\s*const url = utf8StringFromData\(data, 4\);\s*\}',
        "let url = '';\n          if (content.length > 0) {\n              url = utf8StringFromData(data, 4);\n          }",
        b,
    )

    b = finalize_converted_body(b)

    return b


def replace_objc_block(text: str, start_marker: str, replacement: str) -> str:
    idx = text.find(start_marker)
    if idx < 0:
        return text
    brace = text.find('{', idx)
    if brace < 0:
        return text
    depth = 1
    i = brace + 1
    while i < len(text) and depth > 0:
        if text[i] == '{':
            depth += 1
        elif text[i] == '}':
            depth -= 1
        i += 1
    return text[:idx] + replacement + text[i:]


def replace_filter_list_block(text: str) -> str:
    marker = 'NSMutableArray *filterList = [NSMutableArray array];'
    idx = text.find(marker)
    if idx < 0:
        return text
    if_idx = text.find('if (', idx)
    brace = text.find('{', if_idx)
    if brace < 0:
        return text
    depth = 1
    i = brace + 1
    while i < len(text) and depth > 0:
        if text[i] == '{':
            depth += 1
        elif text[i] == '}':
            depth -= 1
        i += 1
    replacement = (
        'const filterList = parseInt(rule, 10) > 0 ? '
        'parseBleFilterRawDataList(content) : [];'
    )
    return text[:idx] + replacement + text[i:]


def finalize_converted_body(b: str) -> str:
    b = re.sub(
        r'NSNumber \*(\w+) = signedHexTurnString\(content\);',
        r'const \1 = signedHexTurnString(content);',
        b,
    )
    b = re.sub(
        r"const (deviceName|macAddress|majorLow|majorHigh|minorLow|minorHigh) = '';",
        r"let \1 = '';",
        b,
    )
    b = re.sub(
        r'BOOL (\w+) = \[hexSubstring\((\w+), (\d+), 1\) isEqualToString:@"1"\];',
        r"const \1 = \2.charAt(\3) === '1';",
        b,
    )
    b = re.sub(
        r'const index0Data = \[content substringWithRange:NSMakeRange\((\w+) \+ (\d+), (\w+) \* 2\)\];',
        r'const index0Data = hexSubstring(content, \1 + \2, \3 * 2);',
        b,
    )
    b = re.sub(
        r'hexSubstring\(content, 16,4\)',
        'hexSubstring(content, 16, 4)',
        b,
    )
    b = re.sub(
        r'\[content substringWithRange:NSMakeRange\(16,4\)\]',
        'hexSubstring(content, 16, 4)',
        b,
    )
    b = re.sub(
        r'const txPower = \[self fetchTxPower:content\];',
        'const txPower = fetchTxPowerValueString(content);',
        b,
    )
    b = re.sub(
        r'const uuid = \'\';\s*if \(parseInt\(rule, 10\) > 0 && content\.length > 2\) \{\s*uuid = hexSubstring\(content, 2, content\.length - 2\);\s*\}',
        "let uuid = '';\n          if (parseInt(rule, 10) > 0 && content.length > 2) {\n              uuid = hexSubstring(content, 2, content.length - 2);\n          }",
        b,
        flags=re.S,
    )
    while 'NSMutableArray *filterList = [NSMutableArray array];' in b:
        b = replace_filter_list_block(b)
    b = re.sub(
        r"const uuid = '';\s*NSMutableArray \*array = \[NSMutableArray arrayWithObjects:[\s\S]*?for \(NSString \*string in array\) \{[\s\S]*?\}\s*",
        'const uuid = formatBeaconUuidFromHex(content);\n        ',
        b,
    )
    if 'NSMutableArray *array = [NSMutableArray arrayWithObjects:' in b:
        b = re.sub(
            r"const uuid = '';\s*NSMutableArray \*array = \[NSMutableArray arrayWithObjects:[\s\S]*?result = \{uuid:uuid\};",
            'const uuid = formatBeaconUuidFromHex(content);\n          result = {uuid:uuid};',
            b,
        )
    b = re.sub(r'Dictionary \*index0Dic = ', 'const index0Dic = ', b)
    b = re.sub(r'\[filterList addObject:index0Dic\];', 'filterList.push(index0Dic);', b)
    return b


read_body = extract_method_body('parseCustomReadData:(NSString *)content cmd:(NSString *)cmd data:(NSData *)data')
config_body = extract_method_body('parseCustomConfigData:(NSString *)content cmd:(NSString *)cmd')

read_ts = convert_objc_body(read_body)
config_ts = convert_objc_body(config_body, use_result_dic=False)

header = '''/**
 * MKBGTaskAdopter — TypeScript port of MKBGTaskAdopter.m
 */

import {
  hexStringFromData,
  getDecimalWithHex,
  getDecimalStringWithHex,
  signedHexTurnString,
} from '../utils/BleHexUtils';
import {TaskOperationID} from './TaskOperationID';
import {
  fetchIndicatorSettings,
  fetchTxPowerValueString,
  parseFilterMacList,
  parseTimingModeReportingTimePoint,
  parseOtherRelationship,
  parseOtherFilterConditionList,
} from './MKBGSDKDataAdopter';

export type TaskParseResult =
  | {operationID: TaskOperationID; result: Record<string, unknown>}
  | {};

function normalizeUuid(uuid: string): string {
  const n = uuid.replace(/-/g, '').toUpperCase();
  return n.length >= 8 ? n.substring(4, 8) : n;
}

function hexSubstring(hex: string, start: number, length: number): string {
  return hex.substring(start, start + length);
}

function utf8StringFromData(data: Uint8Array, start: number): string {
  try {
    const slice = data.subarray(start);
    let raw = '';
    for (let i = 0; i < slice.length; i++) {
      raw += String.fromCharCode(slice[i]);
    }
    try {
      return decodeURIComponent(escape(raw));
    } catch {
      return raw;
    }
  } catch {
    return '';
  }
}

function isValidStr(value: string | null | undefined): boolean {
  return typeof value === 'string' && value !== '';
}

function isValidArray(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

const HEX_BINARY_MAP: Record<string, string> = {
  '0': '0000', '1': '0001', '2': '0010', '3': '0011', '4': '0100', '5': '0101',
  '6': '0110', '7': '0111', '8': '1000', '9': '1001', A: '1010', a: '1010',
  B: '1011', b: '1011', C: '1100', c: '1100', D: '1101', d: '1101',
  E: '1110', e: '1110', F: '1111', f: '1111',
};

function binaryByHex(hex: string): string {
  if (!isValidStr(hex) || !/^[0-9A-Fa-f]+$/.test(hex)) {
    return '';
  }
  let normalized = hex;
  if (normalized.length % 2 !== 0) {
    normalized = '0'.repeat(2 - (normalized.length % 2)) + normalized;
  }
  let binaryString = '';
  for (let i = 0; i < normalized.length; i++) {
    binaryString += HEX_BINARY_MAP[normalized[i]] ?? '';
  }
  return binaryString;
}

function parseBleFilterRawDataList(content: string): Record<string, unknown>[] {
  const filterList: Record<string, unknown>[] = [];
  let subIndex = 2;
  for (let i = 0; i < 5; i += 1) {
    const index0Len = getDecimalWithHex(content, subIndex, 2);
    const index0Data = hexSubstring(content, subIndex + 2, index0Len * 2);
    filterList.push({
      dataType: hexSubstring(index0Data, 0, 2),
      minIndex: getDecimalStringWithHex(index0Data, 2, 2),
      maxIndex: getDecimalStringWithHex(index0Data, 4, 2),
      rawData: index0Data.substring(6),
      index: i,
    });
    subIndex += index0Data.length + 2;
    if (subIndex >= content.length) {
      break;
    }
  }
  return filterList;
}

function formatBeaconUuidFromHex(content: string): string {
  return [
    hexSubstring(content, 0, 8),
    hexSubstring(content, 8, 4),
    hexSubstring(content, 12, 4),
    hexSubstring(content, 16, 4),
    hexSubstring(content, 20, 12),
  ].join('-');
}

function dataParserGetDataSuccess(
  returnData: Record<string, unknown> | null | undefined,
  operationID: TaskOperationID,
): TaskParseResult {
  if (!returnData) {
    return {};
  }
  return {operationID, result: returnData};
}

function parseCustomData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  if (readString.substring(0, 2) !== 'ed') {
    return {};
  }
  const dataLen = getDecimalWithHex(readString, 6, 2);
  const frameLen = dataLen + 4;
  if (readData.length < frameLen) {
    return {};
  }
  const frame = readData.subarray(0, frameLen);
  const frameHex = hexStringFromData(frame);
  const flag = frameHex.substring(2, 4);
  const cmd = frameHex.substring(4, 6);
  let content = '';
  if (dataLen > 0) {
    content = frameHex.substring(8, 8 + dataLen * 2);
  }
  if (flag === '00') {
    return parseCustomReadData(content, cmd, frame);
  }
  if (flag === '01') {
    return parseCustomConfigData(content, cmd);
  }
  return {};
}

function parseCustomReadData(
  content: string,
  cmd: string,
  data: Uint8Array,
): TaskParseResult {
  let operationID = TaskOperationID.mk_bg_defaultTaskOperationID;
  let result: Record<string, unknown> = {};
'''

read_footer = '''
  return dataParserGetDataSuccess(result, operationID);
}

function parseCustomConfigData(content: string, cmd: string): TaskParseResult {
  let operationID = TaskOperationID.mk_bg_defaultTaskOperationID;
  const success = content === '01';
'''

config_footer = '''
  return dataParserGetDataSuccess({success}, operationID);
}

export function parseReadDataWithCharacteristic(
  uuid: string,
  data: Uint8Array,
): TaskParseResult {
  const normalized = normalizeUuid(uuid);
  if (normalized === '2A24') {
    const modeID = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {modeID},
      TaskOperationID.mk_bg_taskReadDeviceModelOperation,
    );
  }
  if (normalized === '2A26') {
    const firmware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {firmware},
      TaskOperationID.mk_bg_taskReadFirmwareOperation,
    );
  }
  if (normalized === '2A27') {
    const hardware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {hardware},
      TaskOperationID.mk_bg_taskReadHardwareOperation,
    );
  }
  if (normalized === '2A28') {
    const software = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {software},
      TaskOperationID.mk_bg_taskReadSoftwareOperation,
    );
  }
  if (normalized === '2A29') {
    const manufacturer = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {manufacturer},
      TaskOperationID.mk_bg_taskReadManufacturerOperation,
    );
  }
  if (normalized === 'AA00') {
    const hexContent = hexStringFromData(data);
    let state = '';
    if (hexContent.length >= 10 && hexContent.startsWith('ed01')) {
      state = hexContent.substring(8, 10);
    }
    return dataParserGetDataSuccess(
      {state},
      TaskOperationID.mk_bg_connectPasswordOperation,
    );
  }
  if (normalized === 'AA02') {
    return parseCustomData(data);
  }
  return {};
}

export function parseWriteDataWithCharacteristic(
  _uuid: string,
  _data: Uint8Array,
): TaskParseResult {
  return {};
}
'''

# indent converted bodies
def indent_block(block: str, spaces: int = 2) -> str:
    lines = []
    for line in block.splitlines():
        if line.strip():
            lines.append(' ' * spaces + line)
        else:
            lines.append('')
    return '\n'.join(lines)

output = (
    header
    + indent_block(read_ts)
    + read_footer
    + indent_block(config_ts)
    + config_footer
)

OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
OUT_PATH.write_text(output)
print(f'Wrote {OUT_PATH} ({len(output)} bytes, {output.count(chr(10))} lines)')
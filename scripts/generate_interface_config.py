#!/usr/bin/env python3
"""Generate MKBGInterfaceConfig.ts from MKBGInterface+MKBGConfig.m / .h"""
from __future__ import annotations

import re
from pathlib import Path

M_PATH = Path(
    '/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGInterface+MKBGConfig.m'
)
H_PATH = Path(
    '/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGInterface+MKBGConfig.h'
)
OUT = Path(__file__).resolve().parent.parent / 'src/sdk/MKBGInterfaceConfig.ts'
SUPPORT_PATH = Path(__file__).resolve().parent.parent / 'src/sdk/MKBGConfigSupport.ts'

ENUM_TYPE_MAP: dict[str, str] = {
    'mk_bg_deviceMode': 'DeviceMode',
    'mk_bg_repoweredDefaultMode': 'RepoweredDefaultMode',
    'mk_bg_lowPowerPrompt': 'LowPowerPrompt',
    'mk_bg_v2LowPowerPrompt': 'V2LowPowerPrompt',
    'mk_bg_positioningStrategy': 'PositioningStrategy',
    'mk_bg_OnOffMethod': 'OnOffMethod',
    'mk_bg_BLELogicalRelationship': 'BLELogicalRelationship',
    'mk_bg_filterRulesType': 'FilterRulesType',
    'mk_bg_filterRules': 'FilterRules',
    'mk_bg_gpsFixMode': 'GpsFixMode',
    'mk_bg_gpsMode': 'GpsMode',
    'mk_bg_loraWanRegion': 'LoRaWanRegion',
    'mk_bg_loraWanModem': 'LoRaWanModem',
    'mk_bg_loraWanMessageType': 'LoRaWanMessageType',
    'mk_bg_txPower': 'TxPower',
    'mk_bg_PHYMode': 'PHYMode',
}

PROTOCOL_TYPE_MAP: dict[str, str] = {
    'mk_bg_indicatorSettingsProtocol': 'IndicatorSettings',
    'mk_bg_motionModeEventsProtocol': 'MotionModeEvents',
    'mk_bg_timingModeReportingTimePointProtocol': 'TimingModeTimePoint',
    'mk_bg_BLEFilterRawDataProtocol': 'BLEFilterRawData',
}

OBJC_TYPE_MAP: dict[str, str] = {
    'NSInteger': 'number',
    'long long': 'number',
    'unsigned long': 'number',
    'BOOL': 'boolean',
    'NSString *': 'string',
    'NSString * _Nonnull': 'string',
    'NSString * _Nullable': 'string',
}

ENUM_LITERAL_MAP: dict[str, str] = {
    'mk_bg_BLELogicalRelationshipAND': 'BLELogicalRelationship.AND',
    'mk_bg_filterRulesClassAType': 'FilterRulesType.ClassA',
    'mk_bg_filterRulesClassBType': 'FilterRulesType.ClassB',
    'mk_bg_filterRules_off': 'FilterRules.Off',
    'mk_bg_filterRules_forward': 'FilterRules.Forward',
    'mk_bg_filterRules_reverse': 'FilterRules.Reverse',
    'mk_bg_repoweredDefaultMode_revertToLastMode': 'RepoweredDefaultMode.RevertToLastMode',
    'mk_bg_lowPowerPrompt_fivePercent': 'LowPowerPrompt.FivePercent',
    'mk_bg_lowPowerPrompt_tenPercent': 'LowPowerPrompt.TenPercent',
    'mk_bg_loraWanModemABP': 'LoRaWanModem.ABP',
    'mk_bg_loraWanModemOTAA': 'LoRaWanModem.OTAA',
    'mk_bg_loraWanUnconfirmMessage': 'LoRaWanMessageType.Unconfirm',
    'mk_bg_loraWanConfirmMessage': 'LoRaWanMessageType.Confirm',
}

ADOPTER_FUNCS = {
    'fetchDeviceModeValue',
    'fetchPositioningStrategyCommand',
    'fetchTimingModeReportingTimePoint',
    'fetchOnOffMethodString',
    'fetchGpsFixModeValue',
    'fetchGpsModeValue',
    'fetchTxPower',
    'fetchPHYTypeString',
    'lorawanRegionString',
    'isConfirmRawFilterProtocol',
}

BLE_UTILS = {
    'fetchHexValue',
    'getHexByBinary',
    'hexStringFromSignedNumber',
    'checkHexCharacter',
}

SUPPORT_FUNCS = {'configData', 'paramsError', 'passwordToHex', 'configBool'}


def snake(name: str) -> str:
    s = re.sub(r'([a-z0-9])([A-Z])', r'\1_\2', name)
    s = re.sub(r'([A-Z]+)([A-Z][a-z])', r'\1_\2', s)
    return s.lower()


def pascal_from_camel(name: str) -> str:
    if not name:
        return name
    return name[0].upper() + name[1:]


def ts_fn_name(objc_name: str) -> str:
    name = objc_name
    if name.endswith('WithSucBlock'):
        name = name[: -len('WithSucBlock')]
    return name[0].lower() + name[1:] if name else name


def extract_method_bodies(m_src: str) -> dict[str, str]:
    bodies: dict[str, str] = {}
    for m in re.finditer(r'\+ \(void\)bg_(\w+)', m_src):
        key = m.group(1)
        if key == 'configDataWithTaskID':
            continue
        brace = m_src.find('{', m.end())
        if brace < 0:
            continue
        depth = 0
        for i in range(brace, len(m_src)):
            ch = m_src[i]
            if ch == '{':
                depth += 1
            elif ch == '}':
                depth -= 1
                if depth == 0:
                    bodies[key] = m_src[brace + 1 : i]
                    break
    return bodies


def parse_header_signatures(h_src: str) -> dict[str, list[tuple[str, str]]]:
    sigs: dict[str, list[tuple[str, str]]] = {}
    chunks = re.split(r'\+ \(void\)bg_', h_src)
    for chunk in chunks[1:]:
        end = chunk.find(';')
        if end < 0:
            continue
        block = chunk[:end]
        name_m = re.match(r'(\w+)', block)
        if not name_m:
            continue
        key = name_m.group(1)
        params: list[tuple[str, str]] = []
        for pm in re.finditer(r'(\w+)\s*:\s*\(([^)]+)\)(\w+)', block):
            ptype = pm.group(2).strip()
            pname = pm.group(3).strip()
            if pname in ('sucBlock', 'failedBlock'):
                continue
            params.append((pname, ptype))
        sigs[key] = params
    return sigs


def objc_type_to_ts(ptype: str) -> str:
    ptype = re.sub(r'\s+', ' ', ptype.strip())
    if ptype in OBJC_TYPE_MAP:
        return OBJC_TYPE_MAP[ptype]
    if ptype in ENUM_TYPE_MAP:
        return ENUM_TYPE_MAP[ptype]
    proto = re.match(r'id\s*<\s*(\w+)\s*>', ptype)
    if proto:
        return PROTOCOL_TYPE_MAP.get(proto.group(1), 'unknown')
    arr = re.match(r'NSArray\s*<\s*([^>]+)\s*>\s*\*', ptype)
    if arr:
        inner = arr.group(1).strip()
        if inner in PROTOCOL_TYPE_MAP:
            return f'{PROTOCOL_TYPE_MAP[inner]}[]'
        if inner in ENUM_TYPE_MAP:
            return f'{ENUM_TYPE_MAP[inner]}[]'
    return 'unknown'


def convert_enum_literal(token: str) -> str:
    if token in ENUM_LITERAL_MAP:
        return ENUM_LITERAL_MAP[token]
    for prefix, enum_name in ENUM_TYPE_MAP.items():
        needle = prefix + '_'
        if token.startswith(needle):
            suffix = token[len(needle) :]
            parts = re.findall(r'[A-Za-z][a-z0-9]*', suffix)
            if not parts and suffix:
                parts = [suffix]
            member = ''.join(pascal_from_camel(p) for p in parts)
            return f'{enum_name}.{member}'
    if token.startswith('mk_bg_task'):
        return f'TaskOperationID.{token}'
    return token


def convert_string_with_format(expr: str) -> str:
    inner = expr.strip()
    m = re.match(r'\[NSString stringWithFormat:(.+)\]$', inner, re.DOTALL)
    if not m:
        return expr
    payload = m.group(1).strip()
    comma = payload.find(',')
    if comma < 0:
        return expr
    fmt_raw = payload[:comma].strip()
    if fmt_raw.startswith('@"') and fmt_raw.endswith('"'):
        fmt = fmt_raw[2:-1]
    else:
        fmt = fmt_raw.strip("'")
    args = split_objc_args(payload[comma + 1 :])
    parts: list[str] = []
    arg_i = 0
    i = 0
    while i < len(fmt):
        if fmt[i] == '%' and i + 1 < len(fmt):
            if fmt.startswith('%1lx', i) or fmt.startswith('%lx', i):
                val = convert_expr(args[arg_i]) if arg_i < len(args) else ''
                parts.append(f'${{{val}.toString(16)}}')
                arg_i += 1
                i += 4 if fmt.startswith('%1lx', i) else 3
                continue
            if fmt[i : i + 2] == '%@':
                val = convert_expr(args[arg_i]) if arg_i < len(args) else ''
                if val.startswith("'") and val.endswith("'"):
                    parts.append(val[1:-1])
                else:
                    parts.append(f'${{{val}}}')
                arg_i += 1
                i += 2
                continue
            if fmt[i : i + 2] in ('%d', '%i'):
                val = convert_expr(args[arg_i]) if arg_i < len(args) else ''
                parts.append(f'${{{val}}}')
                arg_i += 1
                i += 2
                continue
        parts.append(fmt[i])
        i += 1
    return '`' + ''.join(parts) + '`'


def split_objc_args(s: str) -> list[str]:
    args: list[str] = []
    depth = 0
    cur: list[str] = []
    i = 0
    while i < len(s):
        ch = s[i]
        if ch == '[':
            depth += 1
        elif ch == ']':
            depth -= 1
        if ch == ',' and depth == 0:
            args.append(''.join(cur).strip())
            cur = []
            i += 1
            continue
        cur.append(ch)
        i += 1
    if cur:
        args.append(''.join(cur).strip())
    return args


def convert_expr(expr: str) -> str:
    expr = expr.strip()
    if expr.startswith('@'):
        return "'" + expr[2:-1] + "'" if expr.endswith('"') and expr.startswith('@"') else expr
    return expr


def convert_append_chain(expr: str) -> str:
    m = re.fullmatch(r'\[([^\]]+)\s+stringByAppendingString:([^\]]+)\]', expr.strip())
    if not m:
        return expr
    left = convert_append_chain(m.group(1).strip())
    right = convert_body_expr(m.group(2).strip())
    if left.startswith("'") and left.endswith("'") and right.startswith('`'):
        return '`' + left[1:-1] + right[2:-1] + '`'
    if left.startswith('`') and right.startswith('`'):
        return '`' + left[1:-1] + right[1:-1] + '`'
    if left.startswith("'") and right.startswith("'"):
        return '`' + left[1:-1] + right[1:-1] + '`'
    return f'`${{{left}}}${{{right}}}`'


def convert_body_expr(expr: str) -> str:
    expr = expr.strip()
    if expr.startswith('[NSString stringWithFormat:'):
        return convert_string_with_format(expr)
    if 'stringByAppendingString:' in expr:
        return convert_append_chain(expr)
    return expr


def convert_temp_string_loop(body: str) -> str:
    return re.sub(
        r'NSString \*tempString = @"";\s*'
        r'for \(NSInteger i = 0; i < (\w+)\.length; i \+\+\s*\) \{[\s\S]*?\}\s*',
        r'const tempString = passwordToHex(\1);\n    ',
        body,
    )


def convert_password_loop(body: str) -> str:
    pat = re.compile(
        r'NSString \*commandData = @"";\s*'
        r'for \(NSInteger i = 0; i < (\w+)\.length; i \+\+\s*\) \{[\s\S]*?\}\s*'
        r'NSString \*commandString = \[@"([^"]+)" stringByAppendingString:commandData\];',
        re.MULTILINE,
    )
    return pat.sub(
        r'const commandString = `\2${passwordToHex(\1)}`;',
        body,
    )


def convert_ascii_name_loop(body: str) -> str:
    pat = re.compile(
        r'NSString \*tempString = @"";\s*'
        r'for \(NSInteger i = 0; i < (\w+)\.length; i \+\+\s*\) \{[\s\S]*?\}\s*'
        r'NSString \*lenString = \[NSString stringWithFormat:@"%1lx",\(long\)(\w+)\.length\];[\s\S]*?'
        r'NSString \*commandString = \[NSString stringWithFormat:@"([^"]+)%@%@",lenString,tempString\];',
        re.MULTILINE,
    )

    def repl(m: re.Match[str]) -> str:
        prefix = m.group(3)
        var = m.group(1)
        return (
            f'let lenString = {var}.length.toString(16);\n'
            f'    if (lenString.length === 1) {{\n'
            f"      lenString = '0' + lenString;\n"
            f'    }}\n'
            f'    const commandString = `{prefix}${{lenString}}${{passwordToHex({var})}}`;'
        )

    return pat.sub(repl, body, count=1)


def apply_param_names(body: str, params: list[tuple[str, str]]) -> str:
    for pname, _ in sorted(params, key=lambda x: len(x[0]), reverse=True):
        sname = snake(pname)
        if sname != pname:
            body = re.sub(rf'\b{re.escape(pname)}\b', sname, body)
    return body


def fix_let_const(body: str) -> str:
    for var in set(re.findall(r'(?:const|let) (\w+) =', body)):
        reassigned = False
        for m in re.finditer(rf'\b{var}\s*=', body):
            prefix = body[max(0, m.start() - 6) : m.start()]
            if not prefix.endswith('const ') and not prefix.endswith('let '):
                reassigned = True
                break
        if reassigned:
            body = re.sub(rf'\bconst {var}\b', f'let {var}', body)
    return body


def cleanup_template_literals(body: str) -> str:
    body = re.sub(r"\$\{'([^']+)'\}", r'\1', body)
    body = re.sub(
        r'const (\w+) = \$\{([^}]+)\.toString\(16\)\};',
        r'const \1 = \2.toString(16);',
        body,
    )
    body = re.sub(
        r'let (\w+) = \$\{([^}]+)\.toString\(16\)\};',
        r'let \1 = \2.toString(16);',
        body,
    )
    return body


def convert_adopter_calls(body: str) -> str:
    body = re.sub(
        r'\[MKBLEBaseSDKAdopter fetchHexValue:([^\]]+?) byteLen:(\d+)\]',
        r'fetchHexValue(\1, \2)',
        body,
    )
    body = re.sub(
        r'\[MKBLEBaseSDKAdopter getHexByBinary:([^\]]+?)\]',
        r'getHexByBinary(\1)',
        body,
    )
    body = re.sub(
        r'\[MKBLEBaseSDKAdopter hexStringFromSignedNumber:([^\]]+?)\]',
        r'hexStringFromSignedNumber(\1)',
        body,
    )
    body = re.sub(
        r'\[MKBLEBaseSDKAdopter checkHexCharacter:([^\]]+?)\]',
        r'checkHexCharacter(\1)',
        body,
    )
    body = re.sub(
        r'\[MKBGSDKDataAdopter isConfirmRawFilterProtocol:([^\]]+?)\]',
        r'isConfirmRawFilterProtocol(\1)',
        body,
    )
    body = re.sub(
        r'\[MKBGSDKDataAdopter (\w+):([^\]]+?)\]',
        r'\1(\2)',
        body,
    )
    return body


def convert_body(body: str, params: list[tuple[str, str]] | None = None) -> str:
    body = re.sub(r'//.*', '', body)
    body = convert_password_loop(body)
    body = convert_temp_string_loop(body)
    body = convert_ascii_name_loop(body)
    body = convert_adopter_calls(body)

    def fmt_repl(m: re.Match[str]) -> str:
        return convert_string_with_format(m.group(0))

    body = re.sub(r'\[NSString stringWithFormat:[^\]]+\]', fmt_repl, body)

    body = re.sub(
        r'\[MKBLEBaseSDKAdopter operationParamsErrorBlock:failedBlock\];\s*return;',
        'paramsError(failed); return;',
        body,
    )
    body = re.sub(
        r'\[MKBLEBaseSDKAdopter operationParamsErrorBlock:failedBlock\];?',
        'paramsError(failed); return;',
        body,
    )
    body = re.sub(r'\breturn\s+;', 'return;', body)
    body = re.sub(r'!\[(\w+) isKindOfClass:NSString\.class\]', r"typeof \1 !== 'string'", body)
    body = re.sub(r'!MKValidStr\((\w+)\)', r'!\1', body)
    body = re.sub(r'!MKValidArray\((\w+)\)', r'!\1?.length', body)
    body = re.sub(r'(\w+)\.count\b', r'\1.length', body)
    body = re.sub(
        r'\[(\w+) stringByReplacingOccurrencesOfString:@":" withString:@""\];?\s*'
        r'\1 = \[\1 stringByReplacingOccurrencesOfString:@"-" withString:@""\];?',
        r"\1 = \1.replace(/:/g, '').replace(/-/g, '');",
        body,
    )
    body = re.sub(
        r'\[(\w+) stringByReplacingOccurrencesOfString:@":" withString:@""\]',
        r"\1 = \1.replace(/:/g, '')",
        body,
    )
    body = re.sub(
        r'\[(\w+) stringByReplacingOccurrencesOfString:@"-" withString:@""\]',
        r"\1 = \1.replace(/-/g, '')",
        body,
    )
    body = re.sub(
        r'for \(id <mk_bg_BLEFilterRawDataProtocol>\w* in (\w+)\)',
        r'for (const protocol of \1)',
        body,
    )
    body = re.sub(r'mk_bg_taskOperationID\s+(\w+)\s*=', r'const \1 =', body)
    body = re.sub(r'NSInteger\s+(\w+)\s*=', r'let \1 =', body)
    body = re.sub(r'NSString \*\s*(\w+)\s*=', r'const \1 =', body)
    body = re.sub(r'BOOL\s+(\w+)\s*=', r'const \1 =', body)
    body = re.sub(r'int\s+(\w+)\s*=', r'const \1 =', body)
    body = re.sub(r'\.length\s*!=\s*', '.length !== ', body)
    body = re.sub(r'([^!<>])==([^=])', r'\1===\2', body)

    body = re.sub(
        r'\[self configDataWithTaskID:(\w+)\s+data:(\w+)\s+sucBlock:sucBlock\s+failedBlock:failedBlock\];?',
        r'configData(\1, \2, suc, failed);',
        body,
    )
    body = re.sub(
        r'\[self configDataWithTaskID:TaskOperationID\.(\w+)\s+data:(\w+)\s+sucBlock:sucBlock\s+failedBlock:failedBlock\];?',
        r'configData(TaskOperationID.\1, \2, suc, failed);',
        body,
    )

    for _ in range(6):
        body = re.sub(
            r'\[([^\[\]]+?) stringByAppendingString:([^\[\]]+?)\]',
            lambda m: convert_append_chain(m.group(0)),
            body,
        )

    body = re.sub(r'\(BOOL\)', '', body)
    body = re.sub(r'\(long\)', '', body)
    body = re.sub(r'\(unsigned long\)', '', body)
    body = re.sub(r'\[(\w+) characterAtIndex:i\]', r'\1.charCodeAt(i)', body)

    for token in sorted(set(re.findall(r'mk_bg_[A-Za-z0-9_]+', body)), key=len, reverse=True):
        body = body.replace(token, convert_enum_literal(token))

    body = re.sub(r'@"([^"]*)"', r"'\1'", body)
    body = re.sub(r'\bYES\b', 'true', body)
    body = re.sub(r'\bNO\b', 'false', body)
    if params:
        body = apply_param_names(body, params)
    body = fix_let_const(body)
    body = cleanup_template_literals(body)
    body = re.sub(
        r'const value = `\$\{([^}]+)\.toString\(16\)\}`;',
        r'const value = fetchHexValue(\1, 4);',
        body,
    )
    body = re.sub(
        r'const value = ([^;]+)\.toString\(16\);',
        r'const value = fetchHexValue(\1, 4);',
        body,
        count=1,
    )
    body = re.sub(
        r"let commandData = '';\s*for \(let i = 0; i < (\w+)\.length; i \+\+\s*\) \{[\s\S]*?\}\s*"
        r'const commandString = `ed010508\$\{commandData\}`;',
        r'const commandString = `ed010508${passwordToHex(\1)}`;',
        body,
    )
    body = re.sub(
        r'const tempString = passwordToHex\((\w+)\);',
        r'const tempString = passwordToHex(\1);',
        body,
    )
    if 'tempString = passwordToHex' in body and 'const tempString = passwordToHex' not in body:
        body = re.sub(
            r'tempString = passwordToHex\((\w+)\);',
            r'const tempString = passwordToHex(\1);',
            body,
        )
    body = re.sub(r'paramsError\(failed\); return;\s*return;', 'paramsError(failed); return;', body)
    body = re.sub(r'\.length % 2 != 0', '.length % 2 !== 0', body)

    lines = [ln.rstrip() for ln in body.splitlines()]
    lines = [ln for ln in lines if ln.strip()]
    return '\n'.join('    ' + ln for ln in lines)


def collect_imports(methods: list[tuple[str, str, list[tuple[str, str]]]]) -> tuple[set[str], set[str], set[str], set[str]]:
    enums: set[str] = set()
    types: set[str] = set()
    adopters: set[str] = set()
    ble: set[str] = set()
    support: set[str] = set()

    for _, body, params in methods:
        for _, ptype in params:
            ts = objc_type_to_ts(ptype)
            if ts in ENUM_TYPE_MAP.values():
                enums.add(ts)
            elif ts.endswith('[]'):
                types.add(ts[:-2])
            elif ts not in ('number', 'boolean', 'string', 'unknown'):
                types.add(ts)
        for fn in ADOPTER_FUNCS:
            if fn in body:
                adopters.add(fn)
        for fn in BLE_UTILS:
            if fn in body:
                ble.add(fn)
        for fn in SUPPORT_FUNCS:
            if fn in body:
                support.add(fn)
        if 'passwordToHex' in body:
            support.add('passwordToHex')
        if 'TaskOperationID.' in body:
            enums.add('TaskOperationID')
        for enum_name in ENUM_TYPE_MAP.values():
            if f'{enum_name}.' in body:
                enums.add(enum_name)
    support.update({'configData', 'paramsError'})
    return enums, types, adopters, ble, support


def is_failed_conversion(body: str) -> bool:
    markers = [
        '@[',
        'NSString',
        '[self ',
        '[MK',
        'stringByAppendingString',
        'stringWithFormat',
        'MKValid',
        'NSInteger',
    ]
    return any(m in body for m in markers)


def render_ts(
    methods: list[tuple[str, str, list[tuple[str, str]]]],
    failed: list[str],
) -> str:
    enums, types, adopters, ble, support = collect_imports(methods)
    lines = [
        '/**',
        ' * MKBGInterface+MKBGConfig — auto-generated from iOS MKBGInterface+MKBGConfig.m',
        ' * Run: python3 scripts/generate_interface_config.py',
        ' */',
        '',
    ]

    if 'TaskOperationID' in enums:
        lines.append("import {TaskOperationID} from './TaskOperationID';")
        enums.discard('TaskOperationID')

    define_enums = sorted(enums)
    if define_enums:
        lines.append(f"import {{{', '.join(define_enums)}}} from './MKBGSDKDefines';")

    define_types = sorted(types)
    if define_types:
        lines.append(f"import type {{{', '.join(define_types)}}} from './MKBGSDKDefines';")

    if ble:
        lines.append(
            f"import {{{', '.join(sorted(ble))}}} from '../utils/BleHexUtils';"
        )
    if adopters:
        lines.append(
            f"import {{{', '.join(sorted(adopters))}}} from './MKBGSDKDataAdopter';"
        )

    support_imports = sorted(support)
    lines.append(
        'import {\n'
        + ',\n'.join(f'  {x}' for x in support_imports)
        + ",\n  type SucBlock,\n  type FailedBlock,\n} from './MKBGConfigSupport';"
    )
    lines += ['', 'export const MKBGInterfaceConfig = {']

    for key, body, params in methods:
        fn = ts_fn_name(key)
        param_parts = [f'{snake(pname)}: {objc_type_to_ts(ptype)}' for pname, ptype in params]
        param_parts += ['suc?: SucBlock', 'failed?: FailedBlock']
        lines.append(f'  {fn}({", ".join(param_parts)}) {{')
        lines.append(body)
        lines.append('  },')

    lines += ['};', '', 'export default MKBGInterfaceConfig;', '']
    return '\n'.join(lines)


def main() -> None:
    m_src = M_PATH.read_text()
    h_src = H_PATH.read_text()
    bodies = extract_method_bodies(m_src)
    sigs = parse_header_signatures(h_src)

    ordered_keys = [k for k in sigs if k in bodies]
    methods: list[tuple[str, str, list[tuple[str, str]]]] = []
    failed: list[str] = []

    for key in ordered_keys:
        raw_body = bodies[key]
        converted = convert_body(raw_body, sigs.get(key, []))
        if is_failed_conversion(converted):
            failed.append(key)
        methods.append((key, converted, sigs.get(key, [])))

    OUT.write_text(render_ts(methods, failed))
    print(f'Wrote {OUT}')
    print(f'Methods generated: {len(methods)}')
    if failed:
        print(f'Failed conversion ({len(failed)}):')
        for name in failed:
            print(f'  - bg_{name}')
    else:
        print('Failed conversion: none')


if __name__ == '__main__':
    main()

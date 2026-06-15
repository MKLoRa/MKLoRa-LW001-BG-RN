#!/usr/bin/env python3
"""Generate TaskOperationID.ts from MKBGOperationID.h"""
import re
from pathlib import Path

H_PATH = Path(
    '/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-BG/MKLoRaWAN-BG/Classes/SDK/MKBGOperationID.h'
)
OUT = Path(__file__).resolve().parent.parent / 'src/sdk/TaskOperationID.ts'

text = H_PATH.read_text()
ids = re.findall(r'(mk_bg_\w+)', text)
seen: set[str] = set()
ordered: list[str] = []
for i in ids:
    if i not in seen:
        seen.add(i)
        ordered.append(i)

lines = [
    '/** Auto-generated from MKBGOperationID.h */',
    'export enum TaskOperationID {',
]
for name in ordered:
    lines.append(f'  {name} = "{name}",')
lines.append('}')
lines.append('')
OUT.write_text('\n'.join(lines))
print(f'Wrote {OUT} ({len(ordered)} ids)')

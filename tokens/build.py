#!/usr/bin/env python3
"""Generate Field's CSS from tokens/field.tokens.json and check every contrast pair.

Writes:
  tokens/field.css  custom properties (Night default, Day for a light system setting) + font faces, for extension pages
  field-tokens.js   the same variables as a CSS string, for the in-page overlays (shadow DOM, Night only)
Fails (exit 1) if any contrast pair is below its minimum in either mode.
"""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open(os.path.join(ROOT, 'tokens', 'field.tokens.json')))
ext = T['$extensions']['com.ritwic.system']
prim = T['primitive']['color']

def resolve(ref):
    path = ref.strip('{}').split('.')[2:]          # primitive.color.coal.950
    node = prim
    for p in path: node = node[p]
    return node['$value']

def colors(mode):
    out = {}
    for name, tok in T['semantic']['color'].items():
        ref = tok['$value'] if mode == 'night' else tok['$extensions']['com.ritwic.system']['modes'].get('day', tok['$value'])
        out[name] = resolve(ref)
    return out

def lum(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
ratio = lambda a, b: (max(lum(a), lum(b)) + 0.05) / (min(lum(a), lum(b)) + 0.05)

night, day = colors('night'), colors('day')
fails = []
report = []
for a, b, need in ext['contrast']:
    an, bn = a.split('.')[-1], b.split('.')[-1]
    for mode, pal in (('night', night), ('day', day)):
        r = ratio(pal[an], pal[bn])
        report.append(f'{mode:5} {an:>14} / {bn:<15} {r:5.1f}:1  (need {need})')
        if r < need: fails.append(report[-1])

def var_block(pal):
    lines = [f'  --cc-{k}: {v};' for k, v in pal.items()]
    d = T['dimension']
    lines += [f'  --cc-space-{k}: {v["$value"]};' for k, v in d['space'].items()]
    lines += [f'  --cc-radius-{k}: {v["$value"]};' for k, v in d['radius'].items()]
    lines += [f'  --cc-border-{k}: {v["$value"]};' for k, v in d['border'].items()]
    lines += [f'  --cc-focus: {d["focus"]["$value"]};', f'  --cc-target: {d["target"]["min"]["$value"]};', f'  --cc-target-popup: {d["target"]["popup"]["$value"]};']
    f = T['font']['family']
    q = lambda fam: ', '.join(f'"{x}"' if ' ' in x else x for x in fam)
    lines += [f'  --cc-font-ui: {q(f["ui"]["$value"])};', f'  --cc-font-mono: {q(f["mono"]["$value"])};']
    m = T['motion']
    lines += [f'  --cc-dur-tick: {m["duration"]["tick"]["$value"]};', f'  --cc-dur-step: {m["duration"]["step"]["$value"]};',
              '  --cc-ease-exact: cubic-bezier(' + ', '.join(str(x) for x in m['ease']['exact']['$value']) + ');']
    return '\n'.join(lines)

faces = '\n'.join(f'@font-face {{ font-family: "{x["family"]}"; src: url("../{x["file"]}") format("woff2"); font-weight: {x["weight"]}; font-display: swap; }}' for x in ext['fonts']['files'])
css = f"""/* Generated from tokens/field.tokens.json by tokens/build.py. Do not edit by hand. */
{faces}
:root {{
  color-scheme: dark;
{var_block(night)}
}}
@media (prefers-color-scheme: light) {{
  :root:not([data-theme="night"]) {{
    color-scheme: light;
{var_block(day)}
  }}
}}
:root[data-theme="day"] {{
  color-scheme: light;
{var_block(day)}
}}
"""
open(os.path.join(ROOT, 'tokens', 'field.css'), 'w').write(css)
overlay = ':host{' + var_block(night).replace('\n', '').replace('  ', '') + '}'
open(os.path.join(ROOT, 'field-tokens.js'), 'w').write(
    '// Generated from tokens/field.tokens.json by tokens/build.py. Do not edit by hand.\n'
    '// Field variables for the in-page overlays. They always use the Night palette, as instrument chrome on any website.\n'
    f'globalThis.__FIELD_CSS = {json.dumps(overlay)};\n')
print('\n'.join(report))
if fails:
    print('\nCONTRAST FAILURES:\n' + '\n'.join(fails)); sys.exit(1)
print(f'\nAll {len(report)} contrast checks pass. Wrote tokens/field.css and field-tokens.js.')

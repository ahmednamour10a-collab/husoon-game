#!/usr/bin/env python3
"""Regenerates assets/manifest.js from the PNG/WebP files actually present in assets/."""
import os, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
files = []
for sub in ('city', 'heroes', 'ui'):
    d = os.path.join(root, sub)
    if os.path.isdir(d):
        files += [f'{sub}/{f}' for f in sorted(os.listdir(d)) if f.endswith('.png')]
open(os.path.join(root, 'manifest.js'), 'w').write('window.ART_FILES = ' + repr(files).replace("'", '"') + ';\n')
print(len(files), 'files in manifest')

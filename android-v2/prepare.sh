#!/usr/bin/env bash
# ينسخ ملفات تشغيل v2 فقط إلى حزمة أندرويد (بلا ملفات المصدر الأصلية الثقيلة ولا الاختبارات)
set -euo pipefail
cd "$(dirname "$0")/.."
A=android-v2/app/src/main/assets
rm -rf "$A"; mkdir -p "$A/assets" android-v2/app/src/main/res/mipmap-xxxhdpi
cp v2/index.html v2/style.css v2/data.js v2/engine.js v2/ui.js v2/sound.js v2/notify.js v2/cloud.js "$A/"
cp v2/assets/manifest.js "$A/assets/"
cp -r v2/vendor "$A/"
for d in city ui heroes fonts; do cp -r "v2/assets/$d" "$A/assets/"; done
cp android-v2/icon/ic_launcher.png android-v2/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png
# كل صورة يذكرها الفهرس يجب أن تكون داخل الحزمة
grep -o "\(city\|ui\|heroes\)/[A-Za-z0-9_-]*\.png" v2/assets/manifest.js | while read -r f; do test -f "$A/assets/$f" || { echo "ناقص: $f"; exit 1; }; done
du -sh "$A"

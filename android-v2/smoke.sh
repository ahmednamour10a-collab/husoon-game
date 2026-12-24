#!/usr/bin/env bash
# يركّب الـAPK على محاكي ويفتحه، وينجح فقط إذا أقلعت اللعبة وحمّلت صورها بلا خطأ برمجي
set -uo pipefail
adb install -r husoon.apk || exit 1
adb logcat -c
adb shell am start -W -n com.husoon.game/.MainActivity || exit 1
for i in $(seq 1 60); do
  adb logcat -d -s HUSOON:I | grep -q "BOOT" && break
  sleep 3
done
adb logcat -d -s HUSOON:I AndroidRuntime:E | tee boot.log
adb exec-out screencap -p > boot.png
grep -q 'BOOT "top=[1-9][0-9]* castle=true gate=true paving=true notify=true"' boot.log || { echo "::error::اللعبة لم تقلع كما يجب: $(grep BOOT boot.log)"; exit 1; }
if grep -q "Uncaught\|FATAL EXCEPTION" boot.log; then echo "::error::خطأ أثناء التشغيل"; exit 1; fi
echo "::notice::$(grep -o 'BOOT .*' boot.log)"

# الإشعارات: مغادرة اللعبة تنادي الجدولة، والمستقبِل يُظهر إشعاراً فعلياً
adb shell input keyevent KEYCODE_HOME; sleep 8
adb logcat -d -s HUSOON:I | grep -q "NOTES " || { echo "::error::مغادرة اللعبة لم تصل إلى جدولة الإشعارات"; exit 1; }
adb root; sleep 5; adb wait-for-device
adb shell pm grant com.husoon.game android.permission.POST_NOTIFICATIONS
adb shell am broadcast -n com.husoon.game/.NoteReceiver --ei id 1 --es text smoke
sleep 5
adb shell dumpsys notification --noredact | grep -q "pkg=com.husoon.game" || { echo "::error::الإشعار لم يظهر"; exit 1; }
echo "::notice::الإشعارات تعمل على المحاكي"

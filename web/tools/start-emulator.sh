#!/usr/bin/env bash
# Starts the Android emulator on Windows and waits until it has booted. WSL has no /dev/kvm, so the emulator runs on the
# Windows side (accelerated by WHPX) and WSL talks to it through Windows' adb.exe, like deploy-android.sh does.
#
# Overrides: AVD picks the virtual device (default PrayPal_API_35); WIN_SDK is the Windows Android SDK.
set -euo pipefail

AVD="${AVD:-PrayPal_API_35}"
WIN_SDK="${WIN_SDK:-$(ls -d /mnt/c/Users/*/AppData/Local/Android/Sdk 2> /dev/null | head -1)}"
EMULATOR="$WIN_SDK/emulator/emulator.exe"
ADB="$WIN_SDK/platform-tools/adb.exe"

if [ ! -x "$EMULATOR" ]; then
    echo "Windows emulator.exe not found; set WIN_SDK to the Windows Android SDK." >&2
    exit 1
fi

running() { "$ADB" devices | tr -d '\r' | awk 'NR > 1 && $1 ~ /^emulator-/ && $2 == "device" { found = 1 } END { exit !found }'; }

if running; then
    echo "An emulator is already running."
else
    echo "Starting $AVD..."
    # Detach so the emulator outlives this script (and the VS Code task that runs it).
    (cd "$WIN_SDK/emulator" && setsid "$EMULATOR" -avd "$AVD" -no-snapshot-save -no-boot-anim > /dev/null 2>&1 &)
fi

echo "Waiting for boot..."
for _ in $(seq 1 180); do
    for serial in $("$ADB" devices | tr -d '\r' | awk 'NR > 1 && $1 ~ /^emulator-/ { print $1 }'); do
        if [ "$("$ADB" -s "$serial" shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = "1" ]; then
            echo "$serial is ready."
            exit 0
        fi
    done
    sleep 2
done
echo "The emulator didn't finish booting in 6 minutes." >&2
exit 1

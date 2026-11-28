#!/usr/bin/env bash
# Builds the Android app in WSL and installs it on the phone plugged into Windows, through Windows' adb.exe (WSL can't
# see USB devices). Run from anywhere: `npm run deploy:android` in web/, or the "Deploy to phone" task in VS Code.
#
# TARGET=emulator installs on the running emulator (start it with start-emulator.sh) instead of the phone.
#
# Overrides: ANDROID_SERIAL picks the device; ADB is the Windows adb.exe; JAVA_HOME and ANDROID_HOME the toolchain.
set -euo pipefail

WEB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_ID="com.haim.praypal.next"
TARGET="${TARGET:-phone}"

export JAVA_HOME="${JAVA_HOME:-$HOME/.local/share/jdk-21}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
# VS Code tasks don't run ~/.bashrc, so load nvm's Node here.
if [ -s "$HOME/.nvm/nvm.sh" ]; then
    # shellcheck disable=SC1091
    . "$HOME/.nvm/nvm.sh" > /dev/null
fi

ADB="${ADB:-$(ls /mnt/c/Users/*/AppData/Local/Android/Sdk/platform-tools/adb.exe 2> /dev/null | head -1)}"
if [ ! -x "$ADB" ]; then
    echo "Windows adb.exe not found; set ADB to its path." >&2
    exit 1
fi

step() { printf '\n== %s\n' "$*"; }

# An Android device of the TARGET kind that's connected and allowed; other USB gadgets that speak adb don't have a
# package manager.
pick_device() {
    local serial want_emulator=0
    [ "$TARGET" = emulator ] && want_emulator=1
    for serial in $("$ADB" devices | tr -d '\r' |
        awk -v e="$want_emulator" 'NR > 1 && $2 == "device" && ($1 ~ /^emulator-/) == e { print $1 }'); do
        if "$ADB" -s "$serial" shell pm path android 2> /dev/null | tr -d '\r' | grep -q '^package:'; then
            echo "$serial"
            return 0
        fi
    done
    return 1
}

step "Device"
SERIAL="${ANDROID_SERIAL:-$(pick_device || true)}"
if [ -z "$SERIAL" ]; then
    if [ "$TARGET" = emulator ]; then
        echo "No emulator running. Start one with web/tools/start-emulator.sh." >&2
    else
        echo "No Android device. Plug the phone in, allow USB debugging, and check 'adb.exe devices'." >&2
    fi
    "$ADB" devices >&2
    exit 1
fi
echo "$SERIAL ($("$ADB" -s "$SERIAL" shell getprop ro.product.model | tr -d '\r'))"

step "Web build"
cd "$WEB_DIR/app"
npx vite build --logLevel warn

step "Capacitor sync"
npx cap sync android

step "Gradle assembleDebug"
cd android
./gradlew assembleDebug --quiet
APK="$PWD/app/build/outputs/apk/debug/app-debug.apk"

step "Install"
# adb.exe reads the APK through Windows, so hand it a copy on the Windows side.
WIN_TEMP="${ADB%%/AppData/*}/AppData/Local/Temp"
cp "$APK" "$WIN_TEMP/praypal-debug.apk"
"$ADB" -s "$SERIAL" install -r "$(wslpath -w "$WIN_TEMP/praypal-debug.apk")"
rm -f "$WIN_TEMP/praypal-debug.apk"

step "Launch"
"$ADB" -s "$SERIAL" shell am force-stop "$APP_ID"
"$ADB" -s "$SERIAL" shell monkey -p "$APP_ID" -c android.intent.category.LAUNCHER 1 > /dev/null
echo "Started $APP_ID on $SERIAL."

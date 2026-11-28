package com.haim.praypal.next;

import android.Manifest;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

/**
 * The Android camera permission, which the WebView can't report: `navigator.permissions` answers "prompt" even after
 * it was allowed. The plugin's inherited `checkPermissions` and `requestPermissions` return `{ camera: state }`.
 */
@CapacitorPlugin(
    name = "CameraPermission",
    permissions = { @Permission(strings = { Manifest.permission.CAMERA }, alias = "camera") }
)
public class CameraPermissionPlugin extends Plugin {}

package com.haim.praypal.next;

import android.content.Context;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The prayer compass's heading (issue #60), which the WebView can't give well: its orientation events are measured from
 * magnetic north and don't tell when the compass needs calibrating.
 *
 * It reads the fused rotation sensor, takes where the top of the device points (or the back of the device, held near
 * upright), as `compass-heading.ts` does, and adds the magnetic declination at the given position to get true north.
 * The magnetometer's accuracy tells whether it needs calibrating. Sends "reading" events: `{ heading, needsCalibration }`.
 */
@CapacitorPlugin(name = "Compass")
public class CompassPlugin extends Plugin implements SensorEventListener {
    /** The top of the screen gives the heading until it is within 25° of straight up (or down). */
    private static final double MIN_TOP_HORIZONTAL = Math.sin(Math.toRadians(25));
    /** Smaller changes aren't sent, to spare the bridge. */
    private static final double MIN_HEADING_CHANGE = 0.5;

    private SensorManager sensorManager;
    private Sensor rotationSensor;
    private Sensor magneticSensor;
    private boolean isStarted;
    private float declination;
    /** The magnetometer's accuracy (`SensorManager.SENSOR_STATUS_*`), or -1 before it tells. */
    private int magneticAccuracy = -1;
    private double lastHeading = Double.NaN;
    private Boolean lastNeedsCalibration;
    private final float[] rotation = new float[9];

    @Override
    public void load() {
        sensorManager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            rotationSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
            magneticSensor = sensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
        }
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (rotationSensor == null) {
            call.reject("This device has no rotation sensor.");
            return;
        }

        Double latitude = call.getDouble("latitude");
        Double longitude = call.getDouble("longitude");
        Double altitude = call.getDouble("altitude", 0.0);
        declination = latitude == null || longitude == null
            ? 0
            : new GeomagneticField(latitude.floatValue(), longitude.floatValue(), altitude.floatValue(), System.currentTimeMillis())
                .getDeclination();

        isStarted = true;
        lastHeading = Double.NaN;
        lastNeedsCalibration = null;
        register();
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        isStarted = false;
        unregister();
        call.resolve();
    }

    @Override
    protected void handleOnPause() {
        unregister();
    }

    @Override
    protected void handleOnResume() {
        if (isStarted) {
            register();
        }
    }

    @Override
    protected void handleOnDestroy() {
        unregister();
    }

    private void register() {
        sensorManager.registerListener(this, rotationSensor, SensorManager.SENSOR_DELAY_UI);
        if (magneticSensor != null) {
            sensorManager.registerListener(this, magneticSensor, SensorManager.SENSOR_DELAY_NORMAL);
        }
    }

    private void unregister() {
        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) {
            magneticAccuracy = event.accuracy;
            return;
        }

        SensorManager.getRotationMatrixFromVector(rotation, event.values);
        double heading = normalize(headingFromRotation(rotation) + declination);
        Boolean needsCalibration = magneticAccuracy < 0 ? null : magneticAccuracy < SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM;

        boolean headingChanged = Double.isNaN(lastHeading) || Math.abs(normalize(heading - lastHeading + 180) - 180) >= MIN_HEADING_CHANGE;
        boolean calibrationChanged = needsCalibration == null ? lastNeedsCalibration != null : !needsCalibration.equals(lastNeedsCalibration);
        if (!headingChanged && !calibrationChanged) {
            return;
        }

        lastHeading = heading;
        lastNeedsCalibration = needsCalibration;
        JSObject reading = new JSObject();
        reading.put("heading", heading);
        if (needsCalibration != null) {
            reading.put("needsCalibration", needsCalibration);
        }
        notifyListeners("reading", reading);
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        if (sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) {
            magneticAccuracy = accuracy;
        }
    }

    /** Where the top of the device points, or its back when held near upright; as in `compass-heading.ts`. */
    private static double headingFromRotation(float[] r) {
        boolean useTop = Math.hypot(r[1], r[4]) >= MIN_TOP_HORIZONTAL;
        double east = useTop ? r[1] : -r[2];
        double north = useTop ? r[4] : -r[5];
        return normalize(Math.toDegrees(Math.atan2(east, north)));
    }

    private static double normalize(double degrees) {
        return ((degrees % 360) + 360) % 360;
    }
}

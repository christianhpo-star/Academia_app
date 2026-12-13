package br.com.forja.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;

/** Local, user-initiated document and media operations. No external service or broad permission. */
@CapacitorPlugin(name = "ForjaNative")
public class ForjaNativePlugin extends Plugin {
    private static final int MAX_TEXT = 32 * 1024 * 1024;
    private static final int MAX_IMAGE = 15 * 1024 * 1024;
    private byte[] pendingBytes;
    private String pendingName, pendingMime, pendingTicket;
    private long pendingTime;
    private boolean activityPending;
    private File cameraFile;
    private Uri cameraUri;

    // A separate prepare call keeps the large backup out of the Activity result
    // call options. No backup bytes are written to the private cache or Bundle.
    @PluginMethod
    public synchronized void prepareExport(PluginCall call) {
        if (activityPending) { call.reject("busy"); return; }
        clearExport();
        String name = call.getString("name"), content = call.getString("content"), mime = call.getString("mime");
        if (name == null || content == null || mime == null || !name.matches("forja-[a-zA-Z0-9._-]{1,140}\\.(json|csv)") ||
            !(mime.equals("application/json") && name.endsWith(".json") || mime.equals("text/csv") && name.endsWith(".csv")) ||
            content.length() > MAX_TEXT) {
            call.reject("invalid-export"); return;
        }
        byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
        if (bytes.length == 0 || bytes.length > MAX_TEXT) { call.reject("export-size"); return; }
        pendingBytes = bytes; pendingName = name; pendingMime = mime;
        pendingTicket = UUID.randomUUID().toString(); pendingTime = android.os.SystemClock.elapsedRealtime();
        JSObject result = new JSObject(); result.put("ticket", pendingTicket); call.resolve(result);
    }

    @PluginMethod
    public synchronized void chooseExport(PluginCall call) {
        if (activityPending) { call.reject("busy"); return; }
        if (pendingBytes == null || pendingTicket == null || !pendingTicket.equals(call.getString("ticket")) ||
            android.os.SystemClock.elapsedRealtime() - pendingTime > 120000) {
            clearExport(); call.reject("export-expired"); return;
        }
        activityPending = true;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(pendingMime);
        intent.putExtra(Intent.EXTRA_TITLE, pendingName);
        intent.putExtra(Intent.EXTRA_LOCAL_ONLY, true);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        launchPicker(call, intent, "exportResult");
    }

    @ActivityCallback
    private void exportResult(PluginCall call, ActivityResult result) {
        final byte[] bytes;
        synchronized (this) { bytes = pendingBytes; }
        if (call == null) { finishOperation(); return; }
        if (result.getResultCode() != Activity.RESULT_OK) { finishOperation(); cancelled(call); return; }
        Uri uri = result.getData() == null ? null : result.getData().getData();
        if (bytes == null || uri == null || !"content".equals(uri.getScheme())) {
            finishOperation(); call.reject("export-interrupted"); return;
        }
        execute(() -> {
            boolean verified = false;
            try {
                ContentResolver resolver = getContext().getContentResolver();
                try (OutputStream out = resolver.openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException("no-output");
                    out.write(bytes); out.flush();
                }
                // Read back exactly the bytes from the selected document. A
                // failed read is not success even if an incomplete file remains.
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                long count = 0;
                try (InputStream in = resolver.openInputStream(uri)) {
                    if (in == null) throw new IOException("no-input");
                    byte[] buffer = new byte[8192]; int n;
                    while ((n = in.read(buffer)) != -1) {
                        count += n; if (count > bytes.length) throw new IOException("wrong-size");
                        digest.update(buffer, 0, n);
                    }
                }
                verified = count == bytes.length && MessageDigest.isEqual(digest.digest(),
                    MessageDigest.getInstance("SHA-256").digest(bytes));
            } catch (Exception e) { verified = false; }
            finishOperation();
            if (!verified) { call.reject("write-unverified"); return; }
            JSObject value = new JSObject(); value.put("status", "saved"); value.put("bytes", bytes.length); call.resolve(value);
        });
    }

    @PluginMethod
    public synchronized void pickPhoto(PluginCall call) {
        if (activityPending) { call.reject("busy"); return; }
        clearExport();
        String source = call.getString("source");
        if (!"camera".equals(source) && !"gallery".equals(source)) { call.reject("invalid-source"); return; }
        activityPending = true;
        try {
            Intent intent;
            if ("camera".equals(source)) {
                File dir = new File(getContext().getCacheDir(), "forja-camera");
                if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("cache");
                cameraFile = File.createTempFile("capture-", ".jpg", dir);
                cameraUri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", cameraFile);
                intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                intent.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
                intent.setClipData(ClipData.newRawUri("FORJA", cameraUri));
                intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } else {
                intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("image/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/jpeg","image/png","image/webp"});
                intent.putExtra(Intent.EXTRA_LOCAL_ONLY, true);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            }
            launchPicker(call, intent, "photoResult");
        } catch (Exception e) { finishOperation(); call.reject("picker-unavailable"); }
    }

    // ActivityResultLauncher must be invoked on the UI thread; file I/O is
    // separately executed by the bridge task handler.
    private void launchPicker(PluginCall call, Intent intent, String callback) {
        getActivity().runOnUiThread(() -> {
            try { startActivityForResult(call, intent, callback); }
            catch (RuntimeException e) { finishOperation(); call.reject("picker-unavailable"); }
        });
    }

    @ActivityCallback
    private void photoResult(PluginCall call, ActivityResult result) {
        if (call == null) { finishOperation(); return; }
        if (result.getResultCode() != Activity.RESULT_OK) { finishOperation(); cancelled(call); return; }
        final boolean camera = "camera".equals(call.getString("source"));
        final File file;
        synchronized (this) { file = cameraFile; }
        final Uri uri = result.getData() == null ? null : result.getData().getData();
        execute(() -> {
            byte[] bytes = null; String mime = null;
            try (InputStream in = camera ? (file == null ? null : new FileInputStream(file)) :
                 (uri != null && "content".equals(uri.getScheme()) ? getContext().getContentResolver().openInputStream(uri) : null)) {
                if (in == null) throw new IOException("missing-image");
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192]; int n;
                while ((n = in.read(buffer)) != -1) {
                    if (out.size() + n > MAX_IMAGE) throw new IOException("image-size");
                    out.write(buffer, 0, n);
                }
                bytes = out.toByteArray(); mime = imageMime(bytes);
            } catch (Exception e) { bytes = null; }
            finishOperation();
            if (bytes == null || mime == null) { call.reject("invalid-image"); return; }
            JSObject value = new JSObject(); value.put("status", "selected"); value.put("mime", mime);
            value.put("base64", Base64.encodeToString(bytes, Base64.NO_WRAP)); call.resolve(value);
        });
    }

    static String imageMime(byte[] b) {
        if (b.length >= 3 && (b[0]&255)==255 && (b[1]&255)==216 && (b[2]&255)==255) return "image/jpeg";
        if (b.length >= 8 && (b[0]&255)==137 && b[1]=='P' && b[2]=='N' && b[3]=='G' &&
            b[4]==13 && b[5]==10 && b[6]==26 && b[7]==10) return "image/png";
        if (b.length >= 12 && b[0]=='R' && b[1]=='I' && b[2]=='F' && b[3]=='F' &&
            b[8]=='W' && b[9]=='E' && b[10]=='B' && b[11]=='P') return "image/webp";
        return null;
    }

    private void cancelled(PluginCall call) {
        JSObject value = new JSObject(); value.put("status", "cancelled"); call.resolve(value);
    }
    private synchronized void clearExport() {
        pendingBytes = null; pendingName = null; pendingMime = null; pendingTicket = null; pendingTime = 0;
    }
    private synchronized void finishOperation() {
        clearExport();
        if (cameraUri != null) {
            try { getContext().revokeUriPermission(cameraUri, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION); }
            catch (RuntimeException ignored) {}
        }
        if (cameraFile != null) cameraFile.delete();
        cameraUri = null; cameraFile = null; activityPending = false;
    }
    @Override
    public void load() {
        // A process killed during external capture may leave a private temporary
        // image. Remove only old files created by this plugin, never user files.
        File dir = new File(getContext().getCacheDir(), "forja-camera");
        File[] files = dir.listFiles();
        if (files != null) for (File f : files)
            if (f.isFile() && f.getName().startsWith("capture-") && System.currentTimeMillis()-f.lastModified()>86400000L) f.delete();
    }
}

package br.com.forja.app;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Arrays;

@CapacitorPlugin(name = "ForjaShare")
public class ForjaSharePlugin extends Plugin {
    private static final byte[] PNG = {(byte)137,80,78,71,13,10,26,10};

    private byte[] png(PluginCall call) throws IOException {
        String data = call.getString("data");
        if (data == null || data.length() > 16 * 1024 * 1024) throw new IOException();
        byte[] bytes = Base64.decode(data, Base64.NO_WRAP);
        if (bytes.length < 33 || !Arrays.equals(PNG, Arrays.copyOf(bytes, 8))) throw new IOException();
        return bytes;
    }

    private void success(PluginCall call) {
        JSObject result = new JSObject();
        result.put("ok", true);
        call.resolve(result);
    }

    @PluginMethod
    public void savePng(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            JSObject result = new JSObject();
            result.put("ok", false);
            result.put("error", "Use Compartilhar para salvar a imagem neste Android.");
            call.resolve(result);
            return;
        }
        ContentResolver resolver = getContext().getContentResolver();
        Uri pending = null;
        try {
            byte[] bytes = png(call);
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.DISPLAY_NAME, "FORJA-" + System.currentTimeMillis() + ".png");
            values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
            values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/FORJA");
            values.put(MediaStore.Images.Media.IS_PENDING, 1);
            pending = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (pending == null) throw new IOException();
            try (OutputStream out = resolver.openOutputStream(pending, "w")) {
                if (out == null) throw new IOException();
                out.write(bytes);
            }
            values.clear();
            values.put(MediaStore.Images.Media.IS_PENDING, 0);
            if (resolver.update(pending, values, null, null) != 1) throw new IOException();
            pending = null;
            success(call);
        } catch (Exception e) {
            if (pending != null) {
                try { resolver.delete(pending, null, null); } catch (RuntimeException ignored) {}
            }
            call.reject("Falha ao salvar o PNG.");
        }
    }

    @PluginMethod
    public void sharePng(PluginCall call) {
        File file = null;
        try {
            byte[] bytes = png(call);
            File dir = new File(getContext().getCacheDir(), "forja-share");
            if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException();
            File[] old = dir.listFiles();
            if (old != null) for (File f : old) {
                if (f.isFile() && f.lastModified() < System.currentTimeMillis() - 86400000L) f.delete();
            }
            file = File.createTempFile("FORJA-", ".png", dir);
            try (OutputStream out = new FileOutputStream(file)) { out.write(bytes); }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND).setType("image/png")
                .putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newRawUri("FORJA", uri));
            getActivity().startActivity(Intent.createChooser(send, "Compartilhar"));
            // Only the chooser launch is acknowledged. The recipient may still be cancelled.
            success(call);
        } catch (Exception e) {
            if (file != null) file.delete();
            call.reject("Falha ao abrir o compartilhamento.");
        }
    }
}

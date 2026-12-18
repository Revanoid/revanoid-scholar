package com.revanoid.scholar;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.*;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;
import java.io.*;
import java.util.*;

public final class ShareProvider extends ContentProvider {
    private static volatile Lease active;
    static final class Lease {
        final Uri uri;
        final String name;
        final byte[] data;
        final long expires = SystemClock.elapsedRealtime()+300000;
        Lease(String title, byte[] bytes) {
            name=title; data=bytes;
            uri=Uri.parse("content://com.revanoid.scholar.share/"+UUID.randomUUID()).buildUpon().appendPath(title).build();
        }
    }
    static Intent offer(String name,byte[] data) {
        final Lease lease=new Lease(name,data);
        active=lease;
        new Handler(Looper.getMainLooper()).postDelayed(()->{if(active==lease)active=null;},300000);
        Intent send=new Intent(Intent.ACTION_SEND).setType(mime(name)).putExtra(Intent.EXTRA_STREAM,lease.uri);
        send.setClipData(ClipData.newRawUri("Attachment",lease.uri));
        return send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    }
    static String mime(String name) {
        String ext=name.substring(name.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
        String t=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        return t==null?"application/octet-stream":t;
    }
    private Lease lookup(Uri uri) {
        Lease v=active;
        if(v==null||!v.uri.equals(uri)||SystemClock.elapsedRealtime()>v.expires)throw new SecurityException("Share expired");
        return v;
    }
    public boolean onCreate(){return true;}
    public String getType(Uri uri){return mime(lookup(uri).name);}
    public Cursor query(Uri uri,String[] fields,String where,String[] args,String sort){
        Lease v=lookup(uri);
        if(fields==null)fields=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor cursor=new MatrixCursor(fields);
        MatrixCursor.RowBuilder row=cursor.newRow();
        for(String col:fields){
            if(OpenableColumns.DISPLAY_NAME.equals(col))row.add(v.name);
            else if(OpenableColumns.SIZE.equals(col))row.add(v.data.length);
            else row.add(null);
        }
        return cursor;
    }
    public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException {
        if(!"r".equals(mode))throw new FileNotFoundException("Read only");
        return openPipeHelper(uri,getType(uri),null,lookup(uri).data,(fd,u,m,opts,bytes)->{
            try(OutputStream out=new ParcelFileDescriptor.AutoCloseOutputStream(fd)){out.write(bytes);}
            catch(IOException ignored){}
        });
    }
    public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
    public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
    public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
}

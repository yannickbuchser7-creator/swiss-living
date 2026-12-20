package ch.organisierd.app;

import android.Manifest;
import android.content.ContentResolver;
import android.database.Cursor;
import android.provider.ContactsContract;
import android.provider.ContactsContract.CommonDataKinds.Email;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import android.provider.ContactsContract.CommonDataKinds.StructuredPostal;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Liest die Kontaktliste des Handys (Name, Telefon, E-Mail, Adresse), damit die App
 * eine eigene Auswahl zeigen kann. Die Daten bleiben auf dem Handy; gespeichert werden
 * nur die Kontakte, die die Person in der App auswählt. Die Berechtigung wird erst
 * beim Tippen auf «Aus Kontakten» erfragt.
 */
@CapacitorPlugin(
    name = "OrgContacts",
    permissions = { @Permission(alias = "contacts", strings = { Manifest.permission.READ_CONTACTS }) }
)
public class OrgContactsPlugin extends Plugin {

    @PluginMethod
    public void list(PluginCall call) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) {
            requestPermissionForAlias("contacts", call, "permCb");
            return;
        }
        readAll(call);
    }

    @PermissionCallback
    private void permCb(PluginCall call) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) {
            call.reject("Kein Zugriff auf Kontakte", "DENIED");
            return;
        }
        readAll(call);
    }

    private static final class C {
        String name = "", tel = "", mail = "", adr = "";
        boolean telMobile = false;
    }

    private void readAll(PluginCall call) {
        getBridge().execute(() -> {
            try {
                ContentResolver cr = getContext().getContentResolver();
                Map<Long, C> map = new LinkedHashMap<>();
                String[] proj = {
                    ContactsContract.Data.CONTACT_ID,
                    ContactsContract.Data.MIMETYPE,
                    ContactsContract.Data.DISPLAY_NAME_PRIMARY,
                    ContactsContract.Data.DATA1,
                    ContactsContract.Data.DATA2
                };
                String sel = ContactsContract.Data.MIMETYPE + " IN (?,?,?)";
                String[] args = { Phone.CONTENT_ITEM_TYPE, Email.CONTENT_ITEM_TYPE, StructuredPostal.CONTENT_ITEM_TYPE };
                try (Cursor c = cr.query(ContactsContract.Data.CONTENT_URI, proj, sel, args,
                        ContactsContract.Data.DISPLAY_NAME_PRIMARY + " COLLATE LOCALIZED ASC")) {
                    if (c != null) {
                        while (c.moveToNext()) {
                            long id = c.getLong(0);
                            String mime = c.getString(1);
                            String dn = c.getString(2);
                            String d1 = c.getString(3);
                            int type = c.isNull(4) ? 0 : c.getInt(4);
                            if (dn == null || dn.trim().isEmpty()) continue;
                            C k = map.get(id);
                            if (k == null) {
                                k = new C();
                                k.name = dn.trim();
                                map.put(id, k);
                            }
                            if (d1 == null || d1.trim().isEmpty()) continue;
                            d1 = d1.trim();
                            if (Phone.CONTENT_ITEM_TYPE.equals(mime)) {
                                boolean mob = type == Phone.TYPE_MOBILE;
                                if (k.tel.isEmpty() || (mob && !k.telMobile)) {
                                    k.tel = d1;
                                    k.telMobile = mob;
                                }
                            } else if (Email.CONTENT_ITEM_TYPE.equals(mime)) {
                                if (k.mail.isEmpty()) k.mail = d1;
                            } else if (StructuredPostal.CONTENT_ITEM_TYPE.equals(mime)) {
                                if (k.adr.isEmpty()) k.adr = d1.replaceAll("\\s*\\n\\s*", ", ");
                            }
                        }
                    }
                }
                // Kontakte ganz ohne Telefon, E-Mail oder Adresse (nur Name)
                String[] proj2 = { ContactsContract.Contacts._ID, ContactsContract.Contacts.DISPLAY_NAME_PRIMARY };
                try (Cursor c = cr.query(ContactsContract.Contacts.CONTENT_URI, proj2, null, null, null)) {
                    if (c != null) {
                        while (c.moveToNext()) {
                            long id = c.getLong(0);
                            String dn = c.getString(1);
                            if (dn == null || dn.trim().isEmpty() || map.containsKey(id)) continue;
                            C k = new C();
                            k.name = dn.trim();
                            map.put(id, k);
                        }
                    }
                }
                JSArray out = new JSArray();
                for (C k : map.values()) {
                    JSObject o = new JSObject();
                    o.put("name", k.name);
                    o.put("tel", k.tel);
                    o.put("mail", k.mail);
                    o.put("adr", k.adr);
                    out.put(o);
                }
                JSObject res = new JSObject();
                res.put("contacts", out);
                call.resolve(res);
            } catch (Exception e) {
                call.reject("Kontakte nicht lesbar: " + e.getMessage());
            }
        });
    }
}

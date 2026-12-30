# NILA FANCY STORE — Android App

Native Android WebView wrapper (`com.nilafancystore.app`) for the live **NILA FANCY STORE** storefront, Retail POS, and Admin Panel (`https://nila-fancy-store.prakash-637.workers.dev`).

## Included Features
- Real **NILA FANCY STORE** adaptive & round launcher icons + branded splash screen
- **App icon long-press shortcuts**: **Retail POS**, **Admin Panel**, and **Shop Store**
- **Native WhatsApp & UPI routing**: `wa.me`, `whatsapp://`, `upi://`, `tel:`, and `mailto:` open directly in installed apps (including `window.open(..., "_blank")` from the **Send via WhatsApp** bill button)
- **Native Print Support**: `window.print()` connects to Android `PrintManager` (Bluetooth / Wi-Fi thermal & A4 printers)
- **PDF / Report Downloads**: Intercepts `blob:` downloads (`jsPDF` invoices) and HTTP downloads and saves them directly to the phone's **Downloads** folder
- **File Uploads & Camera**: Supports gallery/file uploads (product photos, QR, logo, UPI screenshots) and camera permission
- **Persistent Sessions & Offline Screen**: Keeps logins and cart saved across restarts, with a branded retry screen if offline

## Rebuild APK
```bash
bash android/build-apk.sh
```
Output: `android/build/nila-fancy-store.apk` (git-ignored).

For **Google Play Store** publishing, supply your own private release keystore via environment variables:
```bash
ANDROID_KEYSTORE=/path/to/your-release.jks \
ANDROID_KEY_ALIAS=your-alias \
ANDROID_KEY_PASS=your-password \
bash android/build-apk.sh
```
Never commit `.jks`, `.keystore`, or `.apk` files to GitHub.

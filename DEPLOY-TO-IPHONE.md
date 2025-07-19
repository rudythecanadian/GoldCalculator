# Deploy Gold Calculator to iPhone - Step by Step Guide

## Method 1: Mac + Xcode (Recommended for Native App)

### Prerequisites
- Mac computer with macOS
- Xcode installed (free from Mac App Store)
- iPhone with Lightning/USB-C cable
- Apple ID (free) or Apple Developer account ($99/year for App Store)

### Steps

1. **Install Xcode**
   ```bash
   # Download from Mac App Store or
   xcode-select --install
   ```

2. **Open Your Project**
   ```bash
   npx cap open ios
   ```
   This opens your project in Xcode.

3. **Configure Team & Signing**
   - In Xcode, select your project in the navigator
   - Go to "Signing & Capabilities" tab
   - Select your Apple ID team
   - Xcode will automatically create a development certificate

4. **Connect Your iPhone**
   - Connect iPhone to Mac via cable
   - Trust the computer on your iPhone when prompted
   - Enable "Developer Mode" in iPhone Settings > Privacy & Security

5. **Run on Device**
   - In Xcode, select your iPhone from the device dropdown (top left)
   - Click the "Play" button or press Cmd+R
   - First time: Go to iPhone Settings > General > VPN & Device Management
   - Trust your developer certificate
   - App will launch on your iPhone!

### For App Store Distribution
- Need Apple Developer Program ($99/year)
- Create App Store listing in App Store Connect
- Submit for review (usually takes 1-7 days)

---

## Method 2: PWA (No Mac Required) - Works Great!

### Add to Home Screen (iPhone Safari)

1. **Open in Safari**
   - Go to your Replit app URL in iPhone Safari
   - Make sure you're using the live URL (not localhost)

2. **Add to Home Screen**
   - Tap the Share button (square with arrow up)
   - Scroll down and tap "Add to Home Screen"
   - Edit the name if desired
   - Tap "Add"

3. **Native-Like Experience**
   - App icon appears on home screen
   - Launches in full screen (no browser bars)
   - Works offline for calculations
   - Still gets live gold price updates

---

## Method 3: TestFlight (Beta Testing)

If someone with a Mac helps you:

1. They build the app in Xcode
2. Upload to App Store Connect
3. Add you as a beta tester
4. You download TestFlight app
5. Install your app through TestFlight

---

## Method 4: Online Mac Services

Without owning a Mac:

1. **MacInCloud** or similar services (paid)
2. Rent Mac access for a few hours
3. Follow Method 1 steps remotely
4. Deploy to your iPhone

---

## Current Status

Your app is already configured and ready to deploy:

✅ **Capacitor Setup**: iOS project files created in `ios/` folder
✅ **Native Features**: Haptic feedback, status bar, splash screen
✅ **App Configuration**: 
   - App ID: `com.goldcalculator.app`
   - App Name: "Gold Calculator"
   - All permissions configured

✅ **Build Ready**: 
   ```bash
   npm run build
   npx cap sync ios
   ```

---

## Recommended Path

**If you have a Mac**: Use Method 1 (Xcode) for full native app experience
**No Mac**: Use Method 2 (PWA) - works amazingly well and is instant!

The PWA version gives you 90% of the native experience without needing Xcode or a Mac. Your app already works perfectly in mobile Safari and includes all your gold calculation features with live pricing.
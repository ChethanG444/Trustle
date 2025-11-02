# OAuth Setup Guide

## 🚨 Important: Enable OAuth Providers First

The OAuth buttons are now in your app, but they won't work until you enable the providers in Firebase Console.

## Quick Setup (5 minutes)

### Step 1: Open Firebase Console
Go to: https://console.firebase.google.com/project/trustle-475807/authentication/providers

### Step 2: Enable Google Sign-In (Easiest - No extra config needed)
1. Click on **"Google"** in the list
2. Click **"Enable"** toggle
3. Set **Project support email** (your email)
4. Click **"Save"**

✅ **That's it!** Google OAuth will work immediately after this.

### Step 3: Enable GitHub Sign-In (Requires GitHub OAuth App)
1. **Create GitHub OAuth App:**
   - Go to: https://github.com/settings/developers
   - Click **"New OAuth App"**
   - **Application name**: `Trustle`
   - **Homepage URL**: `https://trustle-475807.web.app`
   - **Authorization callback URL**: `https://trustle-475807.firebaseapp.com/__/auth/handler`
   - Click **"Register application"**
   - **Copy** the **Client ID** and **Client Secret**

2. **Configure in Firebase:**
   - Go back to Firebase Console → Authentication → Sign-in method
   - Click on **"GitHub"**
   - Click **"Enable"** toggle
   - Paste your **Client ID** and **Client Secret**
   - Click **"Save"**

✅ **GitHub OAuth will work after this.**

## Test It

1. Go to: https://trustle-475807.web.app
2. Navigate to the login page
3. Click **"Continue with Google"** or **"Continue with GitHub"**
4. The OAuth popup should open and work!

## Troubleshooting

### If OAuth buttons don't appear:
- Make sure you've deployed the latest code: `npm run deploy`

### If popup is blocked:
- Allow pop-ups for your site in browser settings
- Try clicking the button again

### If you see "Provider not enabled":
- Make sure you clicked "Save" in Firebase Console
- Wait 1-2 minutes for changes to propagate

### For GitHub specifically:
- Double-check the Authorization callback URL matches exactly
- Make sure the GitHub OAuth app is set to public (if you want public access)

## Current Status

✅ **Code is ready** - OAuth buttons are in the UI  
⏳ **Enable in Firebase Console** - Takes 5 minutes  
🚀 **Then it works!** - Users can sign in with Google/GitHub


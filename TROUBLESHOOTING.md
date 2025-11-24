# Troubleshooting Guide

## Issue 1: "Failed to create document" Error

**Problem:** Documents page shows "Failed to create document" alert.

**Cause:** Firebase Firestore doesn't have security rules for the `documents` collection.

**Solution:**
1. Go to https://console.firebase.google.com/project/nuloo-1e0a0/firestore/rules
2. Add this rule to your existing rules (inside the `match /databases/{database}/documents` block):

```javascript
match /documents/{documentId} {
  allow read: if request.auth != null && 
    request.auth.uid == resource.data.contractorId;
  allow create: if request.auth != null && 
    request.auth.uid == request.resource.data.contractorId;
}
```

3. Click "Publish"
4. Try creating a document again

---

## Issue 2: "Previous Projects" Link Not Working

**Possible Causes:**
1. The link might be working but the page is empty (no projects uploaded yet)
2. Navigation issue

**Solution:**
1. Check if the URL changes to `/contractor/projects` when you click
2. If yes, the link is working - you just need to upload projects
3. Click "Add Project" button and upload a before/after project
4. The projects will then appear on this page

**To Test:**
- Go to Dashboard
- Click "Previous Projects" in sidebar
- You should see the "Previous Projects" page with upload form
- Upload a project to see it appear

---

## Issue 3: "View Public Profile" Not Working

**Possible Causes:**
1. Contractor profile doesn't exist in Firestore
2. Pop-up blocker preventing new tab
3. Profile exists but shows "Contractor Not Found"

**Solutions:**

### If profile shows "Contractor Not Found":
This means the contractor document doesn't exist in Firestore. Check:

1. Go to Firebase Console → Firestore Database
2. Look for `contractors` collection
3. Find your UID document
4. If it doesn't exist, sign up again OR manually create it

### If link doesn't open:
1. Check browser console for errors (F12)
2. Disable pop-up blocker
3. Try right-click → "Open in new tab"

### Manual Fix:
If your UID is `ABC123`, manually visit:
```
http://localhost:3000/contractors/ABC123
```

---

## How to Find Your Contractor UID

1. Open browser console (F12)
2. Go to Dashboard
3. Type: `localStorage` and press Enter
4. Look for Firebase auth data
5. Your UID will be in the auth object

OR

1. Go to Firebase Console → Authentication
2. Find your email
3. Copy the UID
4. Visit: `http://localhost:3000/contractors/YOUR_UID`

---

## Complete Test Flow

1. **Sign Up:**
   - Go to `/contractors/join`
   - Complete all 3 steps
   - Should redirect to `/contractor/dashboard`

2. **Add Project:**
   - Click "Previous Projects" in sidebar
   - Upload before/after photos
   - Click "Add Project"
   - Project should appear

3. **View Public Profile:**
   - Go back to Dashboard
   - Click "View Public Profile"
   - Should open your public profile in new tab
   - You should see your company info and projects

4. **Create Document:**
   - Click "Documents" in sidebar
   - Fill out form
   - Click "Create Quote & Download PDF"
   - PDF should download
   - Check for success message (not error)

---

## Quick Fixes

### If Dashboard sidebar links don't work:
- Check browser console for errors
- Make sure you're logged in
- Try refreshing the page

### If public profile shows "Contractor Not Found":
- Check Firestore for your contractor document
- Make sure you completed sign-up fully
- Try signing up again with a different email

### If documents won't create:
- **Update Firebase rules first** (see Issue 1 above)
- Make sure all required fields are filled
- Check browser console for specific error

---

## Firebase Rules Checklist

Make sure you have rules for ALL these collections:
- ✅ `users`
- ✅ `contractors`
- ✅ `messages`
- ✅ `projects`
- ✅ `clientProjects`
- ✅ `documents` ← **ADD THIS ONE**

See `FIX_DOCUMENTS_ERROR.md` for complete rules.

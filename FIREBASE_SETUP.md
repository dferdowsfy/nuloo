# Firebase Setup Instructions

## Issue Found
The sign-up flow is failing with "Missing or insufficient permissions" because Firebase Firestore security rules need to be configured.

## Required Firestore Security Rules

Go to your Firebase Console → Firestore Database → Rules and update them to:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users collection - users can read/write their own document
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Contractors collection - contractors can read/write their own document
    match /contractors/{contractorId} {
      allow read: if true; // Public read for contractor profiles
      allow write: if request.auth != null && request.auth.uid == contractorId;
    }
    
    // Messages collection - users can read/write messages they're part of
    match /messages/{messageId} {
      allow read: if request.auth != null && 
        (request.auth.uid == resource.data.senderId || 
         request.auth.uid == resource.data.receiverId);
      allow create: if request.auth != null && 
        request.auth.uid == request.resource.data.senderId;
    }
    
    // Projects collection (Before/After) - public read, contractor write
    match /projects/{projectId} {
      allow read: if true; // Public read for portfolio
      allow create, update: if request.auth != null && 
        request.auth.uid == request.resource.data.contractorId;
      allow delete: if request.auth != null && 
        request.auth.uid == resource.data.contractorId;
    }
    
    // Client Projects - restricted to contractor and client
    match /clientProjects/{projectId} {
      allow read: if request.auth != null && 
        (request.auth.uid == resource.data.contractorId || 
         request.auth.uid == resource.data.clientId);
      allow create: if request.auth != null && 
        request.auth.uid == request.resource.data.contractorId;
      allow update: if request.auth != null && 
        (request.auth.uid == resource.data.contractorId || 
         request.auth.uid == resource.data.clientId);
    }
    
    // Documents - contractor can create and read their own
    match /documents/{documentId} {
      allow read: if request.auth != null && 
        request.auth.uid == resource.data.contractorId;
      allow create: if request.auth != null && 
        request.auth.uid == request.resource.data.contractorId;
    }
  }
}
```

## Required Firebase Storage Rules

Go to Firebase Console → Storage → Rules and update them to:

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    // Contractor profile images
    match /contractors/{contractorId}/{allPaths=**} {
      allow read: if true; // Public read
      allow write: if request.auth != null && request.auth.uid == contractorId;
    }
    
    // Project files (before/after photos, documents)
    match /projects/{projectId}/{allPaths=**} {
      allow read: if true; // Public read for portfolio photos
      allow write: if request.auth != null; // Authenticated users can upload
    }
  }
}
```

## Steps to Apply

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `nuloo-1e0a0`
3. Navigate to **Firestore Database** → **Rules**
4. Replace the rules with the Firestore rules above
5. Click **Publish**
6. Navigate to **Storage** → **Rules**
7. Replace the rules with the Storage rules above
8. Click **Publish**

## What These Rules Do

### Firestore Rules:
- **Users**: Authenticated users can create and update their own profile
- **Contractors**: Anyone can view contractor profiles (public), but only the contractor can edit their own
- **Messages**: Users can only read messages they sent or received

### Storage Rules:
- **Contractor Images**: Anyone can view images, but only the contractor can upload to their folder

## Testing After Setup

Once you've applied these rules, test the sign-up flow:
1. Go to http://localhost:3000/join
2. Fill out the form
3. Click "Create Account"
4. You should be redirected to the home page
5. Check Firebase Console → Firestore Database → users collection to see the new user document

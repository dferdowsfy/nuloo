# CORRECTED Firebase Firestore Rules

Copy and paste this ENTIRE block into your Firebase Console:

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

## Steps:
1. **DELETE ALL** existing rules in Firebase Console
2. **PASTE** the entire code block above
3. Click **"Publish"**

The error was caused by a missing closing brace. This version is complete and correct!

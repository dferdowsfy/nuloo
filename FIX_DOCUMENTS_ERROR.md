# URGENT: Update Firebase Rules

## Issue
The Documents page is failing because Firebase doesn't have rules for the `documents` collection.

## Solution
Add this to your Firestore Rules:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    match /contractors/{contractorId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == contractorId;
    }
    
    match /messages/{messageId} {
      allow read: if request.auth != null && 
        (request.auth.uid == resource.data.senderId || 
         request.auth.uid == resource.data.receiverId);
      allow create: if request.auth != null && 
        request.auth.uid == request.resource.data.senderId;
    }
    
    match /projects/{projectId} {
      allow read: if true;
      allow create, update: if request.auth != null && 
        request.auth.uid == request.resource.data.contractorId;
      allow delete: if request.auth != null && 
        request.auth.uid == resource.data.contractorId;
    }
    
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
    
    // ADD THIS NEW RULE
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
1. Go to https://console.firebase.google.com/project/nuloo-1e0a0/firestore/rules
2. Replace ALL the rules with the code above
3. Click "Publish"
4. Try creating a document again

This will fix the "Failed to create document" error!

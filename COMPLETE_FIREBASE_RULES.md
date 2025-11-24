# Complete Firebase Rules - Copy & Paste

## Firestore Rules

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users collection
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Contractors collection
    match /contractors/{contractorId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // Messages collection
    match /messages/{messageId} {
      allow read: if request.auth != null && 
        (request.auth.uid == resource.data.senderId || 
         request.auth.uid == resource.data.receiverId);
      allow create: if request.auth != null && 
        request.auth.uid == request.resource.data.senderId;
    }
    
    // Projects collection (Before/After)
    match /projects/{projectId} {
      allow read: if true;
      allow create, update: if request.auth != null && 
        request.auth.uid == request.resource.data.contractorId;
      allow delete: if request.auth != null && 
        request.auth.uid == resource.data.contractorId;
    }
    
    // Client Projects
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
    
    // Documents
    match /documents/{documentId} {
      allow read: if request.auth != null && 
        request.auth.uid == resource.data.contractorId;
      allow create: if request.auth != null && 
        request.auth.uid == request.resource.data.contractorId;
    }
    
    // Reviews - NEW
    match /reviews/{reviewId} {
      allow read: if true;
      allow create: if request.auth != null && 
        request.auth.uid == request.resource.data.userId &&
        request.auth.uid != request.resource.data.contractorId;
    }
  }
}
```

## Storage Rules

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    // Contractor profile images
    match /contractors/{contractorId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // Project files
    match /projects/{projectId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

## How to Apply

1. Go to [Firestore Rules](https://console.firebase.google.com/project/nuloo-1e0a0/firestore/rules)
2. Delete ALL existing rules
3. Copy & paste the Firestore rules above
4. Click "Publish"

5. Go to [Storage Rules](https://console.firebase.google.com/project/nuloo-1e0a0/storage/nuloo-1e0a0.firebasestorage.app/rules)
6. Delete ALL existing rules
7. Copy & paste the Storage rules above
8. Click "Publish"

Done!

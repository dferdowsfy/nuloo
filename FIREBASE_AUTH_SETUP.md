# Firebase Authentication Setup for Custom Password Reset

To ensure that the "Forgot Password" email link directs users to your new custom Nuloo-styled reset page, you need to update your Firebase Console settings.

## Instructions

1.  Go to the [Firebase Console](https://console.firebase.google.com/).
2.  Select your project: **nuloo-1e0a0**.
3.  Navigate to **Authentication** in the left sidebar.
4.  Click on the **Templates** tab.
5.  Select the **Password reset** template.
6.  Look for the **Action URL** or **Customize action URL** setting.
    *   By default, it points to `https://nuloo-1e0a0.firebaseapp.com/__/auth/action`.
    *   You need to change this to your deployed application URL:
        `https://nuloo-1e0a0.web.app/reset-password`
7.  Save the changes.

## Testing

1.  Go to your login page (`/login`).
2.  Click "Forgot Password?".
3.  Enter your email and click "Send Reset Link".
4.  Check your email and click the link.
5.  It should now open your custom Nuloo-styled page (`/reset-password`) instead of the default Firebase page.
6.  Enter a new password and confirm.
7.  You should see a success message and be redirected to the login page.

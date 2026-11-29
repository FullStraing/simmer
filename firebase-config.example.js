// Copy this file to `firebase-config.js` (gitignored) and paste your values.
//   cp firebase-config.example.js firebase-config.js
//
// firebaseConfig: Firebase console → Project settings → General → Your apps → Web app → SDK setup
// (choose "Config"). These are public identifiers, but we still keep them out of git.

export const firebaseConfig = {
  apiKey: 'PASTE_API_KEY',
  authDomain: 'PASTE_PROJECT_ID.firebaseapp.com',
  projectId: 'PASTE_PROJECT_ID',
  storageBucket: 'PASTE_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'PASTE_SENDER_ID',
  appId: 'PASTE_APP_ID'
};

export const simmerConfig = {
  // Cloud model for the throttled tone-check fallback (cheap + fast).
  checkModel: 'gemini-3.5-flash-lite',
  // Cloud model for the heavy "Cool it down" rewrite (better quality).
  rewriteModel: 'gemini-3.5-flash',

  // App Check.
  // On localhost the debug provider is used automatically: open DevTools, copy the
  // "AppCheck debug token" and register it in Firebase console → App Check → Apps → Manage debug tokens.
  // For a hosted deployment, create a reCAPTCHA v3 key for your domain and paste the SITE key here.
  recaptchaSiteKey: '',
  // Optional, LOCALHOST ONLY: a pre-registered debug token string (so it doesn't change per browser).
  // Ignored on hosted pages, because this file is served publicly there.
  appCheckDebugToken: ''
};

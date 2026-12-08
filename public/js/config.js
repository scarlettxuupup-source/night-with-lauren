// Public Firebase web config (safe to ship: access is controlled by database.rules.json).
// Filled in after the Firebase project is created. While it is null the site runs in
// "Live results unavailable" mode and the personal journey still works.
export const FIREBASE_CONFIG = {
  "apiKey": "AIzaSyB0pfJJxtOEQDfAdIDplzkyQp-uuVNlDQ4",
  "authDomain": "night-with-lauren-adv307.firebaseapp.com",
  "databaseURL": "https://night-with-lauren-adv307-default-rtdb.firebaseio.com",
  "projectId": "night-with-lauren-adv307",
  "storageBucket": "night-with-lauren-adv307.firebasestorage.app",
  "messagingSenderId": "375040001084",
  "appId": "1:375040001084:web:3b74c98c2da302271daf39"
};

// One shared event room for the presentation.
export const ROOM_ID = "adv307-final";

// Public participant URL (used for the presenter QR code / share text).
export const PARTICIPANT_URL = "https://night-with-lauren-adv307.web.app/";

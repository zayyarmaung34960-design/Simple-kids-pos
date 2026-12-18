import * as XLSX from 'xlsx';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { GoogleAuth } from '@codetrix-studio/capacitor-google-auth';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  onSnapshot
} from 'firebase/firestore';

import {
  loadScanPrefs,
  escapeHtml,
  containsMyanmarDigits,
  normalizeBarcode,
  detectBarcodeFormat,
  findItemByBarcode,
  generateInternalBarcode,
  unlockScanAudio,
  playScanSound,
  createHardwareScannerListener,
  stopActiveCameraScanner,
  openCameraScannerModal,
  openScannerTestModal,
  renderBarcodeSVG,
  openLabelPrintModal
} from './barcode.js';

import {
  renderContactCardHTML,
  renderGuideBookHTML,
  bindGuideEvents,
  openQuickGuideModal
} from './guide.js';

const FOUNDER_EMAIL = 'zayyarmaung34960@gmail.com';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

const WEB_CLIENT_ID = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || '';

const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  !firebaseConfig.apiKey.includes('YOUR_')
);

let auth = null;
let db = null;

if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
}

function initNativeGoogleAuth() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    GoogleAuth.initialize({
      clientId: WEB_CLIENT_ID,
      scopes: ['profile', 'email'],
      grantOfflineAccess: true
    });
  } catch (e) {
    console.warn('GoogleAuth init:', e);
  }
}
document.addEventListener('deviceready', initNativeGoogleAuth);
initNativeGoogleAuth();

// ============================================================================
// Myanmar Kids Clothing & Baby Accessories Market Presets (China & Thailand Focus)
// ============================================================================
const DEFAULT_BRANCHES = [
  { id: 'shop_1', name: 'á€†á€­á€¯á€„á€º(á)', address: 'á€•á€„á€ºá€™á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€ºá€”á€¾á€„á€·á€º á€¡á€žá€¯á€¶á€¸á€¡á€†á€±á€¬á€„á€ºá€†á€­á€¯á€„á€º (á)', phone: '09-000000001' },
  { id: 'shop_2', name: 'á€†á€­á€¯á€„á€º(á‚)', address: 'á€†á€­á€¯á€„á€ºá€á€½á€² (á‚)', phone: '09-000000002' },
  { id: 'shop_3', name: 'á€†á€­á€¯á€„á€º(áƒ)', address: 'á€†á€­á€¯á€„á€ºá€á€½á€² (áƒ)', phone: '09-000000003' }
];

const KIDS_CATEGORIES = [
  'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º',
  'á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º',
  'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸',
  'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸',
  'á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º',
  'á€¡á€­á€•á€ºá€šá€¬áŠ á€á€¼á€„á€ºá€‘á€±á€¬á€„á€ºá€”á€¾á€„á€·á€º á€œá€¾á€Šá€ºá€¸/á€á€»á€®á€€á€¼á€­á€¯á€¸',
  'á€¡á€›á€¯á€•á€ºáŠ á€•á€±á€«á€„á€ºá€’á€«á€”á€¾á€„á€·á€º á€¡á€žá€±á€¸á€…á€¬á€¸á€¡á€‘á€½á€±á€‘á€½á€±'
];

const KIDS_BRANDS = [
  // Thailand Brands
  'Enfant', 'Papa', 'Absorba', 'BabyLove', 'MamyPoko', 'D-nee', 'Kodomo',
  'Babi Mild', 'Pureen', 'Natur', 'Attoon', 'Pigeon', 'Cuddle Me',
  'Little Wacoal', "Carter's (TH)",
  // China Brands
  'Balabala', 'Dave & Bella', 'Annil', 'Miiow', 'Yeesoo', 'Mini Peace',
  'HaoBaobei', 'Bebe Amour', 'Bobdog', 'Dr. Kong', 'Merries', 'Huggies',
  'Honeybaby', 'Avent', 'Tommee Tippee', 'Disney Baby', 'Sanrio Kids',
  // Myanmar / General
  'á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸á€á€»á€¯á€•á€º (Local Baby Wear)', 'á€›á€­á€¯á€¸á€›á€­á€¯á€¸á€á€¶á€†á€­á€•á€º'
];

const UNIT_CARTON = 'á á€–á€¬ / á á€žá€±á€á€¹á€á€¬ (Carton / Bulk Box)';
const UNIT_DOZEN = 'á á€’á€«á€‡á€„á€º (áá‚ á€‘á€Šá€º / áá‚ á€á€¯ / áá‚ á€…á€¯á€¶)';
const UNIT_PACK = 'á á€•á€«á€€á€„á€º / á á€¡á€‘á€¯á€•á€ºá€€á€¼á€®á€¸ (Pack / Bag)';
const UNIT_SET = 'á á€¡á€…á€¯á€¶ / á á€˜á€°á€¸ (Set / Gift Box)';
const UNIT_PAIR = 'á á€…á€¯á€¶ / á á€¡á€›á€¶ (Pair - á€–á€­á€”á€•á€º/á€á€¼á€±á€¡á€­á€á€º/á€œá€€á€ºá€¡á€­á€á€º)';
const UNIT_CARD = 'á á€á€½á€² / á á€€á€á€º (Card / Strip - á€€á€œá€…á€º/á€á€œá€¯á€á€º)';
const UNIT_RETAIL = 'á á€‘á€Šá€º / á á€á€¯ / á á€œá€¯á€¶á€¸ / á á€˜á€°á€¸á€žá€±á€¸ (á€¡á€žá€±á€¸á€†á€¯á€¶á€¸á€œá€€á€ºá€œá€®)';

const KIDS_UNITS = [UNIT_CARTON, UNIT_DOZEN, UNIT_PACK, UNIT_SET, UNIT_PAIR, UNIT_CARD, UNIT_RETAIL];

const EXPENSE_CATEGORIES = [
  'á€á€›á€¯á€á€º / á€‘á€­á€¯á€„á€ºá€¸ á€€á€¯á€”á€ºá€á€„á€ºá€ / á€‚á€­á€á€ºá€ / á€”á€šá€ºá€…á€•á€ºá€žá€šá€ºá€šá€°á€',
  'á€†á€­á€¯á€„á€ºá€á€”á€ºá€¸á€ / á€‚á€­á€¯á€’á€±á€«á€„á€ºá€',
  'á€™á€®á€á€¬á€ / á€›á€±á€–á€­á€¯á€¸',
  'á€á€”á€ºá€‘á€™á€ºá€¸á€œá€…á€¬ / á€¡á€á€»á€­á€”á€ºá€•á€­á€¯á€€á€¼á€±á€¸',
  'á€œá€€á€ºá€†á€±á€¬á€„á€ºá€˜á€°á€¸ / á€¡á€­á€á€ºá€á€½á€¶ / á€¡á€‘á€½á€±á€‘á€½á€±á€…á€›á€­á€á€º'
];

// 54 Complete Myanmar Market Kids Items â€” GS1 202... valid EAN-13 barcodes
const FULL_KIDS_PRESET = [
  // áá‹ á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º (1-8)
  { barcode: '2020000000013', origin: 'TH', category: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º', itemName: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€… á€á€»á€Šá€ºá€žá€¬á€¸ Romper / Onesie', brandName: 'Enfant', variant: '0-3M / Cream', unit: UNIT_RETAIL, costPrice: 9500, sellPrice: 13500, qty: 20 },
  { barcode: '2020000000020', origin: 'TH', category: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º', itemName: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€… á€¡á€„á€ºá€¹á€€á€»á€®á€”á€¾á€„á€·á€ºá€˜á€±á€¬á€„á€ºá€¸á€˜á€® á… á€‘á€Šá€ºá€¡á€…á€¯á€¶ (Gift Box)', brandName: 'Papa', variant: 'NB-3M / Pastel', unit: UNIT_SET, costPrice: 22000, sellPrice: 29500, qty: 12 },
  { barcode: '2020000000037', origin: 'TH', category: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º', itemName: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€… á€œá€±á€á€„á€ºá€œá€±á€‘á€½á€€á€ºá€€á€±á€¬á€„á€ºá€¸ Bodysuit', brandName: 'Absorba', variant: '3-6M / White', unit: UNIT_RETAIL, costPrice: 8500, sellPrice: 12000, qty: 22 },
  { barcode: '2020000000044', origin: 'CN', category: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º', itemName: 'á€€á€œá€±á€¸á€Šá€á€á€ºá€á€™á€ºá€¸á€†á€€á€º á€á€»á€Šá€ºá€žá€¬á€¸ (Pajama Set)', brandName: 'Miiow', variant: '1-2Y / Sky Blue', unit: UNIT_SET, costPrice: 7800, sellPrice: 11500, qty: 25 },
  { barcode: '2020000000051', origin: 'CN', category: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º', itemName: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€… á€á€»á€Šá€ºá€žá€¬á€¸á€•á€±á€«á€„á€ºá€¸á€‘á€¯á€•á€ºá€…á€±á€¬á€„á€º (Swaddle Wrap)', brandName: 'Dave & Bella', variant: 'NB / Beige', unit: UNIT_RETAIL, costPrice: 8000, sellPrice: 12000, qty: 18 },
  { barcode: '2020000000068', origin: 'TH', category: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º', itemName: 'á€á€»á€Šá€ºá€žá€¬á€¸á€…á€½á€•á€ºá€€á€»á€šá€º á á€•á€«á€€á€„á€º (áƒ á€‘á€Šá€ºá€•á€«)', brandName: "Carter's (TH)", variant: '6-12M / Mixed', unit: UNIT_PACK, costPrice: 11000, sellPrice: 15000, qty: 16 },
  { barcode: '2020000000075', origin: 'MM', category: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º', itemName: 'á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸á€á€»á€¯á€•á€º á€€á€¼á€­á€¯á€¸á€á€»á€Šá€ºá€›á€„á€ºá€–á€¯á€¶á€¸á€¡á€„á€ºá€¹á€€á€»á€® (á á€’á€«á€‡á€„á€º)', brandName: 'á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸á€á€»á€¯á€•á€º (Local Baby Wear)', variant: '0-3M / Dozen', unit: UNIT_DOZEN, costPrice: 18000, sellPrice: 24000, qty: 10 },
  { barcode: '2020000000082', origin: 'CN', category: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€”á€¾á€„á€·á€º á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º', itemName: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€… á€¡á€á€½á€„á€ºá€¸á€á€¶á€˜á€±á€¬á€„á€ºá€¸á€˜á€® (Cotton Pack 5pcs)', brandName: 'Yeesoo', variant: '1-2Y / 5pcs', unit: UNIT_PACK, costPrice: 6500, sellPrice: 9500, qty: 20 },

  // á‚á‹ á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º (9-16)
  { barcode: '2020000000099', origin: 'CN', category: 'á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º', itemName: 'á€€á€œá€±á€¸á€á€®á€›á€¾á€•á€º + á€˜á€±á€¬á€„á€ºá€¸á€˜á€®á€á€­á€¯ á€á€™á€ºá€¸á€†á€€á€º', brandName: 'Balabala', variant: '2-3Y / Navy', unit: UNIT_SET, costPrice: 10500, sellPrice: 15000, qty: 24 },
  { barcode: '2020000000105', origin: 'CN', category: 'á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º', itemName: 'á€žá€™á€®á€¸á€œá€±á€¸ á€™á€„á€ºá€¸á€žá€™á€®á€¸á€‡á€¬á€‚á€«á€á€”á€º (Princess Dress)', brandName: 'Mini Peace', variant: '3-4Y / Pink', unit: UNIT_RETAIL, costPrice: 16500, sellPrice: 23500, qty: 15 },
  { barcode: '2020000000112', origin: 'CN', category: 'á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º', itemName: 'á€€á€œá€±á€¸á€‚á€»á€„á€ºá€¸á€˜á€±á€¬á€„á€ºá€¸á€˜á€®á€›á€¾á€Šá€º (Soft Denim Jeans)', brandName: 'Annil', variant: '4-5Y / Blue', unit: UNIT_RETAIL, costPrice: 12000, sellPrice: 17500, qty: 18 },
  { barcode: '2020000000129', origin: 'CN', category: 'á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º', itemName: 'á€€á€œá€±á€¸á€¡á€¬á€¸á€€á€…á€¬á€¸ Tracksuit (Hoodie + Jogger)', brandName: 'Bobdog', variant: '5-6Y / Grey', unit: UNIT_SET, costPrice: 15000, sellPrice: 21500, qty: 14 },
  { barcode: '2020000000136', origin: 'CN', category: 'á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º', itemName: 'á€€á€œá€±á€¸á€¡á€”á€½á€±á€¸á€‘á€Šá€ºá€‚á€»á€¬á€€á€„á€º (Light Fleece Jacket)', brandName: 'Balabala', variant: '3-4Y / Mustard', unit: UNIT_RETAIL, costPrice: 14500, sellPrice: 20500, qty: 12 },
  { barcode: '2020000000143', origin: 'TH', category: 'á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º', itemName: 'á€€á€œá€±á€¸á€•á€­á€¯á€œá€­á€¯á€›á€¾á€•á€º á€á€»á€Šá€ºá€žá€¬á€¸ (Polo Shirt)', brandName: 'Little Wacoal', variant: '4-5Y / White', unit: UNIT_RETAIL, costPrice: 11000, sellPrice: 15500, qty: 16 },
  { barcode: '2020000000150', origin: 'CN', category: 'á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º', itemName: 'á€€á€œá€±á€¸á€á€®á€›á€¾á€•á€º á€¡á€‘á€Šá€ºá€•á€«á€¸ (á á€’á€«á€‡á€„á€º á€œá€€á€ºá€€á€¬á€¸)', brandName: 'Honeybaby', variant: '1-3Y / Dozen', unit: UNIT_DOZEN, costPrice: 36000, sellPrice: 48000, qty: 8 },
  { barcode: '2020000000167', origin: 'CN', category: 'á€€á€œá€±á€¸á€›á€¾á€•á€ºáŠ á€‚á€«á€á€”á€ºá€”á€¾á€„á€·á€º á€á€™á€ºá€¸á€†á€€á€º', itemName: 'á€€á€œá€±á€¸á€›á€±á€€á€°á€¸á€á€á€ºá€…á€¯á€¶ (UV Swimwear Set)', brandName: 'Disney Baby', variant: '2-4Y / Blue', unit: UNIT_SET, costPrice: 9800, sellPrice: 14500, qty: 15 },

  // áƒá‹ á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸ (17-25)
  { barcode: '2020000000174', origin: 'TH', category: 'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸', itemName: 'MamyPoko Pants á€’á€­á€¯á€„á€ºá€•á€« (Size M á€¡á€‘á€¯á€•á€ºá€€á€¼á€®á€¸)', brandName: 'MamyPoko', variant: 'Size M (54 pcs)', unit: UNIT_PACK, costPrice: 26500, sellPrice: 30500, qty: 24 },
  { barcode: '2020000000181', origin: 'TH', category: 'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸', itemName: 'MamyPoko Pants á€’á€­á€¯á€„á€ºá€•á€« (Size L á€¡á€‘á€¯á€•á€ºá€€á€¼á€®á€¸)', brandName: 'MamyPoko', variant: 'Size L (44 pcs)', unit: UNIT_PACK, costPrice: 26500, sellPrice: 30500, qty: 20 },
  { barcode: '2020000000198', origin: 'TH', category: 'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸', itemName: 'BabyLove DayNight Tape (NB/S á á€‘á€¯á€•á€º)', brandName: 'BabyLove', variant: 'Size S (50 pcs)', unit: UNIT_PACK, costPrice: 21500, sellPrice: 25000, qty: 22 },
  { barcode: '2020000000204', origin: 'CN', category: 'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸', itemName: 'Merries / Huggies á€’á€­á€¯á€„á€ºá€•á€« (á á€–á€¬ = á„ á€‘á€¯á€•á€º)', brandName: 'Huggies', variant: 'Size M (4 Packs)', unit: UNIT_CARTON, costPrice: 98000, sellPrice: 114000, qty: 6 },
  { barcode: '2020000000211', origin: 'TH', category: 'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸', itemName: 'MamyPoko á€’á€­á€¯á€„á€ºá€•á€« (á á€á€¯ á€œá€€á€ºá€œá€®á€á€½á€²á€›á€±á€¬á€„á€ºá€¸)', brandName: 'MamyPoko', variant: 'Size M / 1 pc', unit: UNIT_RETAIL, costPrice: 500, sellPrice: 700, qty: 100 },
  { barcode: '2020000000228', origin: 'TH', category: 'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸', itemName: 'D-nee á€€á€œá€±á€¸á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸ (80 Sheets)', brandName: 'D-nee', variant: 'Green / Organic', unit: UNIT_PACK, costPrice: 3400, sellPrice: 4500, qty: 40 },
  { barcode: '2020000000235', origin: 'TH', category: 'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸', itemName: 'D-nee á€€á€œá€±á€¸á€¡á€á€á€ºá€œá€»á€¾á€±á€¬á€ºá€†á€•á€ºá€•á€¼á€¬á€›á€Šá€º (600ml)', brandName: 'D-nee', variant: 'Pink / Honey Star', unit: UNIT_RETAIL, costPrice: 5800, sellPrice: 7500, qty: 30 },
  { barcode: '2020000000242', origin: 'TH', category: 'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸', itemName: 'Babi Mild / Kodomo á€á€±á€«á€„á€ºá€¸á€œá€»á€¾á€±á€¬á€ºá€›á€Šá€º (400ml)', brandName: 'Babi Mild', variant: 'White Sakura', unit: UNIT_RETAIL, costPrice: 5600, sellPrice: 7200, qty: 26 },
  { barcode: '2020000000259', origin: 'TH', category: 'á€’á€­á€¯á€„á€ºá€•á€«áŠ á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸á€”á€¾á€„á€·á€º á€žá€”á€·á€ºá€›á€¾á€„á€ºá€¸á€›á€±á€¸', itemName: 'Pureen á€”á€­á€¯á€·á€˜á€°á€¸á€†á€±á€¸á€†á€•á€ºá€•á€¼á€¬á€›á€Šá€º (Liquid Cleanser)', brandName: 'Pureen', variant: '500ml Bottle', unit: UNIT_RETAIL, costPrice: 4800, sellPrice: 6500, qty: 24 },

  // á„á‹ á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸ (26-34)
  { barcode: '2020000000266', origin: 'TH', category: 'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸', itemName: 'Pigeon PPSU á€”á€­á€¯á€·á€˜á€°á€¸ (240ml / 8oz)', brandName: 'Pigeon', variant: 'Wide Neck / 240ml', unit: UNIT_RETAIL, costPrice: 18500, sellPrice: 24500, qty: 18 },
  { barcode: '2020000000273', origin: 'TH', category: 'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸', itemName: 'Natur á€”á€­á€¯á€·á€˜á€°á€¸á€žá€±á€¸ (120ml / 4oz)', brandName: 'Natur', variant: 'NB / 4oz', unit: UNIT_RETAIL, costPrice: 6500, sellPrice: 9000, qty: 24 },
  { barcode: '2020000000280', origin: 'TH', category: 'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸', itemName: 'Attoon á€”á€­á€¯á€·á€žá€®á€¸á€á€±á€«á€„á€ºá€¸ á€¡á€•á€­á€¯ (Silicone Nipple 2pcs)', brandName: 'Attoon', variant: 'Size S / 2pcs', unit: UNIT_PACK, costPrice: 2800, sellPrice: 4000, qty: 35 },
  { barcode: '2020000000297', origin: 'CN', category: 'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸', itemName: 'Avent / Tommee Tippee á€”á€­á€¯á€·á€˜á€°á€¸ (260ml)', brandName: 'Avent', variant: 'Natural / 260ml', unit: UNIT_RETAIL, costPrice: 16000, sellPrice: 21500, qty: 14 },
  { barcode: '2020000000303', origin: 'CN', category: 'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸', itemName: 'á€€á€œá€±á€¸á€•á€­á€¯á€€á€ºá€á€•á€ºá€›á€±á€—á€°á€¸ (Straw Sippy Cup 300ml)', brandName: 'HaoBaobei', variant: 'Blue / 300ml', unit: UNIT_RETAIL, costPrice: 5200, sellPrice: 7800, qty: 24 },
  { barcode: '2020000000310', origin: 'CN', category: 'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸', itemName: 'á€†á€®á€œá€®á€€á€½á€”á€º á€‘á€™á€„á€ºá€¸á€…á€¬á€¸á€›á€„á€ºá€€á€¬ (Silicone Baby Bib)', brandName: 'Bebe Amour', variant: 'Mint / Adjustable', unit: UNIT_RETAIL, costPrice: 3200, sellPrice: 5000, qty: 30 },
  { barcode: '2020000000327', origin: 'CN', category: 'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸', itemName: 'á€€á€œá€±á€¸á€•á€”á€ºá€¸á€€á€”á€ºá€œá€¯á€¶á€¸ + á€‡á€½á€”á€ºá€¸á€á€€á€ºá€›á€„á€ºá€¸ á€¡á€…á€¯á€¶ (Feeding Set)', brandName: 'Sanrio Kids', variant: 'Pink / 4pcs Set', unit: UNIT_SET, costPrice: 6800, sellPrice: 9800, qty: 20 },
  { barcode: '2020000000334', origin: 'TH', category: 'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸', itemName: 'á€á€»á€­á€¯á€œá€­á€™á€ºá€žá€®á€¸ (Silicone Pacifier + Clip)', brandName: 'Pigeon', variant: '0-6M / Clear', unit: UNIT_RETAIL, costPrice: 4500, sellPrice: 6500, qty: 25 },
  { barcode: '2020000000341', origin: 'CN', category: 'á€”á€­á€¯á€·á€˜á€°á€¸áŠ á€á€½á€€á€ºá€”á€¾á€„á€·á€º á€¡á€…á€¬á€€á€»á€½á€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸', itemName: 'á€”á€­á€¯á€·á€˜á€°á€¸á€†á€±á€¸á€˜á€›á€•á€ºá€›á€¾á€º á€¡á€…á€¯á€¶ (Bottle Brush 2-in-1)', brandName: 'á€›á€­á€¯á€¸á€›á€­á€¯á€¸á€á€¶á€†á€­á€•á€º', variant: 'Sponge + Nipple Brush', unit: UNIT_SET, costPrice: 2200, sellPrice: 3500, qty: 30 },

  // á…á‹ á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º (35-42)
  { barcode: '2020000000358', origin: 'CN', category: 'á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º', itemName: 'á€€á€œá€±á€¸á€á€¼á€±á€‘á€±á€¬á€€á€ºá€‘á€­á€”á€ºá€¸ á€–á€­á€”á€•á€º (Soft Walker Shoes)', brandName: 'Dr. Kong', variant: '14cm / White', unit: UNIT_PAIR, costPrice: 14500, sellPrice: 20500, qty: 16 },
  { barcode: '2020000000365', origin: 'CN', category: 'á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º', itemName: 'á€€á€œá€±á€¸á€Šá€¾á€•á€ºá€–á€­á€”á€•á€º/á€†á€”á€ºá€’á€²á€œá€º (Anti-Slip Sandal)', brandName: 'Bobdog', variant: 'Size 24 / Navy', unit: UNIT_PAIR, costPrice: 7500, sellPrice: 11000, qty: 22 },
  { barcode: '2020000000372', origin: 'TH', category: 'á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º', itemName: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€… á€œá€€á€ºá€¡á€­á€á€º + á€á€¼á€±á€¡á€­á€á€º á€¡á€…á€¯á€¶ (Mittens & Booties)', brandName: 'Papa', variant: 'NB / White-Blue', unit: UNIT_PAIR, costPrice: 2400, sellPrice: 3800, qty: 40 },
  { barcode: '2020000000389', origin: 'CN', category: 'á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º', itemName: 'á€€á€œá€±á€¸á€á€¼á€±á€¡á€­á€á€º á€á€»á€Šá€ºá€žá€¬á€¸ (á á€•á€«á€€á€„á€º = á… á€…á€¯á€¶)', brandName: 'Honeybaby', variant: '1-3Y / 5 Pairs', unit: UNIT_PACK, costPrice: 4800, sellPrice: 7000, qty: 25 },
  { barcode: '2020000000396', origin: 'CN', category: 'á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º', itemName: 'á€€á€œá€±á€¸á€”á€±á€€á€¬á€¦á€¸á€‘á€¯á€•á€º (Soft Cotton Bucket Hat)', brandName: 'Balabala', variant: '6-24M / Beige', unit: UNIT_RETAIL, costPrice: 4200, sellPrice: 6500, qty: 24 },
  { barcode: '2020000000402', origin: 'CN', category: 'á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º', itemName: 'á€†á€¶á€€á€œá€…á€ºá€”á€¾á€„á€·á€º á€á€±á€«á€„á€ºá€¸á€…á€Šá€ºá€¸á€€á€á€º (Hair Clip Card 12pcs)', brandName: 'Sanrio Kids', variant: 'Pastel / 12pcs Card', unit: UNIT_CARD, costPrice: 1800, sellPrice: 3000, qty: 45 },
  { barcode: '2020000000419', origin: 'CN', category: 'á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º', itemName: 'á€†á€¶á€€á€œá€…á€ºá€žá€±á€¸ (á á€á€¯ á€œá€€á€ºá€œá€®á€á€½á€²á€›á€±á€¬á€„á€ºá€¸)', brandName: 'Sanrio Kids', variant: 'Cute Bow / 1 pc', unit: UNIT_RETAIL, costPrice: 180, sellPrice: 400, qty: 120 },
  { barcode: '2020000000426', origin: 'CN', category: 'á€–á€­á€”á€•á€ºáŠ á€¦á€¸á€‘á€¯á€•á€ºáŠ á€á€¼á€±á€¡á€­á€á€ºá€”á€¾á€„á€·á€º á€†á€€á€ºá€…á€•á€º', itemName: 'á€€á€œá€±á€¸á€á€±á€«á€„á€ºá€¸á€…á€Šá€ºá€¸á€•á€”á€ºá€¸á€€á€¯á€¶á€¸ (Baby Headband)', brandName: 'á€›á€­á€¯á€¸á€›á€­á€¯á€¸á€á€¶á€†á€­á€•á€º', variant: '0-2Y / Cream', unit: UNIT_RETAIL, costPrice: 1200, sellPrice: 2200, qty: 35 },

  // á†á‹ á€¡á€­á€•á€ºá€šá€¬áŠ á€á€¼á€„á€ºá€‘á€±á€¬á€„á€ºá€”á€¾á€„á€·á€º á€œá€¾á€Šá€ºá€¸/á€á€»á€®á€€á€¼á€­á€¯á€¸ (43-47)
  { barcode: '2020000000433', origin: 'TH', category: 'á€¡á€­á€•á€ºá€šá€¬áŠ á€á€¼á€„á€ºá€‘á€±á€¬á€„á€ºá€”á€¾á€„á€·á€º á€œá€¾á€Šá€ºá€¸/á€á€»á€®á€€á€¼á€­á€¯á€¸', itemName: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€… á€™á€½á€±á€·á€šá€¬ + á€á€±á€«á€„á€ºá€¸á€¡á€¯á€¶á€¸ + á€–á€€á€ºá€œá€¯á€¶á€¸ á€¡á€…á€¯á€¶', brandName: 'Enfant', variant: 'NB / Blue Star', unit: UNIT_SET, costPrice: 32000, sellPrice: 42000, qty: 8 },
  { barcode: '2020000000440', origin: 'CN', category: 'á€¡á€­á€•á€ºá€šá€¬áŠ á€á€¼á€„á€ºá€‘á€±á€¬á€„á€ºá€”á€¾á€„á€·á€º á€œá€¾á€Šá€ºá€¸/á€á€»á€®á€€á€¼á€­á€¯á€¸', itemName: 'á€á€±á€«á€€á€ºá€žá€­á€™á€ºá€¸á€”á€­á€¯á€„á€º á€€á€œá€±á€¸á€á€¼á€„á€ºá€‘á€±á€¬á€„á€º (Pop-up Mosquito Net)', brandName: 'HaoBaobei', variant: 'Pink / Foldable', unit: UNIT_RETAIL, costPrice: 9500, sellPrice: 14000, qty: 15 },
  { barcode: '2020000000457', origin: 'TH', category: 'á€¡á€­á€•á€ºá€šá€¬áŠ á€á€¼á€„á€ºá€‘á€±á€¬á€„á€ºá€”á€¾á€„á€·á€º á€œá€¾á€Šá€ºá€¸/á€á€»á€®á€€á€¼á€­á€¯á€¸', itemName: 'á€›á€±á€…á€­á€¯á€á€¶ á€¡á€á€„á€ºá€¸á€–á€»á€¬ (Waterproof Changing Mat)', brandName: 'Papa', variant: '60x90cm / Yellow', unit: UNIT_RETAIL, costPrice: 5200, sellPrice: 7800, qty: 20 },
  { barcode: '2020000000464', origin: 'TH', category: 'á€¡á€­á€•á€ºá€šá€¬áŠ á€á€¼á€„á€ºá€‘á€±á€¬á€„á€ºá€”á€¾á€„á€·á€º á€œá€¾á€Šá€ºá€¸/á€á€»á€®á€€á€¼á€­á€¯á€¸', itemName: 'á€€á€œá€±á€¸á€á€»á€®á€€á€¼á€­á€¯á€¸ (Ergonomic Baby Carrier)', brandName: 'Cuddle Me', variant: 'Grey / Hip Seat', unit: UNIT_RETAIL, costPrice: 24000, sellPrice: 32500, qty: 10 },
  { barcode: '2020000000471', origin: 'CN', category: 'á€¡á€­á€•á€ºá€šá€¬áŠ á€á€¼á€„á€ºá€‘á€±á€¬á€„á€ºá€”á€¾á€„á€·á€º á€œá€¾á€Šá€ºá€¸/á€á€»á€®á€€á€¼á€­á€¯á€¸', itemName: 'á€€á€œá€±á€¸á€á€½á€”á€ºá€¸á€œá€¾á€Šá€ºá€¸ á€¡á€•á€±á€«á€·á€…á€¬á€¸ (Compact Stroller)', brandName: 'Bebe Amour', variant: 'Black / Foldable', unit: UNIT_RETAIL, costPrice: 92000, sellPrice: 118000, qty: 4 },

  // á‡á‹ á€¡á€›á€¯á€•á€ºáŠ á€•á€±á€«á€„á€ºá€’á€«á€”á€¾á€„á€·á€º á€¡á€žá€±á€¸á€…á€¬á€¸á€¡á€‘á€½á€±á€‘á€½á€± (48-54)
  { barcode: '2020000000488', origin: 'TH', category: 'á€¡á€›á€¯á€•á€ºáŠ á€•á€±á€«á€„á€ºá€’á€«á€”á€¾á€„á€·á€º á€¡á€žá€±á€¸á€…á€¬á€¸á€¡á€‘á€½á€±á€‘á€½á€±', itemName: 'Kodomo / D-nee á€€á€œá€±á€¸á€•á€±á€«á€„á€ºá€’á€«á€˜á€°á€¸ (180g)', brandName: 'Kodomo', variant: 'Gentle Pink', unit: UNIT_RETAIL, costPrice: 2800, sellPrice: 3900, qty: 35 },
  { barcode: '2020000000495', origin: 'CN', category: 'á€¡á€›á€¯á€•á€ºáŠ á€•á€±á€«á€„á€ºá€’á€«á€”á€¾á€„á€·á€º á€¡á€žá€±á€¸á€…á€¬á€¸á€¡á€‘á€½á€±á€‘á€½á€±', itemName: 'á€€á€­á€¯á€€á€ºá€…á€›á€¬ á€¡á€›á€¯á€•á€ºá€”á€¾á€„á€·á€º á€œá€€á€ºá€á€»á€½á€± (Teether & Rattle Set)', brandName: 'HaoBaobei', variant: 'BPA-Free / 6pcs', unit: UNIT_SET, costPrice: 5500, sellPrice: 8500, qty: 20 },
  { barcode: '2020000000501', origin: 'CN', category: 'á€¡á€›á€¯á€•á€ºáŠ á€•á€±á€«á€„á€ºá€’á€«á€”á€¾á€„á€·á€º á€¡á€žá€±á€¸á€…á€¬á€¸á€¡á€‘á€½á€±á€‘á€½á€±', itemName: 'á€€á€œá€±á€¸á€œá€€á€ºá€žá€Šá€ºá€¸á€Šá€¾á€•á€º á€¡á€á€­á€¯á€„á€ºá€¸á€‘á€­á€•á€º (Safety Nail Clipper)', brandName: 'á€›á€­á€¯á€¸á€›á€­á€¯á€¸á€á€¶á€†á€­á€•á€º', variant: 'Blue / Pink', unit: UNIT_RETAIL, costPrice: 1400, sellPrice: 2500, qty: 40 },
  { barcode: '2020000000518', origin: 'CN', category: 'á€¡á€›á€¯á€•á€ºáŠ á€•á€±á€«á€„á€ºá€’á€«á€”á€¾á€„á€·á€º á€¡á€žá€±á€¸á€…á€¬á€¸á€¡á€‘á€½á€±á€‘á€½á€±', itemName: 'á€”á€–á€°á€¸á€¡á€•á€°á€á€­á€¯á€„á€ºá€¸ á€’á€…á€ºá€‚á€»á€…á€ºá€á€šá€º (Digital Thermometer)', brandName: 'á€›á€­á€¯á€¸á€›á€­á€¯á€¸á€á€¶á€†á€­á€•á€º', variant: 'Soft Tip / LCD', unit: UNIT_RETAIL, costPrice: 4200, sellPrice: 6500, qty: 25 },
  { barcode: '2020000000525', origin: 'TH', category: 'á€¡á€›á€¯á€•á€ºáŠ á€•á€±á€«á€„á€ºá€’á€«á€”á€¾á€„á€·á€º á€¡á€žá€±á€¸á€…á€¬á€¸á€¡á€‘á€½á€±á€‘á€½á€±', itemName: 'á€€á€œá€±á€¸á€”á€¬á€¸á€žá€”á€·á€º á€”á€¬á€¸á€€á€¼á€•á€ºá€á€¶á€žá€±á€¸ (Baby Cotton Buds)', brandName: 'Pureen', variant: '150 Tips / Box', unit: UNIT_RETAIL, costPrice: 1800, sellPrice: 2800, qty: 45 },
  { barcode: '2020000000532', origin: 'CN', category: 'á€¡á€›á€¯á€•á€ºáŠ á€•á€±á€«á€„á€ºá€’á€«á€”á€¾á€„á€·á€º á€¡á€žá€±á€¸á€…á€¬á€¸á€¡á€‘á€½á€±á€‘á€½á€±', itemName: 'á€€á€œá€±á€¸á€¡á€á€á€ºá€™á€­á€¯á€¸á€€á€¬á€¡á€„á€ºá€¹á€€á€»á€® (Kids Raincoat)', brandName: 'Disney Baby', variant: '2-5Y / Yellow', unit: UNIT_RETAIL, costPrice: 6500, sellPrice: 9800, qty: 18 },
  { barcode: '2020000000549', origin: 'CN', category: 'á€¡á€›á€¯á€•á€ºáŠ á€•á€±á€«á€„á€ºá€’á€«á€”á€¾á€„á€·á€º á€¡á€žá€±á€¸á€…á€¬á€¸á€¡á€‘á€½á€±á€‘á€½á€±', itemName: 'á€™á€½á€±á€¸á€€á€„á€ºá€¸á€… á€•á€…á€¹á€…á€Šá€ºá€¸á€‘á€Šá€·á€ºá€¡á€­á€á€º (Diaper Mom Bag)', brandName: 'Bebe Amour', variant: 'Khaki / Large', unit: UNIT_RETAIL, costPrice: 18000, sellPrice: 25000, qty: 12 }
];

const ORIGIN_LABEL = { TH: 'ðŸ‡¹ðŸ‡­ á€‘á€­á€¯á€„á€ºá€¸', CN: 'ðŸ‡¨ðŸ‡³ á€á€›á€¯á€á€º', MM: 'ðŸ‡²ðŸ‡² á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸' };
const formatKs = (n) => Number(n || 0).toLocaleString('en-US') + ' Ks';
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const monthStartISO = () => todayISO().slice(0, 8) + '01';
const uid = (p = 'id') => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const voucherNoFor = (bIdx) => `INV-KD${bIdx}-${Date.now().toString().slice(-6)}`;

function daysUntil(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [ty, tm, td] = todayISO().split('-').map(Number);
  const [ey, em, ed] = isoDate.split('-').map(Number);
  return Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td)) / 86400000);
}

function makeOrderTicketCode(existingOrders = []) {
  const used = new Set((Array.isArray(existingOrders) ? existingOrders : []).map((r) => String(r.ticketCode || '').trim().toUpperCase()).filter(Boolean));
  for (let i = 0; i < 200; i++) {
    const code = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    if (!used.has(code)) return code;
  }
  return `ORD-${String(Date.now()).slice(-6)}`;
}

// ============================================================================
// Bluetooth ESC/POS & Universal Receipt Printer Engine
// ============================================================================
let btCharacteristic = null;

async function connectBluetoothPrinter() {
  if (!navigator.bluetooth) {
    throw new Error('Bluetooth Direct á€™á€›á€•á€« â€” "Wi-Fi / USB / Android Printer" á€á€œá€¯á€á€ºá€€á€­á€¯ á€žá€¯á€¶á€¸á€•á€«');
  }
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: [
      '000018f0-0000-1000-8000-00805f9b34fb',
      '49535343-fe7d-4ae5-8fa9-9fafd205e455',
      'e7810a71-73ae-499d-8c15-faa9aef0c3f2'
    ]
  });
  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();
  for (const service of services) {
    const chars = await service.getCharacteristics();
    for (const ch of chars) {
      if (ch.properties.write || ch.properties.writeWithoutResponse) {
        btCharacteristic = ch;
        return device.name || 'Bluetooth Printer';
      }
    }
  }
  throw new Error('BLE Printer Characteristic á€™á€á€½á€±á€·á€•á€« â€” System Print á€€á€­á€¯ á€¡á€žá€¯á€¶á€¸á€•á€¼á€¯á€•á€«');
}

async function printEscPosBluetooth(receiptText) {
  if (!btCharacteristic) await connectBluetoothPrinter();
  const encoder = new TextEncoder();
  const initBytes = new Uint8Array([0x1b, 0x40]);
  const bodyBytes = encoder.encode(receiptText + '\n\n\n');
  const cutBytes = new Uint8Array([0x1d, 0x56, 0x41, 0x10]);
  const full = new Uint8Array(initBytes.length + bodyBytes.length + cutBytes.length);
  full.set(initBytes, 0);
  full.set(bodyBytes, initBytes.length);
  full.set(cutBytes, initBytes.length + bodyBytes.length);
  for (let i = 0; i < full.length; i += 100) {
    const chunk = full.slice(i, i + 100);
    if (btCharacteristic.properties.writeWithoutResponse) {
      await btCharacteristic.writeValueWithoutResponse(chunk);
    } else {
      await btCharacteristic.writeValue(chunk);
    }
  }
}

function buildReceiptPlainText(bizName, branchName, branchPhone, v) {
  const lines = [
    '================================',
    `       ${bizName}`,
    `       ${branchName}`,
    branchPhone ? `       Tel: ${branchPhone}` : '',
    '================================',
    `Voucher : ${v.voucherNo}`,
    `Date    : ${v.date} ${v.time || ''}`,
    `Customer: ${v.customerName}`,
    `Payment : ${v.paymentMethod}`,
    v.note ? `Note    : ${v.note}` : '',
    '--------------------------------'
  ].filter(Boolean);
  (v.items || []).forEach((it) => {
    lines.push(`${it.itemName} (${it.brandName}${it.variant ? ' - ' + it.variant : ''})`);
    if (it.barcode) lines.push(`  [${it.barcode}]`);
    lines.push(`  ${it.qty} x ${Number(it.sellPrice).toLocaleString()} = ${(it.qty * it.sellPrice).toLocaleString()} Ks`);
  });
  lines.push('--------------------------------');
  if (Number(v.discount || 0) > 0) lines.push(`Discount: -${Number(v.discount).toLocaleString()} Ks`);
  lines.push(`TOTAL   : ${Number(v.totalAmount).toLocaleString()} Ks`);
  if (Number(v.receivedAmount || 0) > 0) {
    lines.push(`Paid    : ${Number(v.receivedAmount).toLocaleString()} Ks`);
    lines.push(`Change  : ${Math.max(0, Number(v.receivedAmount) - Number(v.totalAmount)).toLocaleString()} Ks`);
  }
  lines.push('================================');
  lines.push('   á€á€šá€ºá€šá€°á€¡á€¬á€¸á€•á€±á€¸á€™á€¾á€¯ á€€á€»á€±á€¸á€‡á€°á€¸á€á€„á€ºá€•á€«á€žá€Šá€º');
  lines.push('================================');
  return lines.join('\n');
}

// ============================================================================
// Auth & Multi-Tenant SaaS Subscription (Instant Offline Fallback)
// ============================================================================
const SESSION_KEY = 'kidspos_session';
const TENANTS_KEY = 'kidspos_tenants';

async function resolveProfile(user) {
  const email = (user.email || '').trim().toLowerCase();
  if (email === FOUNDER_EMAIL.toLowerCase()) {
    return {
      email,
      displayName: user.displayName || 'App Founder',
      role: 'founder',
      tenantId: 'founder_master',
      assignedBranchId: 'all_shops',
      tenant: { tenantId: 'founder_master', businessName: 'Simple Kids POS (Founder)', ownerEmail: email, planStatus: 'active', expireDate: '2099-12-31' }
    };
  }
  const cached = localStorage.getItem(`kids_prof_${email}`);
  if (isFirebaseConfigured && db && navigator.onLine) {
    try {
      const fetchCloudProfile = Promise.race([
        (async () => {
          const uRef = doc(db, 'users', email);
          const uSnap = await getDoc(uRef);
          if (uSnap.exists()) {
            const uData = uSnap.data();
            const tSnap = await getDoc(doc(db, 'tenants', uData.tenantId));
            const tenant = tSnap.exists() ? tSnap.data() : null;
            const prof = { ...uData, email, displayName: user.displayName || email, tenant };
            localStorage.setItem(`kids_prof_${email}`, JSON.stringify(prof));
            return prof;
          }
          const tid = `tenant_${email.replace(/[^a-z0-9]/g, '_')}`;
          const exp = new Date();
          exp.setDate(exp.getDate() + 30);
          const newTenant = { tenantId: tid, businessName: `${user.displayName || 'á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€ºá€†á€­á€¯á€„á€º'} POS`, ownerEmail: email, planStatus: 'active', expireDate: exp.toISOString().slice(0, 10) };
          const newUser = { email, role: 'owner', tenantId: tid, assignedBranchId: 'all_shops' };
          await setDoc(doc(db, 'tenants', tid), newTenant);
          await setDoc(uRef, newUser);
          const prof = { ...newUser, displayName: user.displayName || email, tenant: newTenant };
          localStorage.setItem(`kids_prof_${email}`, JSON.stringify(prof));
          return prof;
        })(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('profile_timeout')), 3500))
      ]);
      return await fetchCloudProfile;
    } catch (err) {
      console.warn('Firestore profile offline/timeout fallback:', err);
    }
  }
  if (cached) return JSON.parse(cached);
  const localTid = `tenant_${email.replace(/[^a-z0-9]/g, '_')}`;
  return {
    email,
    displayName: user.displayName || email,
    role: 'owner',
    tenantId: localTid,
    assignedBranchId: 'all_shops',
    tenant: { tenantId: localTid, businessName: 'á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€ºá€†á€­á€¯á€„á€º POS', ownerEmail: email, planStatus: 'active', expireDate: '2027-12-31' }
  };
}

async function fetchTenants() {
  if (isFirebaseConfigured && db && navigator.onLine) {
    try {
      const snap = await Promise.race([
        getDocs(collection(db, 'tenants')),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3500))
      ]);
      const list = snap.docs.map((d) => d.data());
      localStorage.setItem(TENANTS_KEY, JSON.stringify(list));
      return list;
    } catch (e) { console.warn(e); }
  }
  return JSON.parse(localStorage.getItem(TENANTS_KEY) || '[]');
}

// ============================================================================
// Multi-Branch Kids Store (0ms Non-Blocking Offline Writes + Sync Queue)
// ============================================================================
class KidsStore {
  constructor(profile, onUpdate) {
    this.profile = profile;
    this.tenantId = profile.tenantId;
    this.onUpdate = onUpdate;
    this.activeBranch = (profile.role === 'manager' || profile.role === 'staff') ? (profile.assignedBranchId || 'shop_1') : 'shop_1';
    this.state = {
      branches: [],
      inventory: [],
      sales: [],
      purchases: [],
      expenses: [],
      transfers: [],
      receivables: [],
      damages: [],
      orders: [],
      customBrands: [...KIDS_BRANDS],
      customCategories: [...KIDS_CATEGORIES],
      ownerPin: profile.tenant?.ownerPin || '1234',
      cart: [],
      heldOrders: []
    };
    this.unsubs = [];

    const saved = localStorage.getItem(`kids_data_${this.tenantId}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        this.state = {
          ...this.state,
          ...parsed,
          damages: Array.isArray(parsed.damages) ? parsed.damages : [],
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          heldOrders: Array.isArray(parsed.heldOrders) ? parsed.heldOrders : [],
          customBrands: parsed.customBrands?.length ? parsed.customBrands : [...KIDS_BRANDS],
          customCategories: parsed.customCategories?.length ? parsed.customCategories : [...KIDS_CATEGORIES],
          ownerPin: parsed.ownerPin || profile.tenant?.ownerPin || '1234',
          cart: []
        };
      } catch (e) {
        console.warn('localStorage parse fallback:', e);
      }
    }
    this.seedDefaults();
    this.bindCloud();
    if (navigator.onLine) this.flushOfflineQueue();
  }

  save(skipRender = false) {
    const { cart, ...rest } = this.state;
    try {
      localStorage.setItem(`kids_data_${this.tenantId}`, JSON.stringify(rest));
    } catch (e) {
      console.warn('localStorage quota:', e);
    }
    if (!skipRender && typeof this.onUpdate === 'function') this.onUpdate(false);
  }

  enqueueSync(op) {
    const qKey = `kids_sync_q_${this.tenantId}`;
    const q = JSON.parse(localStorage.getItem(qKey) || '[]');
    const filtered = q.filter((item) => !(item.col === op.col && item.id === op.id));
    filtered.push({ ...op, ts: Date.now() });
    localStorage.setItem(qKey, JSON.stringify(filtered));
  }

  dequeueSync(col, id) {
    const qKey = `kids_sync_q_${this.tenantId}`;
    const q = JSON.parse(localStorage.getItem(qKey) || '[]');
    const filtered = q.filter((item) => !(item.col === col && item.id === id));
    localStorage.setItem(qKey, JSON.stringify(filtered));
  }

  getPendingQueue() {
    return JSON.parse(localStorage.getItem(`kids_sync_q_${this.tenantId}`) || '[]');
  }

  async flushOfflineQueue() {
    if (!isFirebaseConfigured || !db || !navigator.onLine) return;
    const pending = this.getPendingQueue();
    if (pending.length === 0) return;
    for (const op of pending) {
      try {
        const fsCol = op.col === 'tenants' ? 'tenants' : `kids_${op.col}`;
        if (op.type === 'put') {
          await setDoc(doc(db, fsCol, op.id), op.payload, { merge: true });
        } else if (op.type === 'remove') {
          await deleteDoc(doc(db, fsCol, op.id));
        }
        this.dequeueSync(op.col, op.id);
      } catch (e) {
        console.warn('Sync pending retry:', op.col, op.id);
      }
    }
    if (typeof this.onUpdate === 'function') this.onUpdate(true);
  }

  updateOwnerPassword(newPass) {
    const cleanPass = String(newPass || '').trim();
    this.state.ownerPin = cleanPass;
    this.save();
    if (isFirebaseConfigured && db && this.tenantId !== 'founder_master') {
      this.enqueueSync({ type: 'put', col: 'tenants', id: this.tenantId, payload: { ownerPin: cleanPass } });
      if (navigator.onLine) {
        setDoc(doc(db, 'tenants', this.tenantId), { ownerPin: cleanPass }, { merge: true })
          .then(() => this.dequeueSync('tenants', this.tenantId))
          .catch(() => {});
      }
    }
  }

  put(col, id, data) {
    const payload = { ...data, id, tenantId: this.tenantId };
    const list = this.state[col] || [];
    const idx = list.findIndex((x) => x.id === id);
    if (idx >= 0) list[idx] = payload; else list.unshift(payload);
    this.state[col] = [...list];
    this.save();

    if (isFirebaseConfigured && db) {
      this.enqueueSync({ type: 'put', col, id, payload });
      if (navigator.onLine) {
        setDoc(doc(db, `kids_${col}`, id), payload, { merge: true })
          .then(() => this.dequeueSync(col, id))
          .catch(() => {});
      }
    }
  }

  remove(col, id) {
    this.state[col] = (this.state[col] || []).filter((x) => x.id !== id);
    this.save();

    if (isFirebaseConfigured && db) {
      this.enqueueSync({ type: 'remove', col, id });
      if (navigator.onLine) {
        deleteDoc(doc(db, `kids_${col}`, id))
          .then(() => this.dequeueSync(col, id))
          .catch(() => {});
      }
    }
  }

  seedDefaults() {
    const seedFlag = `kids_seeded_v1_${this.tenantId}`;
    if (this.state.branches.length === 0 && !localStorage.getItem(seedFlag)) {
      for (let i = 0; i < DEFAULT_BRANCHES.length; i++) {
        const b = DEFAULT_BRANCHES[i];
        this.put('branches', `${this.tenantId}_${b.id}`, {
          branchId: b.id, order: i + 1, name: b.name, address: b.address, phone: b.phone
        });
      }
    }
    if (this.state.inventory.length === 0 && !localStorage.getItem(seedFlag)) {
      for (const b of DEFAULT_BRANCHES) {
        for (let i = 0; i < FULL_KIDS_PRESET.length; i++) {
          const item = FULL_KIDS_PRESET[i];
          const qty = b.id === 'shop_1' ? item.qty : Math.max(4, Math.floor(item.qty * 0.5));
          this.put('inventory', `${this.tenantId}_${b.id}_kid_${i}`, { branchId: b.id, ...item, expiryDate: '', qty });
        }
      }
    }
    localStorage.setItem(seedFlag, '1');
  }

  bindCloud() {
    if (!isFirebaseConfigured || !db) return;
    if (this.tenantId !== 'founder_master') {
      this.unsubs.push(onSnapshot(doc(db, 'tenants', this.tenantId), (snap) => {
        if (snap.exists() && snap.data().ownerPin && !this.getPendingQueue().some((p) => p.col === 'tenants')) {
          this.state.ownerPin = snap.data().ownerPin;
          this.save(true);
          if (typeof this.onUpdate === 'function') this.onUpdate(true);
        }
      }, (err) => console.warn(err)));
    }
    ['branches', 'inventory', 'sales', 'purchases', 'expenses', 'transfers', 'receivables', 'damages', 'orders'].forEach((col) => {
      const q = query(collection(db, `kids_${col}`), where('tenantId', '==', this.tenantId));
      this.unsubs.push(onSnapshot(q, (snap) => {
        if (this.getPendingQueue().some((p) => p.col === col)) return;
        if (!snap.empty || localStorage.getItem(`kids_seeded_v1_${this.tenantId}`)) {
          const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (col === 'branches') docs.sort((a, b) => (a.order || 99) - (b.order || 99));
          this.state[col] = docs;
          this.save(true);
          if (typeof this.onUpdate === 'function') this.onUpdate(true);
        }
      }, (err) => console.warn(err)));
    });
  }

  getBranches() {
    if (this.state.branches.length > 0) {
      return [...this.state.branches].sort((a, b) => (a.order || 99) - (b.order || 99));
    }
    return DEFAULT_BRANCHES.map((b, i) => ({ branchId: b.id, order: i + 1, name: b.name, address: b.address, phone: b.phone }));
  }

  getBranchName(bId) {
    if (bId === 'all_shops') return 'á€•á€±á€«á€„á€ºá€¸á€á€»á€¯á€•á€º (á€†á€­á€¯á€„á€ºá€¡á€¬á€¸á€œá€¯á€¶á€¸)';
    const found = this.getBranches().find((b) => b.branchId === bId);
    return found ? found.name : bId;
  }

  getExpiringCount(bId) {
    return this.state.inventory
      .filter((i) => (bId === 'all_shops' ? true : i.branchId === bId))
      .filter((i) => { const d = daysUntil(i.expiryDate); return d !== null && d <= 45; }).length;
  }

  getPendingOrderCount(bId) {
    return (this.state.orders || []).filter((o) => (bId === 'all_shops' ? true : o.branchId === bId) && o.status !== 'done').length;
  }

  getSummary(start, end) {
    const inRange = (d) => (!start || d >= start) && (!end || d <= end);
    const calc = (bId) => {
      const sList = this.state.sales.filter((s) => s.branchId === bId && inRange(s.date));
      const eList = this.state.expenses.filter((e) => e.branchId === bId && inRange(e.date));
      const dList = (this.state.damages || []).filter((dm) => dm.branchId === bId && inRange(dm.date));
      const rList = this.state.receivables.filter((r) => r.branchId === bId && Number(r.balance || 0) > 0);
      const iList = this.state.inventory.filter((i) => i.branchId === bId);
      const sales = sList.reduce((a, s) => a + Number(s.totalAmount || 0), 0);
      const cogs = sList.reduce((a, s) => a + Number(s.totalCost || 0), 0);
      const expenses = eList.reduce((a, e) => a + Number(e.amount || 0), 0);
      const damageCost = dList.reduce((a, dm) => a + Number(dm.totalLoss || 0), 0);
      const receivables = rList.reduce((a, r) => a + Number(r.balance || 0), 0);
      const stockQty = iList.reduce((a, i) => a + Number(i.qty || 0), 0);
      return { sales, cogs, expenses, damageCost, receivables, stockQty, netProfit: sales - cogs - expenses - damageCost };
    };
    const branches = this.getBranches();
    const map = {};
    const total = { sales: 0, cogs: 0, expenses: 0, damageCost: 0, receivables: 0, stockQty: 0, netProfit: 0 };
    branches.forEach((b) => {
      const m = calc(b.branchId);
      map[b.branchId] = m;
      total.sales += m.sales; total.cogs += m.cogs; total.expenses += m.expenses;
      total.damageCost += m.damageCost; total.receivables += m.receivables;
      total.stockQty += m.stockQty; total.netProfit += m.netProfit;
    });
    map.all_shops = total;
    return map;
  }
}

// ============================================================================
// Multi-Sheet Excel Export (.xlsx)
// ============================================================================
async function exportExcel(store, start, end) {
  const wb = XLSX.utils.book_new();
  const branches = store.getBranches();
  const sum = store.getSummary(start, end);

  const s1Rows = [
    [`${store.profile?.tenant?.businessName || 'Simple Kids POS'} - á€•á€±á€«á€„á€ºá€¸á€á€»á€¯á€•á€ºá€…á€¬á€›á€„á€ºá€¸ (${start} ~ ${end})`],
    [],
    ['á€…á€¬á€›á€„á€ºá€¸á€á€±á€«á€„á€ºá€¸á€…á€‰á€º', ...branches.map((b) => b.name), 'á€•á€±á€«á€„á€ºá€¸á€á€»á€¯á€•á€º (á€…á€¯á€…á€¯á€•á€±á€«á€„á€ºá€¸)'],
    ['á€…á€¯á€…á€¯á€•á€±á€«á€„á€ºá€¸ á€›á€±á€¬á€„á€ºá€¸á€›á€„á€½á€± (Sales)', ...branches.map((b) => sum[b.branchId]?.sales || 0), sum.all_shops.sales],
    ['á€€á€¯á€”á€ºá€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€›á€„á€ºá€¸ (COGS)', ...branches.map((b) => sum[b.branchId]?.cogs || 0), sum.all_shops.cogs],
    ['á€¡á€‘á€½á€±á€‘á€½á€±á€¡á€žá€¯á€¶á€¸á€…á€›á€­á€á€º (Expenses)', ...branches.map((b) => sum[b.branchId]?.expenses || 0), sum.all_shops.expenses],
    ['á€•á€»á€€á€ºá€…á€®á€¸/á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º á€†á€¯á€¶á€¸á€›á€¾á€¯á€¶á€¸á€™á€¾á€¯ (Damage)', ...branches.map((b) => sum[b.branchId]?.damageCost || 0), sum.all_shops.damageCost],
    ['á€¡á€€á€¼á€½á€±á€¸á€›á€›á€”á€ºá€€á€»á€”á€º (Receivables)', ...branches.map((b) => sum[b.branchId]?.receivables || 0), sum.all_shops.receivables],
    ['á€œá€€á€ºá€€á€»á€”á€ºá€•á€…á€¹á€…á€Šá€ºá€¸ (Stock Qty)', ...branches.map((b) => sum[b.branchId]?.stockQty || 0), sum.all_shops.stockQty],
    ['á€¡á€žá€¬á€¸á€á€„á€ºá€¡á€™á€¼á€á€º (Net Profit)', ...branches.map((b) => sum[b.branchId]?.netProfit || 0), sum.all_shops.netProfit]
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s1Rows), 'á€•á€±á€«á€„á€ºá€¸á€á€»á€¯á€•á€ºá€…á€¬á€›á€„á€ºá€¸');

  const inRange = (d) => (!start || d >= start) && (!end || d <= end);
  branches.forEach((b, idx) => {
    const sheetTitle = `${b.name} (${idx + 1})`.slice(0, 30);
    const rows = [[`${b.name} (${start} ~ ${end})`], [], ['Barcode', 'á€”á€­á€¯á€„á€ºá€„á€¶', 'á€¡á€¯á€•á€ºá€…á€¯', 'á€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€™á€Šá€º', 'á€á€¶á€†á€­á€•á€º', 'á€¡á€žá€€á€º/á€†á€­á€¯á€’á€º/á€¡á€›á€±á€¬á€„á€º', 'á€šá€°á€”á€…á€º', 'á€¡á€›á€„á€ºá€¸á€ˆá€±á€¸', 'á€›á€±á€¬á€„á€ºá€¸á€ˆá€±á€¸', 'á€œá€€á€ºá€€á€»á€”á€º', 'á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€›á€€á€º']];
    store.state.inventory.filter((i) => i.branchId === b.branchId).forEach((i) => {
      rows.push([i.barcode || '', ORIGIN_LABEL[i.origin] || i.origin || '', i.category || '', i.itemName, i.brandName, i.variant || '', i.unit, i.costPrice, i.sellPrice, i.qty, i.expiryDate || '']);
    });
    rows.push([], ['á€›á€€á€ºá€…á€½á€²', 'á€˜á€±á€¬á€„á€ºá€á€»á€¬', 'á€á€šá€ºá€žá€°', 'á€•á€±á€¸á€á€»á€±á€™á€¾á€¯', 'á€›á€±á€¬á€„á€ºá€¸á€›á€„á€½á€±', 'á€¡á€™á€¼á€á€º', 'á€•á€…á€¹á€…á€Šá€ºá€¸á€™á€»á€¬á€¸', 'á€™á€¾á€á€ºá€á€»á€€á€º']);
    store.state.sales.filter((s) => s.branchId === b.branchId && inRange(s.date)).forEach((s) => {
      const itemDesc = (s.items || []).map((it) => `${it.itemName}x${it.qty}`).join(', ');
      rows.push([s.date, s.voucherNo, s.customerName, s.paymentMethod, s.totalAmount, s.profit, itemDesc, s.note || '']);
    });
    rows.push([], ['á€›á€€á€ºá€…á€½á€²', 'Barcode', 'á€¡á€á€„á€ºá€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€™á€Šá€º', 'á€á€¶á€†á€­á€•á€º', 'á€šá€°á€”á€…á€º', 'á€¡á€›á€±á€¡á€á€½á€€á€º', 'á€…á€¯á€…á€¯á€•á€±á€«á€„á€ºá€¸á€¡á€›á€„á€ºá€¸']);
    store.state.purchases.filter((p) => p.branchId === b.branchId && inRange(p.date)).forEach((p) => {
      rows.push([p.date, p.barcode || '', p.itemName, p.brandName, p.unit, p.qty, p.totalCost]);
    });
    rows.push([], ['á€›á€€á€ºá€…á€½á€²', 'á€œá€€á€ºá€™á€¾á€á€ºá€€á€¯á€’á€º', 'á€–á€±á€¬á€€á€ºá€žá€Šá€º', 'á€¡á€±á€¬á€ºá€’á€«/á€œá€²á€œá€¾á€šá€º á€¡á€€á€¼á€±á€¬á€„á€ºá€¸á€¡á€›á€¬', 'á€€á€»á€žá€„á€·á€ºá€„á€½á€±', 'á€…á€›á€”á€º', 'á€¡á€á€¼á€±á€¡á€”á€±']);
    (store.state.orders || []).filter((o) => o.branchId === b.branchId && inRange(o.date)).forEach((o) => {
      rows.push([o.date, o.ticketCode || '', o.customerName, o.description, o.totalFee, o.deposit, o.status === 'done' ? 'á€•á€¼á€®á€¸á€…á€®á€¸' : 'á€€á€»á€”á€ºá€›á€¾á€­']);
    });
    rows.push([], ['á€›á€€á€ºá€…á€½á€²', 'á€•á€»á€€á€ºá€…á€®á€¸/á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º á€•á€…á€¹á€…á€Šá€ºá€¸', 'á€¡á€€á€¼á€±á€¬á€„á€ºá€¸á€¡á€›á€„á€ºá€¸', 'á€¡á€›á€±á€¡á€á€½á€€á€º', 'á€†á€¯á€¶á€¸á€›á€¾á€¯á€¶á€¸á€á€”á€ºá€–á€­á€¯á€¸']);
    (store.state.damages || []).filter((dm) => dm.branchId === b.branchId && inRange(dm.date)).forEach((dm) => {
      rows.push([dm.date, dm.itemName, dm.reason, dm.qty, dm.totalLoss]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), sheetTitle);
  });

  const fileName = `SimpleKidsPOS_${todayISO()}.xlsx`;
  if (Capacitor.isNativePlatform()) {
    const b64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
    const saved = await Filesystem.writeFile({ path: fileName, data: b64, directory: Directory.Cache });
    await Share.share({ title: fileName, url: saved.uri, dialogTitle: 'Excel á€–á€­á€¯á€„á€º á€žá€­á€™á€ºá€¸á€†á€Šá€ºá€¸á€›á€”á€º' });
  } else {
    XLSX.writeFile(wb, fileName);
  }
}

// ============================================================================
// UI Controller, Global Hardware Scanner & Keyboard-Safe Rendering
// ============================================================================
const root = document.getElementById('app');
let profile = null;
let store = null;
let tab = 'pos';
let previewPOS = false;
let tenants = [];
let qProd = '';
let qInv = '';
let qOrd = '';
let selectedCat = 'ALL';
let selectedOrigin = 'ALL'; // 'ALL' | 'TH' | 'CN' | 'MM'
let invFilterMode = 'ALL';  // 'ALL' | 'LOW' | 'EXP' | 'NOBC'
let rStart = monthStartISO();
let rEnd = todayISO();
let loginErrMsg = '';
let uiRoleMode = 'owner';
let priceCheckMode = false;
let renderDeferred = false;
let hwScanner = null;
let deviceLayoutMode = window.innerWidth >= 820 ? 'tablet' : 'phone';

function applyDeviceLayoutMode() {
  document.body.classList.remove('phone-mode', 'tablet-mode');
  document.body.classList.add(deviceLayoutMode === 'tablet' ? 'tablet-mode' : 'phone-mode');
}
applyDeviceLayoutMode();

function isTypingInField() {
  const el = document.activeElement;
  if (!el || !root.contains(el)) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select';
}

// Defer cloud snapshot DOM rebuilds while typing or modal is open (Zero Keyboard Bug)
function handleStoreUpdate(isFromCloud = false) {
  if (isFromCloud && (isTypingInField() || document.querySelector('.modal-backdrop'))) {
    renderDeferred = true;
    return;
  }
  render();
}

document.addEventListener('focusout', () => {
  setTimeout(() => {
    if (renderDeferred && !isTypingInField() && !document.querySelector('.modal-backdrop')) {
      renderDeferred = false;
      render();
    }
  }, 150);
});

window.addEventListener('online', () => {
  if (store) {
    store.flushOfflineQueue();
    toast('ðŸŸ¢ Internet á€•á€¼á€”á€ºá€á€»á€­á€á€ºá€†á€€á€ºá€•á€¼á€®á€¸ á€…á€¬á€›á€„á€ºá€¸á€™á€»á€¬á€¸ Sync á€á€„á€ºá€”á€±á€•á€«á€žá€Šá€º');
  }
  if (!isTypingInField()) render();
});

window.addEventListener('offline', () => {
  toast('ðŸŸ¡ Offline Mode â€” Barcode Scan á€”á€¾á€„á€·á€º á€¡á€›á€±á€¬á€„á€ºá€¸á€€á€­á€¯ á€†á€€á€ºá€œá€€á€ºá€žá€¯á€¶á€¸á€”á€­á€¯á€„á€ºá€•á€«á€žá€Šá€º');
  if (!isTypingInField()) render();
});

function toast(msg) {
  const old = document.querySelector('.toast');
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

document.addEventListener('pointerdown', unlockScanAudio, { once: true });

function initHardwareScanner() {
  if (hwScanner) hwScanner.destroy();
  hwScanner = createHardwareScannerListener({
    getPrefs: loadScanPrefs,
    onScan: (code, meta) => {
      if (!profile || !store) return;
      if (profile.role === 'founder' && !previewPOS) return;
      if (profile.tenant?.planStatus === 'expired') return;
      if (document.querySelector('.modal-backdrop')) return;
      handleGlobalBarcodeScan(code, { source: 'hardware', ...meta });
    }
  });
}
initHardwareScanner();

async function handleGlobalBarcodeScan(rawCode, meta = {}) {
  const code = normalizeBarcode(rawCode);
  if (!code) return;
  if (meta.hadMyanmar || containsMyanmarDigits(rawCode)) {
    toast('â„¹ï¸ á€™á€¼á€”á€ºá€™á€¬á€‚á€á€”á€ºá€¸á€€á€­á€¯ English 0-9 á€¡á€–á€¼á€…á€º á€¡á€œá€­á€¯á€¡á€œá€»á€±á€¬á€€á€º á€•á€¼á€±á€¬á€„á€ºá€¸á€–á€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
  }

  // Handle Pre-Order / Gift Box Ticket Barcode (ORD-XXXXXX)
  if (/^ORD-[A-Z0-9]+$/i.test(code)) {
    const upper = code.toUpperCase();
    const matchOrder = (store.state.orders || []).find(
      (o) => String(o.ticketCode || '').trim().toUpperCase() === upper
    );
    if (!matchOrder) {
      playScanSound('warn');
      toast(`âš ï¸ á€¡á€±á€¬á€ºá€’á€«á€œá€€á€ºá€™á€¾á€á€º (${upper}) á€™á€á€½á€±á€·á€•á€«`);
      return;
    }
    if (meta.source === 'camera') await stopActiveCameraScanner();
    if (matchOrder.status === 'done') {
      playScanSound('warn');
      toast(`â„¹ï¸ á€œá€€á€ºá€™á€¾á€á€º (${upper}) á€„á€½á€±á€›á€¾á€„á€ºá€¸á€•á€¼á€®á€¸á€–á€¼á€…á€ºá€•á€«á€žá€Šá€º`);
      return;
    }
    playScanSound('ok');
    openOrderSettleModal(matchOrder);
    return;
  }

  if (store.activeBranch === 'all_shops') {
    playScanSound('warn');
    toast('Barcode á€–á€á€ºá€›á€”á€º á€¡á€•á€±á€«á€ºá€˜á€¬á€¸á€™á€¾ á€†á€­á€¯á€„á€ºá€á€½á€²á€á€…á€ºá€á€¯á€á€¯á€€á€­á€¯ á€›á€½á€±á€¸á€•á€«');
    return;
  }
  if (tab === 'inv') handleInventoryBarcodeScan(code);
  else handlePosBarcodeScan(code, meta);
}

function addItemToCart(it) {
  if (!it) return;
  const ex = store.state.cart.find((x) => x.invId === it.id);
  if (ex) ex.qty += 1;
  else {
    store.state.cart.push({
      invId: it.id,
      barcode: it.barcode || '',
      itemName: it.itemName,
      brandName: it.brandName,
      variant: it.variant || '',
      origin: it.origin || '',
      unit: it.unit,
      costPrice: Number(it.costPrice || 0),
      sellPrice: Number(it.sellPrice || 0),
      qty: 1
    });
  }
  if (tab === 'pos' && typeof window.__updateKidsCart === 'function') {
    window.__updateKidsCart();
  }
}

function handlePosBarcodeScan(code, meta = {}) {
  const found = findItemByBarcode(store.state.inventory, store.activeBranch, code);
  if (found) {
    if (priceCheckMode) {
      playScanSound('ok');
      openPriceCheckModal(found);
      return;
    }
    addItemToCart(found);
    playScanSound('add');
    const d = daysUntil(found.expiryDate);
    if (d !== null && d <= 0) {
      toast(`âš ï¸ á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€”á€±á€•á€«á€žá€Šá€º! ${found.itemName}`);
    } else if (Number(found.qty) <= 0) {
      toast(`âš ï¸ á€œá€€á€ºá€€á€»á€”á€º 0: ${found.itemName} (+1 á€‘á€Šá€·á€ºá€•á€¼á€®á€¸)`);
    } else {
      toast(`âœ… á€‘á€Šá€·á€ºá€•á€¼á€®á€¸: ${found.itemName}${found.variant ? ` [${found.variant}]` : ''} (${formatKs(found.sellPrice)})`);
    }
  } else {
    playScanSound('warn');
    if (uiRoleMode !== 'owner') {
      toast(`âš ï¸ Barcode (${code}) á€…á€¬á€›á€„á€ºá€¸á€‘á€² á€™á€›á€¾á€­á€žá€±á€¸á€•á€«`);
      return;
    }
    if (meta.source === 'camera' && meta.continuous) {
      toast(`âš ï¸ á€™á€›á€¾á€­á€žá€±á€¸á€žá€±á€¬ á€€á€¯á€’á€º: ${code} (á€€á€„á€ºá€™á€›á€¬á€•á€­á€á€ºá€•á€¼á€®á€¸ á€‘á€Šá€·á€ºá€”á€­á€¯á€„á€ºá€•á€«á€žá€Šá€º)`);
      return;
    }
    openQuickAddBarcodeModal(code, { addToCartAfter: !priceCheckMode });
  }
}

function handleInventoryBarcodeScan(code) {
  const bcInp = document.getElementById('i-barcode');
  const existing = findItemByBarcode(store.state.inventory, store.activeBranch, code);
  if (bcInp) bcInp.value = code;
  if (existing) {
    playScanSound('ok');
    openQuickStockInModal(existing);
  } else {
    playScanSound('add');
    toast(`ðŸ†• Barcode á€¡á€žá€…á€º (${code}) â€” á€¡á€™á€Šá€ºá€”á€¾á€„á€·á€º á€ˆá€±á€¸á€”á€¾á€¯á€”á€ºá€¸á€–á€¼á€Šá€·á€ºá€•á€«`);
    const nameInp = document.getElementById('i-name');
    if (nameInp) nameInp.focus();
  }
}

// ============================================================================
// Modals: Price Check, Quick Add, Quick Stock-In, Order Settle, Password, Split, Receipt
// ============================================================================
function openPriceCheckModal(item) {
  const d = daysUntil(item.expiryDate);
  const expText = !item.expiryDate
    ? 'á€™á€žá€á€ºá€™á€¾á€á€ºá€‘á€¬á€¸á€•á€«'
    : d <= 0
      ? `<span class="badge badge-expired">á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º (${escapeHtml(item.expiryDate)})</span>`
      : d <= 45
        ? `<span class="badge badge-warn">${d} á€›á€€á€ºá€€á€»á€”á€º (${escapeHtml(item.expiryDate)})</span>`
        : `<span class="badge badge-active">${escapeHtml(item.expiryDate)}</span>`;

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box" style="text-align:center;">
      <div class="card-title">
        <span>ðŸ’° á€ˆá€±á€¸á€”á€¾á€¯á€”á€ºá€¸á€”á€¾á€„á€·á€º á€œá€€á€ºá€€á€»á€”á€º á€…á€…á€ºá€†á€±á€¸á€á€»á€€á€º</span>
        <button id="pc-close" class="btn btn-xs btn-outline">âœ• á€•á€­á€á€ºá€™á€Šá€º</button>
      </div>
      <div class="prod-badges" style="justify-content:center; margin:6px 0;">
        <span class="prod-brand">${escapeHtml(item.brandName)}</span>
        ${item.origin ? `<span class="prod-origin ${item.origin === 'CN' ? 'cn' : item.origin === 'TH' ? 'th' : ''}">${ORIGIN_LABEL[item.origin] || item.origin}</span>` : ''}
      </div>
      <div style="font-size:17px; font-weight:800; color:#0f172a; margin-bottom:3px;">${escapeHtml(item.itemName)}</div>
      ${item.variant ? `<div style="font-size:13px; font-weight:700; color:#0369a1; margin-bottom:3px;">ðŸ“ ${escapeHtml(item.variant)}</div>` : ''}
      <div style="font-size:12px; color:#64748b; margin-bottom:8px;">${escapeHtml(item.unit.split(' (')[0])}</div>
      <div style="font-size:30px; font-weight:800; color:#0369a1; background:#f0f9ff; border:1.5px solid #7dd3fc; border-radius:14px; padding:12px; margin:8px 0;">
        ${formatKs(item.sellPrice)}
      </div>
      <div style="display:flex; justify-content:space-around; font-size:12.5px; margin:9px 0; background:#f8fafc; padding:9px; border-radius:10px;">
        <div>á€œá€€á€ºá€€á€»á€”á€º: <strong style="color:${Number(item.qty) <= 3 ? '#dc2626' : '#0d9488'};">${item.qty}</strong></div>
        <div>á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º: ${expText}</div>
      </div>
      ${item.barcode ? `<div style="margin:8px 0; padding:6px; border:1px dashed #cbd5e1; border-radius:8px;">${renderBarcodeSVG(item.barcode)}<div style="font-size:11px; font-family:'Courier New',monospace;">${escapeHtml(item.barcode)}</div></div>` : ''}
      <div style="display:flex; gap:8px; margin-top:12px;">
        <button id="pc-add" class="btn btn-primary" style="flex:1;">ðŸ›’ á€á€¼á€„á€ºá€¸á€á€±á€¬á€„á€ºá€¸á€‘á€²á€‘á€Šá€·á€ºá€™á€Šá€º</button>
        <button id="pc-ok" class="btn btn-outline">á€•á€­á€á€ºá€™á€Šá€º</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#pc-close').onclick = () => modal.remove();
  modal.querySelector('#pc-ok').onclick = () => modal.remove();
  modal.querySelector('#pc-add').onclick = () => {
    addItemToCart(item);
    playScanSound('add');
    toast(`âœ… á€á€¼á€„á€ºá€¸á€á€±á€¬á€„á€ºá€¸á€‘á€² á€‘á€Šá€·á€ºá€•á€¼á€®á€¸: ${item.itemName}`);
    modal.remove();
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
}

function openQuickAddBarcodeModal(code, { addToCartAfter = true } = {}) {
  const bId = store.activeBranch;
  const cats = store.state.customCategories;
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">
        <span>ðŸ†• á€™á€›á€¾á€­á€žá€±á€¸á€žá€±á€¬ Barcode á€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€žá€…á€ºá€‘á€Šá€·á€ºá€›á€”á€º</span>
        <button id="qa-close" class="btn btn-xs btn-outline">âœ• á€•á€­á€á€ºá€™á€Šá€º</button>
      </div>
      <p style="font-size:12px; color:#64748b; margin-bottom:10px;">
        Barcode <strong style="color:#0369a1;">${escapeHtml(code)}</strong> á€žá€Šá€º á€…á€¬á€›á€„á€ºá€¸á€‘á€² á€™á€›á€¾á€­á€žá€±á€¸á€•á€«á‹ á€¡á€á€»á€€á€ºá€¡á€œá€€á€ºá€–á€¼á€Šá€·á€ºá€•á€¼á€®á€¸ á€á€»á€€á€ºá€á€»á€„á€ºá€¸ á€žá€­á€™á€ºá€¸á€”á€­á€¯á€„á€ºá€•á€«á€žá€Šá€ºá‹
      </p>
      <div class="form-grid" style="margin-bottom:10px;">
        <div class="field" style="grid-column:1 / -1;"><label>Barcode</label><input id="qa-bc" type="text" data-barcode-input="1" value="${escapeHtml(code)}" /></div>
        <div class="field"><label>á€¡á€¯á€•á€ºá€…á€¯</label><input id="qa-cat" list="qa-cat-list" value="${escapeHtml(cats[0])}" /><datalist id="qa-cat-list">${cats.map((c) => `<option value="${escapeHtml(c)}">`).join('')}</datalist></div>
        <div class="field"><label>á€‘á€¯á€á€ºá€œá€¯á€•á€ºá€›á€¬</label><select id="qa-origin"><option value="TH">ðŸ‡¹ðŸ‡­ á€‘á€­á€¯á€„á€ºá€¸</option><option value="CN">ðŸ‡¨ðŸ‡³ á€á€›á€¯á€á€º</option><option value="MM">ðŸ‡²ðŸ‡² á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸</option></select></div>
        <div class="field"><label>á€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€™á€Šá€º *</label><input id="qa-name" placeholder="á€¥á€•á€™á€¬ - á€€á€œá€±á€¸á€‚á€«á€á€”á€º" /></div>
        <div class="field"><label>á€á€¶á€†á€­á€•á€º</label><input id="qa-brand" list="qa-brand-list" placeholder="Balabala / Enfant" /><datalist id="qa-brand-list">${store.state.customBrands.map((b) => `<option value="${escapeHtml(b)}">`).join('')}</datalist></div>
        <div class="field"><label>á€¡á€žá€€á€º/á€†á€­á€¯á€’á€º/á€¡á€›á€±á€¬á€„á€º</label><input id="qa-var" placeholder="1-2Y / Pink" /></div>
        <div class="field"><label>á€šá€°á€”á€…á€º</label><select id="qa-unit">${KIDS_UNITS.map((u) => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join('')}</select></div>
        <div class="field"><label>á€¡á€›á€„á€ºá€¸á€ˆá€±á€¸ (Ks)</label><input id="qa-cost" type="number" placeholder="9500" /></div>
        <div class="field"><label>á€›á€±á€¬á€„á€ºá€¸á€ˆá€±á€¸ (Ks) *</label><input id="qa-sell" type="number" placeholder="13500" /></div>
        <div class="field"><label>á€¡á€á€„á€º á€¡á€›á€±á€¡á€á€½á€€á€º</label><input id="qa-qty" type="number" value="10" /></div>
        <div class="field"><label>á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€›á€€á€º (á€›á€¾á€­á€œá€»á€¾á€„á€º)</label><input id="qa-exp" type="date" /></div>
      </div>
      <div style="display:flex; gap:8px;">
        <button id="qa-save" class="btn btn-primary" style="flex:1;">âœ… á€žá€­á€™á€ºá€¸á€•á€¼á€®á€¸ ${addToCartAfter ? 'á€á€¼á€„á€ºá€¸á€á€±á€¬á€„á€ºá€¸á€‘á€Šá€·á€ºá€™á€Šá€º' : 'á€•á€­á€á€ºá€™á€Šá€º'}</button>
        <button id="qa-cancel" class="btn btn-outline">á€™á€œá€¯á€•á€ºá€á€±á€¬á€·á€•á€«</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#qa-name').focus();
  modal.querySelector('#qa-close').onclick = () => modal.remove();
  modal.querySelector('#qa-cancel').onclick = () => modal.remove();
  modal.querySelector('#qa-save').onclick = () => {
    const bc = normalizeBarcode(modal.querySelector('#qa-bc').value);
    const name = modal.querySelector('#qa-name').value.trim();
    const brand = modal.querySelector('#qa-brand').value.trim() || 'á€›á€­á€¯á€¸á€›á€­á€¯á€¸á€á€¶á€†á€­á€•á€º';
    const cat = modal.querySelector('#qa-cat').value.trim() || cats[0];
    const origin = modal.querySelector('#qa-origin').value;
    const variant = modal.querySelector('#qa-var').value.trim();
    const unit = modal.querySelector('#qa-unit').value;
    const cost = Number(modal.querySelector('#qa-cost').value || 0);
    const sell = Number(modal.querySelector('#qa-sell').value || 0);
    const qty = Number(modal.querySelector('#qa-qty').value || 0);
    const exp = modal.querySelector('#qa-exp').value || '';
    if (!name || sell <= 0) return toast('á€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€™á€Šá€ºá€”á€¾á€„á€·á€º á€›á€±á€¬á€„á€ºá€¸á€ˆá€±á€¸ á€‘á€Šá€·á€ºá€•á€«');

    const dup = bc ? findItemByBarcode(store.state.inventory, bId, bc) : null;
    if (dup) { playScanSound('error'); return toast(`âš ï¸ á€¤ Barcode á€žá€Šá€º "${dup.itemName}" á€á€½á€„á€º á€žá€¯á€¶á€¸á€‘á€¬á€¸á€•á€¼á€®á€¸á€–á€¼á€…á€ºá€•á€«á€žá€Šá€º`); }

    if (!store.state.customBrands.includes(brand)) store.state.customBrands.unshift(brand);
    if (!store.state.customCategories.includes(cat)) store.state.customCategories.push(cat);
    const newId = uid('prod');
    const newItem = { branchId: bId, barcode: bc, origin, category: cat, itemName: name, brandName: brand, variant, unit, costPrice: cost, sellPrice: sell, expiryDate: exp, qty };
    store.put('inventory', newId, newItem);
    if (qty > 0) {
      store.put('purchases', uid('pur'), { branchId: bId, barcode: bc, date: todayISO(), itemName: name, brandName: brand, unit, qty, costPrice: cost, totalCost: qty * cost });
    }
    const created = store.state.inventory.find((x) => x.id === newId) || { ...newItem, id: newId };
    modal.remove();
    if (addToCartAfter && tab === 'pos') addItemToCart(created);
    playScanSound('add');
    toast(`âœ… "${name}" á€¡á€žá€…á€ºá€žá€­á€™á€ºá€¸á€†á€Šá€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®`);
  };
}

function openQuickStockInModal(item) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">
        <span>ðŸ“¥ á€¡á€á€„á€ºá€¡á€›á€±á€¡á€á€½á€€á€º á€¡á€™á€¼á€”á€ºá€á€­á€¯á€¸á€›á€”á€º</span>
        <button id="qs-close" class="btn btn-xs btn-outline">âœ• á€•á€­á€á€ºá€™á€Šá€º</button>
      </div>
      <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:10px; padding:10px; margin-bottom:10px; font-size:12.5px;">
        <strong>${escapeHtml(item.itemName)}</strong> (${escapeHtml(item.brandName)})<br/>
        ${item.variant ? `ðŸ“ ${escapeHtml(item.variant)} â€¢ ` : ''}Barcode: <code>${escapeHtml(item.barcode || '-')}</code> â€¢ á€œá€€á€ºá€›á€¾á€­: <strong>${item.qty}</strong>
      </div>
      <div class="form-grid" style="margin-bottom:10px;">
        <div class="field"><label>á€‘á€•á€ºá€á€­á€¯á€¸á€™á€Šá€·á€º á€¡á€á€„á€ºá€¡á€›á€±á€¡á€á€½á€€á€º</label><input id="qs-qty" type="number" value="6" min="1" /></div>
        <div class="field"><label>á€¡á€›á€„á€ºá€¸á€ˆá€±á€¸ (Cost Ks)</label><input id="qs-cost" type="number" value="${item.costPrice}" /></div>
        <div class="field"><label>á€›á€±á€¬á€„á€ºá€¸á€ˆá€±á€¸ (Sell Ks)</label><input id="qs-sell" type="number" value="${item.sellPrice}" /></div>
        <div class="field"><label>á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€›á€€á€º</label><input id="qs-exp" type="date" value="${escapeHtml(item.expiryDate || '')}" /></div>
      </div>
      <div style="display:flex; gap:8px;">
        <button id="qs-save" class="btn btn-primary" style="flex:1;">âœ… á€œá€€á€ºá€€á€»á€”á€ºá€•á€±á€«á€„á€ºá€¸á€‘á€Šá€·á€ºá€™á€Šá€º</button>
        <button id="qs-label" class="btn btn-gold">ðŸ·ï¸ Hang-Tag</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#qs-qty').focus();
  modal.querySelector('#qs-close').onclick = () => modal.remove();
  modal.querySelector('#qs-label').onclick = () => {
    openLabelPrintModal({ items: [item], businessName: store.profile?.tenant?.businessName || 'Simple Kids POS', toast });
  };
  modal.querySelector('#qs-save').onclick = () => {
    const addQty = Number(modal.querySelector('#qs-qty').value || 0);
    const cost = Number(modal.querySelector('#qs-cost').value || item.costPrice);
    const sell = Number(modal.querySelector('#qs-sell').value || item.sellPrice);
    const exp = modal.querySelector('#qs-exp').value || '';
    if (addQty <= 0) return toast('á€¡á€›á€±á€¡á€á€½á€€á€º á€™á€¾á€”á€ºá€€á€”á€ºá€…á€½á€¬ á€‘á€Šá€·á€ºá€•á€«');
    store.put('inventory', item.id, { ...item, qty: Number(item.qty || 0) + addQty, costPrice: cost, sellPrice: sell, expiryDate: exp });
    store.put('purchases', uid('pur'), { branchId: item.branchId, barcode: item.barcode || '', date: todayISO(), itemName: item.itemName, brandName: item.brandName, unit: item.unit, qty: addQty, costPrice: cost, totalCost: addQty * cost });
    modal.remove();
    playScanSound('add');
    toast(`âœ… "${item.itemName}" (+${addQty}) á€¡á€á€„á€ºá€…á€¬á€›á€„á€ºá€¸á€žá€½á€„á€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®`);
  };
}

function openOrderSettleModal(o) {
  const totalFee = Number(o.totalFee || 0);
  const deposit = Number(o.deposit || 0);
  const bal = Math.max(0, totalFee - deposit);
  const ticketCode = o.ticketCode || '';

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">
        <span>ðŸŽ á€¡á€±á€¬á€ºá€’á€«/á€œá€€á€ºá€†á€±á€¬á€„á€º á€„á€½á€±á€›á€¾á€„á€ºá€¸ &amp; á€˜á€±á€¬á€„á€ºá€á€»á€¬á€‘á€¯á€á€ºá€›á€”á€º</span>
        <button id="os-close" class="btn btn-xs btn-outline">âœ• á€•á€­á€á€ºá€™á€Šá€º</button>
      </div>
      <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:11px; padding:10px; margin-bottom:10px; font-size:12.5px;">
        <div><strong>á€œá€€á€ºá€™á€¾á€á€º:</strong> <code>${escapeHtml(ticketCode || '-')}</code> â€¢ <strong>á€†á€­á€¯á€„á€º:</strong> ${escapeHtml(store.getBranchName(o.branchId))}</div>
        <div><strong>á€–á€±á€¬á€€á€ºá€žá€Šá€º:</strong> ${escapeHtml(o.customerName)}</div>
        <div><strong>á€¡á€±á€¬á€ºá€’á€«á€¡á€€á€¼á€±á€¬á€„á€ºá€¸á€¡á€›á€¬:</strong> ${escapeHtml(o.description)}</div>
      </div>
      ${ticketCode ? `<div style="text-align:center; margin-bottom:10px;">${renderBarcodeSVG(ticketCode)}</div>` : ''}
      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px; margin-bottom:10px; font-size:13px;">
        <div style="display:flex; justify-content:space-between;"><span>á€…á€¯á€…á€¯á€•á€±á€«á€„á€ºá€¸ á€€á€»á€žá€„á€·á€ºá€„á€½á€±:</span><strong>${formatKs(totalFee)}</strong></div>
        <div style="display:flex; justify-content:space-between;"><span>á€€á€¼á€­á€¯á€•á€±á€¸ á€…á€›á€”á€ºá€„á€½á€±:</span><strong>-${formatKs(deposit)}</strong></div>
        <div style="display:flex; justify-content:space-between; border-top:1px dashed #cbd5e1; margin-top:6px; padding-top:6px; font-size:16px; color:${bal > 0 ? '#dc2626' : '#166534'};">
          <strong>á€šá€á€¯á€€á€»á€”á€ºá€„á€½á€±:</strong><strong>${formatKs(bal)}</strong>
        </div>
      </div>
      <div class="field" style="margin-bottom:10px;">
        <label>á€€á€»á€”á€ºá€„á€½á€± á€•á€±á€¸á€á€»á€±á€™á€¾á€¯á€”á€Šá€ºá€¸á€œá€™á€ºá€¸</label>
        <select id="os-pay">
          <option value="Cash">ðŸ’µ á€œá€€á€ºá€„á€„á€ºá€¸ (Cash)</option>
          <option value="KBZPay">ðŸ“± KBZPay / Wave</option>
          <option value="Credit">ðŸ“’ á€¡á€€á€¼á€½á€±á€¸ (Credit)</option>
        </select>
      </div>
      <button id="os-confirm" class="btn btn-primary btn-block" style="padding:12px;">ðŸ§¾ á€„á€½á€±á€›á€¾á€„á€ºá€¸á€•á€¼á€®á€¸ á€˜á€±á€¬á€„á€ºá€á€»á€¬á€‘á€¯á€á€ºá€™á€Šá€º</button>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#os-close').onclick = () => modal.remove();
  modal.querySelector('#os-confirm').onclick = () => {
    const pay = modal.querySelector('#os-pay').value;
    store.put('orders', o.id, { ...o, status: 'done', settledDate: todayISO(), settledPayment: pay });
    const brIdx = store.getBranches().findIndex((b) => b.branchId === o.branchId) + 1;
    const vNo = voucherNoFor(brIdx || 1);
    const saleObj = {
      branchId: o.branchId, voucherNo: vNo, date: todayISO(), time: new Date().toTimeString().slice(0, 5),
      items: [{ barcode: ticketCode, itemName: o.description, brandName: 'Pre-Order/Gift', variant: '', qty: 1, sellPrice: totalFee, costPrice: 0 }],
      subTotal: totalFee, discount: 0, totalAmount: totalFee,
      receivedAmount: pay === 'Credit' ? deposit : totalFee, totalCost: 0, profit: totalFee,
      paymentMethod: pay, customerName: o.customerName,
      note: `á€œá€€á€ºá€™á€¾á€á€º: ${ticketCode || '-'} â€¢ á€…á€›á€”á€º: ${formatKs(deposit)} â€¢ á€œá€¬á€›á€½á€±á€¸á€á€»á€­á€”á€ºá€•á€±á€¸á€„á€½á€± (${pay}): ${formatKs(bal)}`
    };
    store.put('sales', uid('sale'), saleObj);
    if (pay === 'Credit' && bal > 0) {
      store.put('receivables', uid('recv'), { branchId: o.branchId, voucherNo: vNo, date: todayISO(), customerName: o.customerName, totalCredit: bal, balance: bal });
    }
    modal.remove();
    playScanSound('ok');
    openReceiptModal(saleObj);
  };
}

function openChangePasswordModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">ðŸ” Owner á€…á€€á€¬á€¸á€á€¾á€€á€º (Password) á€•á€¼á€±á€¬á€„á€ºá€¸á€œá€²á€›á€”á€º</div>
      <p style="font-size:12px; color:#64748b; margin-bottom:10px;">
        á€†á€­á€¯á€„á€ºá€•á€­á€¯á€„á€ºá€›á€¾á€„á€º (Owner) á€…á€­á€á€ºá€€á€¼á€­á€¯á€€á€º á€…á€€á€¬á€¸á€á€¾á€€á€º (á€¡á€”á€Šá€ºá€¸á€†á€¯á€¶á€¸ á„ á€œá€¯á€¶á€¸) á€žá€á€ºá€™á€¾á€á€ºá€”á€­á€¯á€„á€ºá€•á€«á€žá€Šá€ºá‹ (á€™á€°á€œ Password á€™á€¾á€¬ <strong>1234</strong> á€–á€¼á€…á€ºá€•á€«á€žá€Šá€º)
      </p>
      <div class="field" style="margin-bottom:8px;"><label>á€œá€€á€ºá€›á€¾á€­ á€…á€€á€¬á€¸á€á€¾á€€á€º</label><input id="cp-old" type="password" placeholder="1234" /></div>
      <div class="field" style="margin-bottom:8px;"><label>á€…á€€á€¬á€¸á€á€¾á€€á€º á€¡á€žá€…á€º</label><input id="cp-new" type="text" placeholder="á€™á€­á€™á€­á€…á€­á€á€ºá€€á€¼á€­á€¯á€€á€º Password á€¡á€žá€…á€º" /></div>
      <div class="field" style="margin-bottom:12px;"><label>á€…á€€á€¬á€¸á€á€¾á€€á€º á€¡á€žá€…á€º á€‘á€•á€ºá€›á€­á€¯á€€á€ºá€•á€«</label><input id="cp-confirm" type="text" placeholder="Password á€¡á€žá€…á€º á€‘á€•á€ºá€›á€­á€¯á€€á€ºá€•á€«" /></div>
      <div style="display:flex; gap:8px; margin-bottom:10px;">
        <button id="cp-save" class="btn btn-primary" style="flex:1;">âœ… á€…á€€á€¬á€¸á€á€¾á€€á€º á€•á€¼á€±á€¬á€„á€ºá€¸á€œá€²á€™á€Šá€º</button>
        <button id="cp-cancel" class="btn btn-outline">á€•á€­á€á€ºá€™á€Šá€º</button>
      </div>
      <div style="border-top:1px solid #e2e8f0; padding-top:8px; text-align:center;">
        <button id="cp-reset-owner" class="btn btn-xs btn-outline">ðŸ”„ á€™á€±á€·á€”á€±á€•á€«á€€ Owner Account á€–á€¼á€„á€·á€º á€¡á€žá€…á€ºá€•á€¼á€”á€ºá€žá€á€ºá€™á€¾á€á€ºá€™á€Šá€º</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  document.getElementById('cp-cancel').onclick = () => modal.remove();
  document.getElementById('cp-save').onclick = () => {
    const oldVal = document.getElementById('cp-old').value.trim();
    const newVal = document.getElementById('cp-new').value.trim();
    const confVal = document.getElementById('cp-confirm').value.trim();
    if (oldVal !== String(store.state.ownerPin || '1234')) return toast('âŒ á€œá€€á€ºá€›á€¾á€­ á€…á€€á€¬á€¸á€á€¾á€€á€º á€™á€¾á€¬á€¸á€šá€½á€„á€ºá€¸á€”á€±á€•á€«á€žá€Šá€º');
    if (newVal.length < 4) return toast('á€…á€€á€¬á€¸á€á€¾á€€á€ºá€¡á€žá€…á€º á€¡á€”á€Šá€ºá€¸á€†á€¯á€¶á€¸ á„ á€œá€¯á€¶á€¸ á€‘á€Šá€·á€ºá€•á€«');
    if (newVal !== confVal) return toast('á€…á€€á€¬á€¸á€á€¾á€€á€ºá€¡á€žá€…á€º á€”á€¾á€…á€ºá€á€¯ á€™á€á€°á€Šá€®á€•á€«');
    store.updateOwnerPassword(newVal);
    modal.remove();
    toast(`âœ… Owner á€…á€€á€¬á€¸á€á€¾á€€á€ºá€¡á€žá€…á€º (${newVal}) á€žá€­á€¯á€· á€•á€¼á€±á€¬á€„á€ºá€¸á€œá€²á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®`);
  };
  document.getElementById('cp-reset-owner').onclick = () => {
    const newVal = document.getElementById('cp-new').value.trim();
    if (newVal.length < 4) return toast('á€¡á€•á€±á€«á€ºá€›á€¾á€­ "á€…á€€á€¬á€¸á€á€¾á€€á€º á€¡á€žá€…á€º" á€¡á€€á€½á€€á€ºá€á€½á€„á€º á€¡á€”á€Šá€ºá€¸á€†á€¯á€¶á€¸ á„ á€œá€¯á€¶á€¸ á€¡á€›á€„á€ºá€›á€­á€¯á€€á€ºá€•á€«');
    if (!confirm(`Owner Account (${profile.email}) á€–á€¼á€„á€·á€º á€…á€€á€¬á€¸á€á€¾á€€á€ºá€€á€­á€¯ "${newVal}" á€žá€­á€¯á€· á€•á€¼á€±á€¬á€„á€ºá€¸á€™á€Šá€ºá€œá€¬á€¸?`)) return;
    store.updateOwnerPassword(newVal);
    modal.remove();
    toast(`âœ… Owner á€…á€€á€¬á€¸á€á€¾á€€á€ºá€€á€­á€¯ "${newVal}" á€žá€­á€¯á€· á€•á€¼á€±á€¬á€„á€ºá€¸á€œá€²á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®`);
  };
}

function requireOwnerPassword(actionTitle, onSuccess) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">ðŸ” Owner Password á€¡á€á€Šá€ºá€•á€¼á€¯á€•á€«</div>
      <p style="font-size:12px; color:#64748b; margin-bottom:10px;">
        <strong>${escapeHtml(actionTitle)}</strong> á€•á€¼á€¯á€œá€¯á€•á€ºá€›á€”á€º á€†á€­á€¯á€„á€ºá€•á€­á€¯á€„á€ºá€›á€¾á€„á€º á€…á€€á€¬á€¸á€á€¾á€€á€º á€‘á€Šá€·á€ºá€žá€½á€„á€ºá€¸á€•á€«á‹
      </p>
      <div class="field" style="margin-bottom:12px;"><label>Owner Password</label><input id="pin-verify-inp" type="password" placeholder="Password á€›á€­á€¯á€€á€ºá€•á€«" /></div>
      <div style="display:flex; gap:8px;">
        <button id="pin-ok" class="btn btn-primary" style="flex:1;">á€¡á€á€Šá€ºá€•á€¼á€¯á€™á€Šá€º</button>
        <button id="pin-cancel" class="btn btn-outline">á€™á€œá€¯á€•á€ºá€á€±á€¬á€·á€•á€«</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  const inp = document.getElementById('pin-verify-inp');
  inp.focus();
  document.getElementById('pin-cancel').onclick = () => modal.remove();
  const submit = () => {
    if (inp.value.trim() === String(store.state.ownerPin || '1234')) {
      modal.remove();
      onSuccess();
    } else {
      playScanSound('error');
      toast('âŒ Owner Password á€™á€¾á€¬á€¸á€šá€½á€„á€ºá€¸á€”á€±á€•á€«á€žá€Šá€º');
      inp.value = '';
      inp.focus();
    }
  };
  document.getElementById('pin-ok').onclick = submit;
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
}

// Smart Kids Unit Split Modal (Carton/Dozen/Pack/Set/Card -> smallest retail piece)
function openPackSplitModal(invItem) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  const isDozen = invItem.unit.includes('á€’á€«á€‡á€„á€º');
  const isCard = invItem.unit.includes('á€€á€á€º') || invItem.unit.includes('á€á€½á€²');
  const isSet = invItem.unit.includes('á€¡á€…á€¯á€¶') || invItem.unit.includes('á€˜á€°á€¸');
  const isPack = invItem.unit.includes('á€•á€«á€€á€„á€º');
  const isCarton = invItem.unit.includes('á€–á€¬');
  const defaultPieces = isDozen || isCard ? 12 : isSet ? 3 : isCarton ? 4 : isPack ? (invItem.itemName.includes('á€’á€­á€¯á€„á€ºá€•á€«') ? 50 : 5) : 10;

  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">ðŸ“¦ á€–á€¬ / á€’á€«á€‡á€„á€º / á€•á€«á€€á€„á€º / á€€á€á€º á€á€½á€²á€›á€±á€¬á€„á€ºá€¸á€›á€”á€º</div>
      <p style="font-size:13px; margin-bottom:10px;">
        <strong>${escapeHtml(invItem.itemName)} (${escapeHtml(invItem.brandName)})</strong><br/>
        á€œá€€á€ºá€›á€¾á€­á€šá€°á€”á€…á€º: ${escapeHtml(invItem.unit.split(' (')[0])} (á€œá€€á€ºá€€á€»á€”á€º: <strong>${invItem.qty}</strong>)
      </p>
      <div class="form-grid" style="margin-bottom:10px;">
        <div class="field"><label>á€á€½á€²á€‘á€¯á€á€ºá€™á€Šá€·á€º á€¡á€›á€±á€¡á€á€½á€€á€º</label><input id="sp-bags" type="number" value="1" min="1" max="${invItem.qty}" /></div>
        <div class="field"><label>á á€šá€°á€”á€…á€ºá€á€½á€„á€º á€•á€«á€á€„á€ºá€žá€Šá€·á€º á€¡á€›á€±á€¡á€á€½á€€á€º</label><input id="sp-mult" type="number" value="${defaultPieces}" min="2" /></div>
        <div class="field">
          <label>á€•á€¼á€±á€¬á€„á€ºá€¸á€œá€²á€™á€Šá€·á€º á€œá€€á€ºá€œá€®á€šá€°á€”á€…á€ºá€¡á€žá€±á€¸</label>
          <select id="sp-target">
            <option value="${UNIT_RETAIL}">á á€‘á€Šá€º / á á€á€¯ / á á€œá€¯á€¶á€¸ (á€¡á€žá€±á€¸á€†á€¯á€¶á€¸á€œá€€á€ºá€œá€®)</option>
            <option value="${UNIT_PAIR}">á á€…á€¯á€¶ / á á€¡á€›á€¶ (Pair)</option>
            <option value="${UNIT_PACK}">á á€•á€«á€€á€„á€º / á á€¡á€‘á€¯á€•á€º</option>
          </select>
        </div>
        <div class="field"><label>á€œá€€á€ºá€œá€® á á€á€¯á€á€»á€„á€ºá€¸ á€›á€±á€¬á€„á€ºá€¸á€ˆá€±á€¸ (Ks)</label><input id="sp-sell" type="number" placeholder="á€¡á€œá€­á€¯á€¡á€œá€»á€±á€¬á€€á€º á€á€½á€€á€ºá€•á€±á€¸á€•á€«á€™á€Šá€º" /></div>
      </div>
      <div class="field" style="margin-bottom:12px;">
        <label>á€œá€€á€ºá€œá€® Barcode (á€žá€®á€¸á€á€¼á€¬á€¸á€‘á€¬á€¸á€œá€­á€¯á€•á€«á€€ â€” á€™á€‘á€Šá€·á€ºá€œá€Šá€ºá€¸á€›á€•á€«)</label>
        <div class="input-with-btn">
          <input id="sp-bc" type="text" data-barcode-input="1" placeholder="Barcode á€–á€á€ºá€›á€”á€º á€žá€­á€¯á€· á€€á€¯á€’á€ºá€‘á€¯á€á€ºá€›á€”á€º" />
          <button type="button" id="sp-gen" class="btn btn-xs btn-gold">âš¡ á€€á€¯á€’á€ºá€‘á€¯á€á€º</button>
        </div>
      </div>
      <div style="display:flex; gap:8px;">
        <button id="sp-confirm" class="btn btn-primary" style="flex:1;">âœ… á€á€½á€²á€‘á€¯á€á€ºá€™á€Šá€º</button>
        <button id="sp-cancel" class="btn btn-outline">á€•á€­á€á€ºá€™á€Šá€º</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#sp-gen').onclick = () => { modal.querySelector('#sp-bc').value = generateInternalBarcode(store.state.inventory); };
  modal.querySelector('#sp-cancel').onclick = () => modal.remove();
  modal.querySelector('#sp-confirm').onclick = () => {
    const splitQty = Number(modal.querySelector('#sp-bags').value || 0);
    const mult = Number(modal.querySelector('#sp-mult').value || 0);
    if (splitQty <= 0 || splitQty > Number(invItem.qty) || mult < 2) return toast('á€¡á€›á€±á€¡á€á€½á€€á€º á€™á€¾á€”á€ºá€€á€”á€ºá€…á€½á€¬ á€‘á€Šá€·á€ºá€•á€«');
    const targetUnit = modal.querySelector('#sp-target').value;
    const retailBc = normalizeBarcode(modal.querySelector('#sp-bc').value);
    const unitCost = Math.round(Number(invItem.costPrice || 0) / mult);
    const customSell = Number(modal.querySelector('#sp-sell').value || 0);
    const defaultSell = customSell > 0 ? customSell : Math.round((Number(invItem.sellPrice || 0) / mult) / 50) * 50;
    const addedUnits = splitQty * mult;

    const existingSmall = store.state.inventory.find(
      (x) => x.branchId === invItem.branchId && x.itemName === invItem.itemName && x.brandName === invItem.brandName && (x.variant || '') === (invItem.variant || '') && x.unit === targetUnit
    );
    if (retailBc) {
      const dup = findItemByBarcode(store.state.inventory.filter((x) => !existingSmall || x.id !== existingSmall.id), invItem.branchId, retailBc);
      if (dup) { playScanSound('error'); return toast(`âš ï¸ Barcode (${retailBc}) á€žá€Šá€º "${dup.itemName}" á€á€½á€„á€º á€žá€¯á€¶á€¸á€‘á€¬á€¸á€•á€¼á€®á€¸á€–á€¼á€…á€ºá€•á€«á€žá€Šá€º`); }
    }

    store.put('inventory', invItem.id, { ...invItem, qty: Number(invItem.qty) - splitQty });
    if (existingSmall) {
      store.put('inventory', existingSmall.id, {
        ...existingSmall, barcode: retailBc || existingSmall.barcode || '',
        qty: Number(existingSmall.qty || 0) + addedUnits, costPrice: unitCost,
        sellPrice: customSell > 0 ? customSell : existingSmall.sellPrice
      });
    } else {
      store.put('inventory', uid('prod'), {
        branchId: invItem.branchId, barcode: retailBc, origin: invItem.origin || 'TH',
        category: invItem.category || KIDS_CATEGORIES[0], itemName: invItem.itemName,
        brandName: invItem.brandName, variant: invItem.variant || '', unit: targetUnit,
        costPrice: unitCost, sellPrice: defaultSell, expiryDate: invItem.expiryDate || '', qty: addedUnits
      });
    }
    modal.remove();
    toast(`${splitQty} á€šá€°á€”á€…á€ºá€€á€­á€¯ á€œá€€á€ºá€œá€® ${addedUnits} á€á€¯ á€žá€­á€¯á€· á€á€½á€²á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®`);
  };
}

function openReceiptModal(voucher) {
  const bizName = store.profile?.tenant?.businessName || 'Simple Kids POS';
  const br = store.getBranches().find((b) => b.branchId === voucher.branchId) || {};
  const brName = br.name || voucher.branchId;
  const brPhone = br.phone || '';
  const plainText = buildReceiptPlainText(bizName, brName, brPhone, voucher);

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">
        <span>ðŸ§¾ á€˜á€±á€¬á€„á€ºá€á€»á€¬á€‘á€¯á€á€ºá€›á€”á€º (Receipt Print)</span>
        <button id="rc-close" class="btn btn-xs btn-outline">âœ• á€•á€­á€á€ºá€™á€Šá€º</button>
      </div>
      <div id="printable-receipt" class="receipt-paper">
        <div style="text-align:center; font-weight:bold; font-size:15px;">${escapeHtml(bizName)}</div>
        <div style="text-align:center; font-size:12px;">${escapeHtml(brName)} ${brPhone ? `â€¢ ${escapeHtml(brPhone)}` : ''}</div>
        <div style="border-top:1px dashed #000; margin:6px 0;"></div>
        <div>á€˜á€±á€¬á€„á€ºá€á€»á€¬: <strong>${escapeHtml(voucher.voucherNo)}</strong></div>
        <div>á€›á€€á€ºá€…á€½á€²: ${escapeHtml(voucher.date)} ${escapeHtml(voucher.time || '')}</div>
        <div>á€á€šá€ºá€žá€°: ${escapeHtml(voucher.customerName)} (${escapeHtml(voucher.paymentMethod)})</div>
        ${voucher.note ? `<div>á€™á€¾á€á€ºá€á€»á€€á€º: <strong>${escapeHtml(voucher.note)}</strong></div>` : ''}
        <div style="border-top:1px dashed #000; margin:6px 0;"></div>
        ${(voucher.items || []).map((it) => `
          <div style="margin-bottom:4px;">
            <div><strong>${escapeHtml(it.itemName)}</strong> (${escapeHtml(it.brandName)}${it.variant ? ` - ${escapeHtml(it.variant)}` : ''})</div>
            <div style="display:flex; justify-content:space-between;"><span>${formatKs(it.sellPrice)} Ã— ${it.qty}</span><span>${formatKs(it.sellPrice * it.qty)}</span></div>
          </div>
        `).join('')}
        <div style="border-top:1px dashed #000; margin:6px 0;"></div>
        ${Number(voucher.discount || 0) > 0 ? `<div style="display:flex; justify-content:space-between;"><span>á€œá€»á€¾á€±á€¬á€·á€ˆá€±á€¸:</span><span>-${formatKs(voucher.discount)}</span></div>` : ''}
        <div style="display:flex; justify-content:space-between; font-size:14px; font-weight:bold;"><span>á€…á€¯á€…á€¯á€•á€±á€«á€„á€ºá€¸:</span><span>${formatKs(voucher.totalAmount)}</span></div>
        ${Number(voucher.receivedAmount || 0) > 0 ? `<div style="display:flex; justify-content:space-between;"><span>á€•á€±á€¸á€„á€½á€±:</span><span>${formatKs(voucher.receivedAmount)}</span></div><div style="display:flex; justify-content:space-between;"><span>á€•á€¼á€”á€ºá€¡á€™á€ºá€¸á€„á€½á€±:</span><span>${formatKs(Math.max(0, Number(voucher.receivedAmount) - Number(voucher.totalAmount)))}</span></div>` : ''}
        <div style="border-top:1px dashed #000; margin:6px 0;"></div>
        <div style="text-align:center;">á€á€šá€ºá€šá€°á€¡á€¬á€¸á€•á€±á€¸á€™á€¾á€¯ á€€á€»á€±á€¸á€‡á€°á€¸á€á€„á€ºá€•á€«á€žá€Šá€º</div>
      </div>
      <div style="display:grid; grid-template-columns:1fr; gap:8px; margin-top:12px;">
        <button id="btn-bt-print" class="btn btn-primary btn-block">ðŸ”µ Bluetooth Printer á€–á€¼á€„á€·á€º á€á€­á€¯á€€á€ºá€›á€­á€¯á€€á€ºá€‘á€¯á€á€ºá€™á€Šá€º</button>
        <button id="btn-sys-print" class="btn btn-gold btn-block">ðŸ–¨ï¸ Wi-Fi / USB / Android Printer á€–á€¼á€„á€·á€º á€‘á€¯á€á€ºá€™á€Šá€º</button>
        <button id="btn-share-rc" class="btn btn-outline btn-block">ðŸ“² Viber / Messenger á€žá€­á€¯á€· á€˜á€±á€¬á€„á€ºá€á€»á€¬á€•á€­á€¯á€·á€™á€Šá€º</button>
      </div>
      <div class="cam-hint">
        ðŸ’¡ Firmware á€á€½á€„á€º á€™á€¼á€”á€ºá€™á€¬ Font á€™á€•á€«á€žá€±á€¬ Bluetooth Printer á€™á€»á€¬á€¸áŒ á€…á€¬á€œá€¯á€¶á€¸á€œá€½á€²á€á€á€ºá€žá€–á€¼á€„á€·á€º <strong>Wi-Fi / USB / Android Printer</strong> á€á€œá€¯á€á€ºá€€á€­á€¯ á€žá€¯á€¶á€¸á€á€¼á€„á€ºá€¸á€€ á€¡á€™á€»á€¬á€¸á€¡á€¬á€¸á€–á€¼á€„á€·á€º á€•á€­á€¯á€™á€­á€¯á€žá€•á€ºá€›á€•á€ºá€…á€½á€¬ á€‘á€½á€€á€ºá€•á€«á€žá€Šá€ºá‹
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  document.getElementById('rc-close').onclick = () => modal.remove();
  document.getElementById('btn-bt-print').onclick = async () => {
    try { await printEscPosBluetooth(plainText); toast('Bluetooth Printer á€–á€¼á€„á€·á€º á€‘á€¯á€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); } catch (e) { toast(e.message); }
  };
  document.getElementById('btn-sys-print').onclick = () => window.print();
  document.getElementById('btn-share-rc').onclick = async () => {
    if (Capacitor.isNativePlatform()) {
      await Share.share({ title: voucher.voucherNo, text: plainText, dialogTitle: 'á€˜á€±á€¬á€„á€ºá€á€»á€¬ á€•á€±á€¸á€•á€­á€¯á€·á€›á€”á€º' });
    } else if (navigator.share) {
      await navigator.share({ title: voucher.voucherNo, text: plainText });
    } else {
      await navigator.clipboard.writeText(plainText);
      toast('á€˜á€±á€¬á€„á€ºá€á€»á€¬á€…á€¬á€žá€¬á€¸ Copy á€€á€°á€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
    }
  };
}

// ============================================================================
// Session & Root Render
// ============================================================================
async function startSession(p) {
  loginErrMsg = '';
  profile = p;
  uiRoleMode = (p.role === 'staff' || p.role === 'manager') ? 'cashier' : 'owner';
  if (p.role === 'founder') tenants = await fetchTenants();
  if (store) store.unsubs.forEach((u) => u());
  store = new KidsStore(p, handleStoreUpdate);
  render();
}

function render() {
  renderDeferred = false;
  applyDeviceLayoutMode();

  if (!profile) {
    root.innerHTML = `
      <div class="login-wrap"><div class="login-card">
        <div class="brand-badge">ðŸ‘¶</div>
        <h1>Simple Kids POS</h1>
        <p>á€™á€¼á€”á€ºá€™á€¬á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€ºá€”á€¾á€„á€·á€º á€¡á€žá€¯á€¶á€¸á€¡á€†á€±á€¬á€„á€ºá€†á€­á€¯á€„á€º Barcode POS á€…á€”á€…á€º</p>
        ${loginErrMsg ? `<div style="background:#fee2e2; color:#991b1b; padding:10px; border-radius:10px; font-size:12px; margin-bottom:12px; text-align:left;"><strong>Google Login:</strong> ${escapeHtml(loginErrMsg)}</div>` : ''}
        <button id="btn-g" class="btn btn-primary btn-block" style="padding:13px;">ðŸ” Google Account á€–á€¼á€„á€·á€º á€á€„á€ºá€›á€±á€¬á€€á€ºá€™á€Šá€º</button>
        <div style="margin:13px 0; font-size:12px; color:#94a3b8;">â€” á€žá€­á€¯á€·á€™á€Ÿá€¯á€á€º Email á€–á€¼á€„á€·á€º á€á€­á€¯á€€á€ºá€›á€­á€¯á€€á€ºá€á€„á€ºá€›á€”á€º â€”</div>
        <div style="display:flex; gap:7px; margin-bottom:14px;">
          <input id="off-email" type="email" value="${FOUNDER_EMAIL}" placeholder="example@gmail.com" style="flex:1; padding:10px; border:1.5px solid #e2e8f0; border-radius:10px; min-width:0;" />
          <button id="btn-off" class="btn btn-outline">á€á€„á€ºá€™á€Šá€º</button>
        </div>
        <button id="btn-login-guide" class="btn btn-sm btn-outline btn-block">ðŸ“ž á€†á€€á€ºá€žá€½á€šá€ºá€›á€”á€º / á€žá€€á€ºá€á€™á€ºá€¸á€á€­á€¯á€¸ &amp; á€œá€™á€ºá€¸á€Šá€½á€¾á€”á€ºá€…á€¬á€¡á€¯á€•á€º</button>
      </div></div>`;
    document.getElementById('btn-login-guide').onclick = () => openQuickGuideModal(toast);
    document.getElementById('btn-g').onclick = async () => {
      try {
        if (!isFirebaseConfigured) {
          const u = { email: FOUNDER_EMAIL, displayName: 'Founder (Local Mode)' };
          localStorage.setItem(SESSION_KEY, JSON.stringify(u));
          return startSession(await resolveProfile(u));
        }
        let fbUser;
        if (Capacitor.isNativePlatform()) {
          initNativeGoogleAuth();
          const g = await GoogleAuth.signIn();
          const idToken = g?.authentication?.idToken;
          if (!idToken) throw new Error('Google ID Token á€™á€›á€›á€¾á€­á€•á€«');
          fbUser = (await signInWithCredential(auth, GoogleAuthProvider.credential(idToken))).user;
        } else {
          fbUser = (await signInWithPopup(auth, new GoogleAuthProvider())).user;
        }
        localStorage.setItem(SESSION_KEY, JSON.stringify({ email: fbUser.email, displayName: fbUser.displayName }));
        startSession(await resolveProfile(fbUser));
      } catch (e) {
        loginErrMsg = (e && (e.message || e.error || JSON.stringify(e))) || 'Error';
        render();
      }
    };
    document.getElementById('btn-off').onclick = async () => {
      const email = document.getElementById('off-email').value.trim().toLowerCase();
      if (!email) return toast('Email á€‘á€Šá€·á€ºá€•á€«');
      const u = { email, displayName: email.split('@')[0] };
      localStorage.setItem(SESSION_KEY, JSON.stringify(u));
      startSession(await resolveProfile(u));
    };
    return;
  }

  if (profile.role === 'founder' && !previewPOS) {
    root.innerHTML = `
      <div class="topbar">
        <div class="topbar-title"><h2>ðŸ‘‘ Simple Kids POS â€” Founder Panel</h2></div>
        <div class="topbar-actions">
          <button id="go-pos" class="btn btn-gold btn-sm">ðŸ‘¶ POS á€…á€”á€…á€º á€–á€½á€„á€·á€ºá€€á€¼á€Šá€·á€ºá€›á€”á€º</button>
          <button id="out-btn" class="btn btn-outline btn-sm">á€‘á€½á€€á€ºá€™á€Šá€º</button>
        </div>
      </div>
      <div class="container">
        <div class="card">
          <div class="card-title">âž• á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€ºá€†á€­á€¯á€„á€ºá€•á€­á€¯á€„á€ºá€›á€¾á€„á€ºá€¡á€€á€±á€¬á€„á€·á€º (Tenant) á€¡á€žá€…á€ºá€–á€½á€„á€·á€ºá€•á€±á€¸á€›á€”á€º</div>
          <div class="form-grid">
            <div class="field"><label>á€†á€­á€¯á€„á€ºá€¡á€™á€Šá€º</label><input id="t-biz" placeholder="á€á€»á€…á€ºá€…á€›á€¬ á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€ºá€”á€¾á€„á€·á€º á€¡á€žá€¯á€¶á€¸á€¡á€†á€±á€¬á€„á€ºá€†á€­á€¯á€„á€º" /></div>
            <div class="field"><label>á€†á€­á€¯á€„á€ºá€•á€­á€¯á€„á€ºá€›á€¾á€„á€º Gmail</label><input id="t-mail" type="email" placeholder="owner@gmail.com" /></div>
            <div class="field"><label>á€žá€€á€ºá€á€™á€ºá€¸</label><select id="t-days"><option value="30">áƒá€ á€›á€€á€º (á á€œ Free)</option><option value="365">áƒá†á… á€›á€€á€º (á á€”á€¾á€…á€º)</option></select></div>
            <div class="field" style="display:flex; align-items:flex-end;"><button id="t-add" class="btn btn-primary btn-block">á€¡á€€á€±á€¬á€„á€·á€ºá€–á€½á€„á€·á€ºá€•á€±á€¸á€™á€Šá€º</button></div>
          </div>
        </div>
        <div class="card">
          <div class="card-title">ðŸ“‹ á€†á€­á€¯á€„á€ºá€•á€­á€¯á€„á€ºá€›á€¾á€„á€ºá€™á€»á€¬á€¸á€…á€¬á€›á€„á€ºá€¸ (${tenants.length} á€†á€­á€¯á€„á€º)</div>
          <div class="table-wrap"><table>
            <thead><tr><th>á€†á€­á€¯á€„á€ºá€¡á€™á€Šá€º</th><th>Gmail</th><th>á€¡á€á€¼á€±á€¡á€”á€±</th><th>á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€›á€€á€º</th><th>á€…á€®á€™á€¶á€›á€”á€º</th></tr></thead>
            <tbody>
              ${tenants.map((t) => `<tr>
                <td><strong>${escapeHtml(t.businessName)}</strong></td><td>${escapeHtml(t.ownerEmail)}</td>
                <td><span class="badge ${t.planStatus === 'active' ? 'badge-active' : 'badge-expired'}">${escapeHtml(t.planStatus.toUpperCase())}</span></td>
                <td>${escapeHtml(t.expireDate)}</td>
                <td style="display:flex; gap:6px;">
                  <button class="btn btn-sm btn-outline" data-tog="${escapeHtml(t.tenantId)}" data-st="${escapeHtml(t.planStatus)}">${t.planStatus === 'active' ? 'á€•á€­á€á€ºá€™á€Šá€º' : 'á€•á€¼á€”á€ºá€–á€½á€„á€·á€ºá€™á€Šá€º'}</button>
                  <button class="btn btn-sm btn-primary" data-ext="${escapeHtml(t.tenantId)}" data-ex="${escapeHtml(t.expireDate)}">+áƒá€ á€›á€€á€º</button>
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>
        </div>
      </div>`;
    document.getElementById('go-pos').onclick = () => { previewPOS = true; render(); };
    document.getElementById('out-btn').onclick = async () => { localStorage.removeItem(SESSION_KEY); if (auth) await signOut(auth); profile = null; render(); };
    document.getElementById('t-add').onclick = () => {
      const b = document.getElementById('t-biz').value.trim(), m = document.getElementById('t-mail').value.trim().toLowerCase(), d = Number(document.getElementById('t-days').value);
      if (!b || !m) return toast('á€†á€­á€¯á€„á€ºá€¡á€™á€Šá€ºá€”á€¾á€„á€·á€º Gmail á€–á€¼á€Šá€·á€ºá€•á€«');
      const tid = `tenant_${m.replace(/[^a-z0-9]/g, '_')}`;
      const exp = new Date(); exp.setDate(exp.getDate() + d);
      const tObj = { tenantId: tid, businessName: b, ownerEmail: m, planStatus: 'active', expireDate: exp.toISOString().slice(0, 10) };
      tenants = [tObj, ...tenants.filter((x) => x.tenantId !== tid)];
      localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
      if (isFirebaseConfigured && db && navigator.onLine) {
        setDoc(doc(db, 'tenants', tid), tObj).catch(() => {});
        setDoc(doc(db, 'users', m), { email: m, role: 'owner', tenantId: tid, assignedBranchId: 'all_shops' }).catch(() => {});
      }
      toast('á€†á€­á€¯á€„á€ºá€•á€­á€¯á€„á€ºá€›á€¾á€„á€ºá€¡á€€á€±á€¬á€„á€·á€º á€–á€½á€„á€·á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); render();
    };
    root.querySelectorAll('[data-tog]').forEach((btn) => btn.onclick = () => {
      const next = btn.dataset.st === 'active' ? 'expired' : 'active';
      tenants = tenants.map((t) => t.tenantId === btn.dataset.tog ? { ...t, planStatus: next } : t);
      localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
      if (isFirebaseConfigured && db && navigator.onLine) setDoc(doc(db, 'tenants', btn.dataset.tog), { planStatus: next }, { merge: true }).catch(() => {});
      render();
    });
    root.querySelectorAll('[data-ext]').forEach((btn) => btn.onclick = () => {
      const dt = new Date(btn.dataset.ex || todayISO()); dt.setDate(dt.getDate() + 30);
      const ne = dt.toISOString().slice(0, 10);
      tenants = tenants.map((t) => t.tenantId === btn.dataset.ext ? { ...t, planStatus: 'active', expireDate: ne } : t);
      localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
      if (isFirebaseConfigured && db && navigator.onLine) setDoc(doc(db, 'tenants', btn.dataset.ext), { planStatus: 'active', expireDate: ne }, { merge: true }).catch(() => {});
      render();
    });
    return;
  }

  if (profile.tenant?.planStatus === 'expired') {
    root.innerHTML = `
      <div class="login-wrap">
        <div class="login-card" style="text-align:left; max-width:480px;">
          <h1 style="text-align:center;">â³ á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€†á€¯á€¶á€¸á€•á€«á€•á€¼á€®</h1>
          <p style="text-align:center;">á€†á€€á€ºá€œá€€á€ºá€¡á€žá€¯á€¶á€¸á€•á€¼á€¯á€›á€”á€º á€¡á€±á€¬á€€á€ºá€•á€«á€–á€¯á€”á€ºá€¸ / Viber á€™á€¾á€á€…á€ºá€†á€„á€·á€º á€žá€€á€ºá€á€™á€ºá€¸á€á€­á€¯á€¸á€•á€±á€¸á€•á€«á€›á€”á€ºá‹</p>
          ${renderContactCardHTML('ðŸ“ž á€žá€€á€ºá€á€™á€ºá€¸á€á€­á€¯á€¸ á€†á€€á€ºá€žá€½á€šá€ºá€›á€”á€º')}
          <button id="exp-out" class="btn btn-primary btn-block">á€‘á€½á€€á€ºá€™á€Šá€º</button>
        </div>
      </div>`;
    bindGuideEvents(root, toast);
    document.getElementById('exp-out').onclick = () => { localStorage.removeItem(SESSION_KEY); profile = null; render(); };
    return;
  }

  const isOwnerMode = uiRoleMode === 'owner';
  const branches = store.getBranches();
  if (store.activeBranch !== 'all_shops' && !branches.some((b) => b.branchId === store.activeBranch)) {
    store.activeBranch = branches[0]?.branchId || 'shop_1';
  }
  const activeB = store.activeBranch;
  const sum = store.getSummary(rStart, rEnd);
  const kpi = sum[activeB] || { sales: 0, netProfit: 0, stockQty: 0, receivables: 0 };
  const expCount = store.getExpiringCount(activeB);
  const ordPending = store.getPendingOrderCount(activeB);
  const pendingCount = store.getPendingQueue().length;

  root.innerHTML = `
    <div class="topbar">
      <div class="topbar-title">
        <h2>ðŸ‘¶ Simple Kids POS</h2>
        <span class="sync-pill ${navigator.onLine ? '' : 'offline'}">${navigator.onLine ? (pendingCount > 0 ? `â— Syncing (${pendingCount})` : 'â— Sync') : `â— Offline${pendingCount > 0 ? ` (${pendingCount})` : ''}`}</span>
      </div>
      <div class="topbar-actions">
        <button id="btn-device-mode" class="btn btn-xs btn-outline">${deviceLayoutMode === 'tablet' ? 'ðŸ“Ÿ Tablet Mode' : 'ðŸ“± Phone Mode'}</button>
        <button id="btn-role-switch" class="btn btn-xs ${isOwnerMode ? 'btn-gold' : 'btn-outline'}">${isOwnerMode ? 'ðŸ‘” Owner Mode' : 'ðŸ§‘â€ðŸ’» Cashier Mode'}</button>
        ${isOwnerMode ? `<button id="btn-top-pass" class="btn btn-outline btn-xs">ðŸ” Password</button>` : ''}
        ${profile.role === 'founder' ? `<button id="bk-f" class="btn btn-gold btn-xs">ðŸ‘‘ Founder</button>` : ''}
        ${isOwnerMode ? `<button id="ex-btn" class="btn btn-gold btn-xs">ðŸ“Š Excel</button>` : ''}
        <button id="lo-btn" class="btn btn-outline btn-xs">á€‘á€½á€€á€ºá€™á€Šá€º</button>
      </div>
    </div>

    <div class="branch-bar">
      ${branches.map((b) => `<button class="branch-chip ${activeB === b.branchId ? 'active' : ''}" data-br="${escapeHtml(b.branchId)}">ðŸª ${escapeHtml(b.name)}</button>`).join('')}
      ${isOwnerMode ? `<button class="branch-chip consolidated ${activeB === 'all_shops' ? 'active' : ''}" data-br="all_shops">ðŸ“ˆ á€•á€±á€«á€„á€ºá€¸á€á€»á€¯á€•á€º (${branches.length})</button>` : ''}
      ${isOwnerMode ? `<button id="btn-quick-add-branch" class="btn btn-xs btn-outline">âž• á€†á€­á€¯á€„á€ºá€‘á€•á€ºá€á€­á€¯á€¸á€›á€”á€º</button>` : ''}
    </div>

    <div class="nav-tabs">
      <button class="nav-tab ${tab === 'pos' ? 'active' : ''}" data-tb="pos">ðŸ§¾ POS á€¡á€›á€±á€¬á€„á€ºá€¸</button>
      <button class="nav-tab ${tab === 'inv' ? 'active' : ''}" data-tb="inv">ðŸ‘¶ á€€á€¯á€”á€ºá€…á€¬á€›á€„á€ºá€¸ &amp; á€¡á€á€„á€º</button>
      <button class="nav-tab ${tab === 'orders' ? 'active' : ''}" data-tb="orders">ðŸŽ á€¡á€±á€¬á€ºá€’á€« / á€œá€²á€œá€¾á€šá€º${ordPending > 0 ? ` (${ordPending})` : ''}</button>
      <button class="nav-tab ${tab === 'dmg' ? 'active' : ''}" data-tb="dmg">âš ï¸ á€•á€»á€€á€ºá€…á€®á€¸ / á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º</button>
      <button class="nav-tab ${tab === 'trf' ? 'active' : ''}" data-tb="trf">ðŸšš á€†á€­á€¯á€„á€ºá€á€½á€²á€œá€½á€¾á€²á€•á€¼á€±á€¬á€„á€ºá€¸</button>
      <button class="nav-tab ${tab === 'fin' ? 'active' : ''}" data-tb="fin">ðŸ’¸ á€…á€›á€­á€á€º &amp; á€¡á€€á€¼á€½á€±á€¸</button>
      ${isOwnerMode ? `<button class="nav-tab ${tab === 'rep' ? 'active' : ''}" data-tb="rep">ðŸ“Š á€•á€±á€«á€„á€ºá€¸á€á€»á€¯á€•á€º Report</button>` : ''}
      ${isOwnerMode ? `<button class="nav-tab ${tab === 'set' ? 'active' : ''}" data-tb="set">âš™ï¸ á€†á€­á€¯á€„á€ºá€á€½á€² &amp; Password</button>` : ''}
      <button class="nav-tab ${tab === 'guide' ? 'active' : ''}" data-tb="guide">ðŸ“– á€œá€™á€ºá€¸á€Šá€½á€¾á€”á€º &amp; á€†á€€á€ºá€žá€½á€šá€º</button>
    </div>

    <div class="container">
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">${escapeHtml(store.getBranchName(activeB))} á€›á€±á€¬á€„á€ºá€¸á€›á€„á€½á€±</div><div class="kpi-val">${formatKs(kpi.sales)}</div></div>
        ${isOwnerMode ? `<div class="kpi-card teal"><div class="kpi-label">á€¡á€žá€¬á€¸á€á€„á€ºá€¡á€™á€¼á€á€º</div><div class="kpi-val" style="color:#0f766e;">${formatKs(kpi.netProfit)}</div></div>` : ''}
        <div class="kpi-card"><div class="kpi-label">á€œá€€á€ºá€€á€»á€”á€ºá€•á€…á€¹á€…á€Šá€ºá€¸</div><div class="kpi-val">${kpi.stockQty.toLocaleString()}</div></div>
        <div class="kpi-card danger"><div class="kpi-label">á€¡á€€á€¼á€½á€±á€¸á€›á€›á€”á€ºá€€á€»á€”á€º</div><div class="kpi-val" style="color:#dc2626;">${formatKs(kpi.receivables)}</div></div>
        <div class="kpi-card gold" id="kpi-exp-card" style="cursor:pointer;" title="á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º/á€”á€®á€¸ á€•á€…á€¹á€…á€Šá€ºá€¸á€™á€»á€¬á€¸"><div class="kpi-label">á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º/á€”á€®á€¸ (â‰¤á„á… á€›á€€á€º)</div><div class="kpi-val" style="color:${expCount > 0 ? '#c2410c' : '#64748b'};">${expCount} á€™á€»á€­á€¯á€¸</div></div>
      </div>
      <div id="body-area"></div>
    </div>`;

  document.getElementById('kpi-exp-card').onclick = () => { invFilterMode = 'EXP'; tab = 'inv'; render(); };
  document.getElementById('btn-device-mode').onclick = () => {
    deviceLayoutMode = deviceLayoutMode === 'tablet' ? 'phone' : 'tablet';
    applyDeviceLayoutMode();
    toast(deviceLayoutMode === 'tablet' ? 'ðŸ“Ÿ Tablet Mode á€žá€­á€¯á€· á€•á€¼á€±á€¬á€„á€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®' : 'ðŸ“± Phone Mode á€žá€­á€¯á€· á€•á€¼á€±á€¬á€„á€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
    render();
  };
  document.getElementById('btn-role-switch').onclick = () => {
    if (uiRoleMode === 'owner') {
      uiRoleMode = 'cashier';
      if (tab === 'rep' || tab === 'set') tab = 'pos';
      if (store.activeBranch === 'all_shops') store.activeBranch = branches[0]?.branchId || 'shop_1';
      toast('ðŸ§‘â€ðŸ’» Cashier Mode á€žá€­á€¯á€· á€•á€¼á€±á€¬á€„á€ºá€¸á€œá€­á€¯á€€á€ºá€•á€«á€•á€¼á€®');
      render();
    } else {
      requireOwnerPassword('Owner Mode á€žá€­á€¯á€· á€•á€¼á€”á€ºá€á€„á€ºá€á€¼á€„á€ºá€¸', () => {
        uiRoleMode = 'owner';
        toast('ðŸ‘” Owner Mode á€–á€½á€„á€·á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
        render();
      });
    }
  };
  if (document.getElementById('btn-top-pass')) document.getElementById('btn-top-pass').onclick = openChangePasswordModal;
  if (document.getElementById('btn-quick-add-branch')) document.getElementById('btn-quick-add-branch').onclick = () => { tab = 'set'; render(); };
  if (document.getElementById('bk-f')) document.getElementById('bk-f').onclick = () => { previewPOS = false; render(); };
  document.getElementById('lo-btn').onclick = async () => {
    await stopActiveCameraScanner();
    localStorage.removeItem(SESSION_KEY);
    if (auth) await signOut(auth);
    profile = null;
    render();
  };
  if (document.getElementById('ex-btn')) document.getElementById('ex-btn').onclick = async () => { await exportExcel(store, rStart, rEnd); toast('Excel á€–á€­á€¯á€„á€º á€‘á€¯á€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); };

  root.querySelectorAll('[data-br]').forEach((b) => b.onclick = async () => {
    await stopActiveCameraScanner();
    store.activeBranch = b.dataset.br;
    store.state.cart = [];
    if (b.dataset.br === 'all_shops' && (tab === 'pos' || tab === 'trf')) tab = isOwnerMode ? 'rep' : 'inv';
    render();
  });
  root.querySelectorAll('[data-tb]').forEach((b) => b.onclick = async () => {
    await stopActiveCameraScanner();
    tab = b.dataset.tb;
    render();
  });

  const area = document.getElementById('body-area');
  if (tab === 'pos') renderPOS(area);
  else if (tab === 'inv') renderInv(area);
  else if (tab === 'orders') renderOrdersAndExchange(area);
  else if (tab === 'dmg') renderDamages(area);
  else if (tab === 'trf') renderTrf(area);
  else if (tab === 'fin') renderFin(area);
  else if (tab === 'rep') renderRep(area);
  else if (tab === 'set') renderSettings(area);
  else if (tab === 'guide') {
    area.innerHTML = renderGuideBookHTML('');
    bindGuideEvents(area, toast);
  }
}

// ============================================================================
// Tab 1: POS Counter Billing (Origin + Category Filter + % Disc + ORD Scan + Zero KB Bug)
// ============================================================================
function renderPOS(el) {
  if (store.activeBranch === 'all_shops') {
    el.innerHTML = `<div class="card">á€¡á€›á€±á€¬á€„á€ºá€¸á€–á€½á€„á€·á€ºá€›á€”á€º á€¡á€•á€±á€«á€ºá€˜á€¬á€¸á€™á€¾ á€†á€­á€¯á€„á€ºá€á€½á€²á€á€…á€ºá€á€¯á€á€¯á€€á€­á€¯ á€›á€½á€±á€¸á€á€»á€šá€ºá€•á€«á‹</div>`;
    return;
  }
  const speedLabel = { fast: 'Fast', auto: 'Auto', slow: 'Slow BT' }[loadScanPrefs().speedMode] || 'Auto';
  const cats = store.state.customCategories;

  el.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-title">
          <span>ðŸ‘¶ á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º &amp; á€¡á€žá€¯á€¶á€¸á€¡á€†á€±á€¬á€„á€º á€›á€½á€±á€¸á€á€»á€šá€ºá€›á€”á€º</span>
          ${store.state.heldOrders.length > 0 ? `<button id="btn-resume-hold" class="btn btn-xs btn-outline">â¸ï¸ á€†á€­á€¯á€„á€ºá€¸á€‘á€¬á€¸á€…á€¬á€›á€„á€ºá€¸ (${store.state.heldOrders.length})</button>` : ''}
        </div>

        <div class="scan-toolbar">
          <button id="btn-pos-cam" class="btn btn-xs btn-primary">ðŸ“· Scan</button>
          <button id="btn-price-check" class="btn btn-xs ${priceCheckMode ? 'pricecheck-on' : 'btn-outline'}">${priceCheckMode ? 'ðŸ’° á€ˆá€±á€¸á€…á€…á€º Mode: ON' : 'ðŸ’° á€ˆá€±á€¸á€…á€…á€º Mode'}</button>
          <button id="btn-scan-test" class="btn btn-xs btn-outline">âš™ï¸ Scanner á€…á€™á€ºá€¸á€žá€•á€º</button>
          <span class="scan-status ${priceCheckMode ? 'warn' : ''}">${priceCheckMode ? 'â— Price Check ON' : `â— Scanner Ready (${speedLabel})`}</span>
        </div>

        <div id="pos-origin-bar" class="cat-bar" style="padding-bottom:4px; margin-bottom:5px;">
          <button class="cat-chip origin ${selectedOrigin === 'ALL' ? 'active' : ''}" data-ori="ALL">ðŸŒ á€¡á€¬á€¸á€œá€¯á€¶á€¸</button>
          <button class="cat-chip origin ${selectedOrigin === 'TH' ? 'active' : ''}" data-ori="TH">ðŸ‡¹ðŸ‡­ á€‘á€­á€¯á€„á€ºá€¸</button>
          <button class="cat-chip origin ${selectedOrigin === 'CN' ? 'active' : ''}" data-ori="CN">ðŸ‡¨ðŸ‡³ á€á€›á€¯á€á€º</button>
          <button class="cat-chip origin ${selectedOrigin === 'MM' ? 'active' : ''}" data-ori="MM">ðŸ‡²ðŸ‡² á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸</button>
        </div>

        <div id="pos-cat-bar" class="cat-bar">
          <button class="cat-chip ${selectedCat === 'ALL' ? 'active' : ''}" data-cat="ALL">á€¡á€¬á€¸á€œá€¯á€¶á€¸</button>
          ${cats.map((c) => `<button class="cat-chip ${selectedCat === c ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        </div>

        <div class="field" style="margin-bottom:10px;">
          <input id="q-prod" type="text" data-scan-search="1" autocomplete="off" placeholder="ðŸ” Enfant, Balabala, á€’á€­á€¯á€„á€ºá€•á€«, á€”á€­á€¯á€·á€˜á€°á€¸, 0-3M, Barcode á€žá€­á€¯á€· ORD-... á€›á€­á€¯á€€á€ºá€›á€¾á€¬/Scan..." value="${escapeHtml(qProd)}" />
        </div>
        <div id="pos-prod-grid" class="prod-grid"></div>
      </div>
      <div class="card" id="pos-cart-panel"></div>
    </div>

    <div id="phone-float-cart" class="phone-float-bar" style="display:none;"></div>

    <div class="card">
      <div class="card-title">ðŸ•’ á€¡á€›á€±á€¬á€„á€ºá€¸á€˜á€±á€¬á€„á€ºá€á€»á€¬ á€™á€¾á€á€ºá€á€™á€ºá€¸á€™á€»á€¬á€¸</div>
      <div class="table-wrap"><table>
        <thead><tr><th>á€˜á€±á€¬á€„á€ºá€á€»á€¬</th><th>á€›á€€á€ºá€…á€½á€²</th><th>á€á€šá€ºá€žá€°</th><th>á€•á€±á€¸á€á€»á€±á€™á€¾á€¯</th><th class="num">á€…á€¯á€…á€¯á€•á€±á€«á€„á€ºá€¸</th><th>á€œá€¯á€•á€ºá€†á€±á€¬á€„á€ºá€á€»á€€á€º</th></tr></thead>
        <tbody>
          ${store.state.sales.filter((s) => s.branchId === store.activeBranch).slice(0, 20).map((s) => `
            <tr>
              <td><strong>${escapeHtml(s.voucherNo)}</strong></td>
              <td>${escapeHtml(s.date)}</td>
              <td>${escapeHtml(s.customerName)}</td>
              <td><span class="badge ${s.paymentMethod === 'Credit' ? 'badge-credit' : 'badge-active'}">${escapeHtml(s.paymentMethod)}</span></td>
              <td class="num"><strong>${formatKs(s.totalAmount)}</strong></td>
              <td style="display:flex; gap:5px;">
                <button class="btn btn-xs btn-primary" data-print-sale="${escapeHtml(s.id)}">ðŸ–¨ï¸ á€˜á€±á€¬á€„á€ºá€á€»á€¬</button>
                <button class="btn btn-xs btn-danger" data-del-sale="${escapeHtml(s.id)}">á€–á€»á€€á€ºá€™á€Šá€º</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>
    </div>
  `;

  function updateProductGridOnly() {
    const gridEl = document.getElementById('pos-prod-grid');
    if (!gridEl) return;
    const rawTerm = qProd.trim().toLowerCase();
    const normTerm = normalizeBarcode(qProd).toLowerCase();
    const items = store.state.inventory.filter((i) => {
      if (i.branchId !== store.activeBranch) return false;
      if (selectedOrigin !== 'ALL' && (i.origin || '') !== selectedOrigin) return false;
      if (selectedCat !== 'ALL' && (i.category || '') !== selectedCat) return false;
      const hay = `${i.itemName} ${i.brandName} ${i.variant || ''} ${i.category || ''} ${i.unit} ${i.barcode || ''} ${ORIGIN_LABEL[i.origin] || ''}`.toLowerCase();
      return !rawTerm || hay.includes(rawTerm) || hay.includes(normTerm);
    });

    gridEl.innerHTML = items.length === 0
      ? `<p style="color:#64748b; font-size:13px;">á€›á€¾á€¬á€–á€½á€±á€žá€±á€¬ á€•á€…á€¹á€…á€Šá€ºá€¸ á€™á€á€½á€±á€·á€•á€«</p>`
      : items.map((i) => {
        const isSplittable = i.unit.includes('á€–á€¬') || i.unit.includes('á€’á€«á€‡á€„á€º') || i.unit.includes('á€•á€«á€€á€„á€º') || i.unit.includes('á€¡á€…á€¯á€¶') || i.unit.includes('á€€á€á€º');
        const expDays = daysUntil(i.expiryDate);
        return `
          <div class="prod-item ${Number(i.qty) <= 3 ? 'low-stock' : ''} ${expDays !== null && expDays <= 45 ? 'exp-warn' : ''}" data-add="${escapeHtml(i.id)}">
            <div>
              <div class="prod-badges">
                <span class="prod-brand">${escapeHtml(i.brandName)}</span>
                ${i.origin ? `<span class="prod-origin ${i.origin === 'CN' ? 'cn' : i.origin === 'TH' ? 'th' : ''}">${i.origin === 'CN' ? 'á€á€›á€¯á€á€º' : i.origin === 'TH' ? 'á€‘á€­á€¯á€„á€ºá€¸' : 'á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸'}</span>` : ''}
              </div>
              <div class="prod-name">${escapeHtml(i.itemName)}</div>
              ${i.variant ? `<div class="prod-variant">ðŸ“ ${escapeHtml(i.variant)}</div>` : ''}
              ${i.barcode ? `<div class="prod-code">â–Œ ${escapeHtml(i.barcode)}</div>` : ''}
              ${expDays !== null && expDays <= 45 ? `<div class="prod-exp">${expDays <= 0 ? 'âš ï¸ á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º' : `â³ ${expDays} á€›á€€á€ºá€€á€»á€”á€º`}</div>` : ''}
              <div class="prod-meta">${escapeHtml(i.unit.split(' (')[0])} â€¢ á€€á€»á€”á€º: <strong style="color:${Number(i.qty) <= 3 ? '#dc2626' : '#0f172a'};">${i.qty}</strong></div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:7px; padding-top:5px; border-top:1px dashed #e2e8f0; gap:4px;">
              <span class="prod-price">${formatKs(i.sellPrice)}</span>
              ${isSplittable && Number(i.qty) > 0 ? `<button class="btn btn-xs btn-outline" data-split-pos="${escapeHtml(i.id)}">ðŸ“¦ á€á€½á€²á€›á€±á€¬á€„á€ºá€¸</button>` : ''}
            </div>
          </div>
        `;
      }).join('');

    gridEl.querySelectorAll('[data-add]').forEach((card) => {
      card.onclick = (e) => {
        if (e.target.dataset.splitPos) return;
        const it = store.state.inventory.find((x) => x.id === card.dataset.add);
        if (!it) return;
        if (priceCheckMode) { openPriceCheckModal(it); return; }
        addItemToCart(it);
        playScanSound('ok');
      };
    });

    gridEl.querySelectorAll('[data-split-pos]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const it = store.state.inventory.find((x) => x.id === btn.dataset.splitPos);
        if (it) openPackSplitModal(it);
      };
    });
  }

  function updateCartPanelOnly() {
    const cartEl = document.getElementById('pos-cart-panel');
    const floatBar = document.getElementById('phone-float-cart');
    if (!cartEl) return;
    const subTotal = store.state.cart.reduce((s, c) => s + c.sellPrice * c.qty, 0);
    const totalCount = store.state.cart.reduce((s, c) => s + c.qty, 0);

    if (floatBar) {
      if (deviceLayoutMode === 'phone' && totalCount > 0) {
        floatBar.style.display = 'flex';
        floatBar.innerHTML = `<span>ðŸ›’ á€á€¼á€„á€ºá€¸á€á€±á€¬á€„á€ºá€¸á€€á€¼á€Šá€·á€ºá€›á€”á€º (${totalCount} á€á€¯)</span><span>${formatKs(subTotal)} â–¾</span>`;
        floatBar.onclick = () => cartEl.scrollIntoView({ behavior: 'smooth' });
      } else {
        floatBar.style.display = 'none';
      }
    }

    cartEl.innerHTML = `
      <div class="card-title">
        <span>ðŸ§¾ á€¡á€›á€±á€¬á€„á€ºá€¸á€˜á€±á€¬á€„á€ºá€á€»á€¬</span>
        <div style="display:flex; gap:5px;">
          ${store.state.cart.length > 0 ? `<button id="btn-hold-order" class="btn btn-xs btn-outline">â¸ï¸ á€á€á€†á€­á€¯á€„á€ºá€¸á€™á€Šá€º</button>` : ''}
          ${store.state.cart.length > 0 ? `<button id="btn-clear-cart" class="btn btn-xs btn-outline" style="color:#dc2626;">âœ• á€›á€¾á€„á€ºá€¸á€™á€Šá€º</button>` : ''}
        </div>
      </div>
      ${store.state.cart.length === 0 ? `<p style="color:#64748b; font-size:12px; padding:10px 0;">á€˜á€šá€ºá€˜á€€á€ºá€™á€¾ á€•á€…á€¹á€…á€Šá€ºá€¸á€€á€­á€¯ á€”á€¾á€­á€•á€ºá (á€žá€­á€¯á€·á€™á€Ÿá€¯á€á€º <strong>ðŸ“· Scan</strong> / á€¡á€•á€¼á€„á€º Scanner á€–á€¼á€„á€·á€º) á€‘á€Šá€·á€ºá€•á€«á‹</p>` : ''}
      ${store.state.cart.map((c) => `
        <div class="cart-row">
          <div style="flex:1; min-width:0;">
            <strong>${escapeHtml(c.itemName)}</strong> <span style="font-size:11px; color:#64748b;">(${escapeHtml(c.brandName)}${c.variant ? ` - ${escapeHtml(c.variant)}` : ''})</span><br/>
            <span style="font-size:11px; color:#64748b;">${formatKs(c.sellPrice)} Ã— ${c.qty} = <strong style="color:#0f172a;">${formatKs(c.sellPrice * c.qty)}</strong></span>
          </div>
          <div class="qty-ctrl">
            <button class="qty-btn" data-m="${escapeHtml(c.invId)}">-</button>
            <button class="qty-pill-num" data-edit-qty="${escapeHtml(c.invId)}">${c.qty}</button>
            <button class="qty-btn" data-p="${escapeHtml(c.invId)}">+</button>
          </div>
        </div>
      `).join('')}

      <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:8px;">
        <button class="btn btn-xs btn-outline" data-pct="5">5% á€œá€»á€¾á€±á€¬á€·</button>
        <button class="btn btn-xs btn-outline" data-pct="10">10% á€œá€»á€¾á€±á€¬á€·</button>
        <button class="btn btn-xs btn-outline" data-pct="15">15% á€œá€»á€¾á€±á€¬á€·</button>
      </div>

      <div class="form-grid" style="margin-top:8px;">
        <div class="field"><label>á€„á€½á€±á€•á€±á€¸á€á€»á€±á€™á€¾á€¯</label><select id="p-pay"><option value="Cash">ðŸ’µ á€œá€€á€ºá€„á€„á€ºá€¸ (Cash)</option><option value="KBZPay">ðŸ“± KBZPay / Wave</option><option value="Credit">ðŸ“’ á€¡á€€á€¼á€½á€±á€¸ (Credit)</option></select></div>
        <div class="field"><label>á€œá€»á€¾á€±á€¬á€·á€ˆá€±á€¸ (Discount Ks)</label><input id="p-disc" type="number" value="0" /></div>
        <div class="field"><label>á€á€šá€ºá€žá€°á€•á€±á€¸á€„á€½á€± (Ks)</label><input id="p-recv" type="number" placeholder="á€•á€±á€¸á€„á€½á€±á€›á€­á€¯á€€á€ºá€•á€«" /></div>
        <div class="field"><label>á€á€šá€ºá€žá€°á€¡á€™á€Šá€º</label><input id="p-cust" placeholder="á€œá€€á€ºá€„á€„á€ºá€¸á€á€šá€ºá€žá€°" /></div>
      </div>
      <div class="field" style="margin-top:8px;">
        <label>á€˜á€±á€¬á€„á€ºá€á€»á€¬á€™á€¾á€á€ºá€á€»á€€á€º (á€›á€¾á€­á€œá€»á€¾á€„á€º)</label>
        <input id="p-note" placeholder="á€¥á€•á€™á€¬ - á€œá€€á€ºá€†á€±á€¬á€„á€ºá€‘á€¯á€•á€ºá€•á€¼á€®á€¸ / á‡ á€›á€€á€ºá€¡á€á€½á€„á€ºá€¸ á€†á€­á€¯á€’á€ºá€œá€²á€”á€­á€¯á€„á€ºá€žá€Šá€º" />
      </div>

      <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:8px;">
        <button class="btn btn-xs btn-outline" data-qcash="5000">5,000</button>
        <button class="btn btn-xs btn-outline" data-qcash="10000">10,000</button>
        <button class="btn btn-xs btn-outline" data-qcash="20000">20,000</button>
        <button class="btn btn-xs btn-outline" data-qcash="50000">50,000</button>
        <button class="btn btn-xs btn-outline" data-qcash="100000">100,000</button>
      </div>

      <div style="background:#f8fafc; border:1px solid #e2e8f0; padding:10px; border-radius:10px; margin:10px 0; font-size:14px;">
        <div style="display:flex; justify-content:space-between; font-weight:800; font-size:17px;"><span>á€€á€»á€žá€„á€·á€ºá€„á€½á€±:</span><span id="lbl-grand-total" style="color:#0369a1;">${formatKs(subTotal)}</span></div>
        <div style="display:flex; justify-content:space-between; color:#d97706; font-weight:700; margin-top:4px;"><span>á€•á€¼á€”á€ºá€¡á€™á€ºá€¸á€„á€½á€± (Change):</span><span id="lbl-change">0 Ks</span></div>
      </div>
      <button id="p-save" class="btn btn-primary btn-block" style="padding:13px; font-size:14px;">âœ… á€¡á€›á€±á€¬á€„á€ºá€¸á€¡á€á€Šá€ºá€•á€¼á€¯á€™á€Šá€º &amp; á€˜á€±á€¬á€„á€ºá€á€»á€¬á€‘á€¯á€á€ºá€™á€Šá€º</button>
    `;

    const calcChange = () => {
      const disc = Number(document.getElementById('p-disc')?.value || 0);
      const recv = Number(document.getElementById('p-recv')?.value || 0);
      const grand = Math.max(0, subTotal - disc);
      document.getElementById('lbl-grand-total').textContent = formatKs(grand);
      document.getElementById('lbl-change').textContent = recv > 0 ? formatKs(Math.max(0, recv - grand)) : '0 Ks';
    };
    document.getElementById('p-disc').oninput = calcChange;
    document.getElementById('p-recv').oninput = calcChange;

    cartEl.querySelectorAll('[data-pct]').forEach((btn) => btn.onclick = () => {
      const pct = Number(btn.dataset.pct);
      document.getElementById('p-disc').value = Math.round((subTotal * pct) / 100 / 50) * 50;
      calcChange();
    });
    cartEl.querySelectorAll('[data-qcash]').forEach((btn) => btn.onclick = () => {
      document.getElementById('p-recv').value = btn.dataset.qcash;
      calcChange();
    });
    cartEl.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => {
      const c = store.state.cart.find((x) => x.invId === b.dataset.m);
      if (c) { c.qty -= 1; if (c.qty <= 0) store.state.cart = store.state.cart.filter((x) => x.invId !== c.invId); }
      updateCartPanelOnly();
    });
    cartEl.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => {
      const c = store.state.cart.find((x) => x.invId === b.dataset.p);
      if (c) c.qty += 1;
      updateCartPanelOnly();
    });
    cartEl.querySelectorAll('[data-edit-qty]').forEach((b) => b.onclick = () => {
      const c = store.state.cart.find((x) => x.invId === b.dataset.editQty);
      if (!c) return;
      const val = prompt(`${c.itemName} á€¡á€›á€±á€¡á€á€½á€€á€º á€›á€­á€¯á€€á€ºá€‘á€Šá€·á€ºá€•á€«:`, c.qty);
      if (val === null) return;
      const num = Number(val);
      if (num > 0) c.qty = num;
      else store.state.cart = store.state.cart.filter((x) => x.invId !== c.invId);
      updateCartPanelOnly();
    });
    if (document.getElementById('btn-clear-cart')) {
      document.getElementById('btn-clear-cart').onclick = () => { store.state.cart = []; updateCartPanelOnly(); };
    }
    if (document.getElementById('btn-hold-order')) {
      document.getElementById('btn-hold-order').onclick = () => {
        store.state.heldOrders.push({ id: uid('hold'), time: new Date().toTimeString().slice(0, 5), items: [...store.state.cart] });
        store.state.cart = [];
        store.save();
        toast('á€¡á€›á€±á€¬á€„á€ºá€¸á€…á€¬á€›á€„á€ºá€¸ á€á€á€†á€­á€¯á€„á€ºá€¸á€‘á€¬á€¸á€œá€­á€¯á€€á€ºá€•á€«á€•á€¼á€®');
      };
    }

    document.getElementById('p-save').onclick = () => {
      if (store.state.cart.length === 0) return toast('á€•á€…á€¹á€…á€Šá€ºá€¸ á€›á€½á€±á€¸á€•á€«');
      const pay = document.getElementById('p-pay').value;
      const disc = Number(document.getElementById('p-disc').value || 0);
      const recv = Number(document.getElementById('p-recv').value || 0);
      const cust = document.getElementById('p-cust').value.trim() || (pay === 'Credit' ? 'á€¡á€€á€¼á€½á€±á€¸á€á€šá€ºá€žá€°' : 'á€œá€€á€ºá€„á€„á€ºá€¸á€á€šá€ºá€žá€°');
      const note = document.getElementById('p-note').value.trim();
      const grandTotal = Math.max(0, subTotal - disc);
      const cost = store.state.cart.reduce((s, c) => s + c.costPrice * c.qty, 0);
      const soldItems = [...store.state.cart];

      for (const c of soldItems) {
        const inv = store.state.inventory.find((i) => i.id === c.invId);
        if (inv) store.put('inventory', inv.id, { ...inv, qty: Math.max(0, Number(inv.qty) - c.qty) });
      }
      const brIdx = store.getBranches().findIndex((b) => b.branchId === store.activeBranch) + 1;
      const vNo = voucherNoFor(brIdx || 1);
      const saleObj = {
        branchId: store.activeBranch, voucherNo: vNo, date: todayISO(), time: new Date().toTimeString().slice(0, 5),
        items: soldItems, subTotal, discount: disc, totalAmount: grandTotal, receivedAmount: recv,
        totalCost: cost, profit: grandTotal - cost, paymentMethod: pay, customerName: cust, note
      };
      store.put('sales', uid('sale'), saleObj);
      if (pay === 'Credit') {
        store.put('receivables', uid('recv'), { branchId: store.activeBranch, voucherNo: vNo, date: todayISO(), customerName: cust, totalCredit: grandTotal, balance: grandTotal });
      }
      store.state.cart = [];
      store.save();
      playScanSound('ok');
      openReceiptModal(saleObj);
    };
  }

  window.__updateKidsCart = updateCartPanelOnly;

  document.getElementById('btn-pos-cam').onclick = () => {
    openCameraScannerModal({
      title: priceCheckMode ? 'ðŸ’° á€ˆá€±á€¸á€…á€…á€ºá€›á€”á€º Barcode Scan á€–á€á€ºá€•á€«' : 'ðŸ“· á€€á€œá€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸ / ORD-... á€œá€€á€ºá€™á€¾á€á€º Scan á€–á€á€ºá€•á€«',
      allowContinuous: !priceCheckMode,
      toast,
      onScan: (code, meta) => handleGlobalBarcodeScan(code, meta)
    });
  };
  document.getElementById('btn-price-check').onclick = () => {
    priceCheckMode = !priceCheckMode;
    toast(priceCheckMode ? 'ðŸ’° á€ˆá€±á€¸á€…á€…á€º Mode á€–á€½á€„á€·á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®' : 'ðŸ§¾ á€•á€¯á€¶á€™á€¾á€”á€º á€¡á€›á€±á€¬á€„á€ºá€¸ Mode á€•á€¼á€”á€ºá€•á€¼á€±á€¬á€„á€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
    renderPOS(el);
  };
  document.getElementById('btn-scan-test').onclick = () => { openScannerTestModal({ toast, onPrefsChanged: () => renderPOS(el) }); };

  document.getElementById('q-prod').addEventListener('input', (e) => {
    qProd = e.target.value;
    updateProductGridOnly();
  });

  document.getElementById('pos-origin-bar').querySelectorAll('[data-ori]').forEach((btn) => {
    btn.onclick = () => {
      selectedOrigin = btn.dataset.ori;
      document.getElementById('pos-origin-bar').querySelectorAll('[data-ori]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      updateProductGridOnly();
    };
  });

  document.getElementById('pos-cat-bar').querySelectorAll('[data-cat]').forEach((btn) => {
    btn.onclick = () => {
      selectedCat = btn.dataset.cat;
      document.getElementById('pos-cat-bar').querySelectorAll('[data-cat]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      updateProductGridOnly();
    };
  });

  if (document.getElementById('btn-resume-hold')) {
    document.getElementById('btn-resume-hold').onclick = () => {
      const last = store.state.heldOrders.pop();
      if (last) { store.state.cart = last.items; store.save(); toast('á€†á€­á€¯á€„á€ºá€¸á€‘á€¬á€¸á€žá€±á€¬ á€…á€¬á€›á€„á€ºá€¸ á€•á€¼á€”á€ºá€–á€½á€„á€·á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); }
    };
  }

  el.querySelectorAll('[data-print-sale]').forEach((btn) => btn.onclick = () => {
    const s = store.state.sales.find((x) => x.id === btn.dataset.printSale);
    if (s) openReceiptModal(s);
  });
  el.querySelectorAll('[data-del-sale]').forEach((btn) => btn.onclick = () => {
    const s = store.state.sales.find((x) => x.id === btn.dataset.delSale);
    if (!s) return;
    requireOwnerPassword(`á€˜á€±á€¬á€„á€ºá€á€»á€¬ (${s.voucherNo}) á€–á€»á€€á€ºá€žá€­á€™á€ºá€¸á€á€¼á€„á€ºá€¸`, () => {
      for (const it of (s.items || [])) {
        const inv = store.state.inventory.find((x) => x.id === it.invId);
        if (inv) store.put('inventory', inv.id, { ...inv, qty: Number(inv.qty || 0) + Number(it.qty || 0) });
      }
      store.remove('sales', s.id);
      toast('á€˜á€±á€¬á€„á€ºá€á€»á€¬ á€–á€»á€€á€ºá€•á€¼á€®á€¸ á€œá€€á€ºá€€á€»á€”á€ºá€•á€¼á€”á€ºá€•á€±á€«á€„á€ºá€¸á€•á€±á€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
    });
  });

  updateProductGridOnly();
  updateCartPanelOnly();
}

// ============================================================================
// Tab 2: Kids Inventory, China/Thailand Brands, Custom Category, Barcode, Expiry & Purchases
// ============================================================================
function renderInv(el) {
  const isOwnerMode = uiRoleMode === 'owner';
  const bId = store.activeBranch === 'all_shops' ? (store.getBranches()[0]?.branchId || 'shop_1') : store.activeBranch;
  const allBranchItems = store.state.inventory.filter((i) => store.activeBranch === 'all_shops' ? true : i.branchId === store.activeBranch);
  const missingBcCount = allBranchItems.filter((i) => !normalizeBarcode(i.barcode)).length;
  const purList = store.state.purchases.filter((p) => store.activeBranch === 'all_shops' ? true : p.branchId === store.activeBranch);
  const cats = store.state.customCategories;

  el.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>ðŸ‘¶ á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€º / á€¡á€žá€¯á€¶á€¸á€¡á€†á€±á€¬á€„á€º á€¡á€žá€…á€ºá€‘á€Šá€·á€ºá€›á€”á€º (${escapeHtml(store.getBranchName(bId))})</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button id="btn-bulk-preset" class="btn btn-gold btn-sm">âš¡ á€€á€œá€±á€¸á€¡á€á€á€ºá€¡á€‘á€Šá€ºá€”á€¾á€„á€·á€º á€¡á€žá€¯á€¶á€¸á€¡á€†á€±á€¬á€„á€ºá€¡á€…á€¯á€¶ (á…á„ á€™á€»á€­á€¯á€¸) á-á€á€»á€€á€ºá€”á€¾á€­á€•á€ºá€‘á€Šá€·á€ºá€™á€Šá€º</button>
          <button id="btn-print-all-labels" class="btn btn-teal btn-sm">ðŸ·ï¸ á€…á€á€…á€ºá€€á€¬á€‘á€¯á€á€ºá€™á€Šá€º</button>
        </div>
      </div>

      <div class="form-grid">
        <div class="field" style="grid-column: 1 / -1;">
          <label>Barcode (Scanner á€–á€¼á€„á€·á€º á€–á€á€ºá€•á€« / á€€á€¯á€’á€ºá€‘á€¯á€á€ºá€•á€« / á€™á€‘á€Šá€·á€ºá€œá€Šá€ºá€¸á€›á€•á€«)</label>
          <div class="input-with-btn">
            <input id="i-barcode" type="text" data-barcode-input="1" placeholder="á€¥á€•á€™á€¬ - 2020000000013 á€žá€­á€¯á€·á€™á€Ÿá€¯á€á€º Scanner á€–á€¼á€„á€·á€º á€á€…á€ºá€á€»á€€á€ºá€–á€á€ºá€•á€«" />
            <button type="button" id="btn-inv-cam" class="btn btn-xs btn-primary">ðŸ“· Scan</button>
            <button type="button" id="btn-gen-bc" class="btn btn-xs btn-gold">âš¡ á€€á€¯á€’á€ºá€‘á€¯á€á€º</button>
          </div>
          <div id="bc-match-hint" style="font-size:11px; color:#0369a1; margin-top:3px;"></div>
        </div>

        <div class="field">
          <label>á€¡á€™á€»á€­á€¯á€¸á€¡á€…á€¬á€¸ (á€›á€½á€±á€¸á€›á€”á€º/á€¡á€žá€…á€ºá€›á€­á€¯á€€á€ºá€‘á€Šá€·á€ºá€›á€”á€º)</label>
          <input id="i-cat" list="kids-cat-list" value="${escapeHtml(cats[0])}" placeholder="á€¡á€™á€»á€­á€¯á€¸á€¡á€…á€¬á€¸ á€›á€½á€±á€¸ á€žá€­á€¯á€· á€¡á€žá€…á€ºá€›á€­á€¯á€€á€ºá€•á€«" />
          <datalist id="kids-cat-list">${cats.map((c) => `<option value="${escapeHtml(c)}">`).join('')}</datalist>
        </div>
        <div class="field">
          <label>á€‘á€¯á€á€ºá€œá€¯á€•á€ºá€›á€¬á€’á€±á€ž (Origin)</label>
          <select id="i-origin"><option value="TH">ðŸ‡¹ðŸ‡­ á€‘á€­á€¯á€„á€ºá€¸ (Thailand)</option><option value="CN">ðŸ‡¨ðŸ‡³ á€á€›á€¯á€á€º (China)</option><option value="MM">ðŸ‡²ðŸ‡² á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸ (Myanmar)</option></select>
        </div>
        <div class="field">
          <label>á€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€™á€Šá€º *</label>
          <input id="i-name" placeholder="á€¥á€•á€™á€¬ - Romper, MamyPoko, Pigeon á€”á€­á€¯á€·á€˜á€°á€¸..." />
        </div>
        <div class="field">
          <label>á€á€¶á€†á€­á€•á€º (á€‘á€­á€¯á€„á€ºá€¸/á€á€›á€¯á€á€º á€›á€½á€±á€¸ á€žá€­á€¯á€· á€¡á€žá€…á€ºá€›á€­á€¯á€€á€ºá€•á€«)</label>
          <input id="i-brand" list="kids-brand-list" placeholder="Enfant / Balabala / D-nee / Pigeon..." />
          <datalist id="kids-brand-list">${store.state.customBrands.map((b) => `<option value="${escapeHtml(b)}">`).join('')}</datalist>
        </div>
        <div class="field">
          <label>á€¡á€žá€€á€º / á€†á€­á€¯á€’á€º / á€¡á€›á€±á€¬á€„á€º</label>
          <input id="i-var" placeholder="á€¥á€•á€™á€¬ - 0-3M / Cream á€žá€­á€¯á€· Size M (54 pcs)" />
        </div>
        <div class="field"><label>á€šá€°á€”á€…á€º (á€¡á€€á€¼á€®á€¸á€†á€¯á€¶á€¸á€™á€¾ á€¡á€žá€±á€¸á€†á€¯á€¶á€¸)</label><select id="i-unit">${KIDS_UNITS.map((u) => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join('')}</select></div>
        <div class="field"><label>á€¡á€›á€„á€ºá€¸á€ˆá€±á€¸ (Cost Ks)</label><input id="i-cost" type="number" placeholder="9500" /></div>
        <div class="field"><label>á€›á€±á€¬á€„á€ºá€¸á€ˆá€±á€¸ (Sell Ks)</label><input id="i-sell" type="number" placeholder="13500" /></div>
        <div class="field"><label>á€¡á€á€„á€º / á€œá€€á€ºá€€á€»á€”á€º á€¡á€›á€±á€¡á€á€½á€€á€º</label><input id="i-qty" type="number" value="15" /></div>
        <div class="field"><label>á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€›á€€á€º (á€’á€­á€¯á€„á€ºá€•á€«/á€•á€±á€«á€„á€ºá€’á€«/á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸)</label><input id="i-exp" type="date" /></div>
      </div>
      <button id="i-add" class="btn btn-primary" style="margin-top:10px;">âž• á€…á€¬á€›á€„á€ºá€¸á€žá€½á€„á€ºá€¸ &amp; á€žá€­á€™á€ºá€¸á€†á€Šá€ºá€¸á€™á€Šá€º</button>
    </div>

    <div class="card">
      <div class="card-title">
        <span>ðŸ“‹ á€œá€€á€ºá€€á€»á€”á€º á€€á€œá€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸á€…á€¬á€›á€„á€ºá€¸ (${allBranchItems.length} á€™á€»á€­á€¯á€¸)</span>
        <div style="display:flex; gap:5px; flex-wrap:wrap;">
          <button class="btn btn-xs ${invFilterMode === 'ALL' ? 'btn-primary' : 'btn-outline'}" data-invf="ALL">á€¡á€¬á€¸á€œá€¯á€¶á€¸</button>
          <button class="btn btn-xs ${invFilterMode === 'LOW' ? 'btn-danger' : 'btn-outline'}" data-invf="LOW">á€œá€€á€ºá€€á€»á€”á€ºá€”á€Šá€ºá€¸ (â‰¤3)</button>
          <button class="btn btn-xs ${invFilterMode === 'EXP' ? 'btn-gold' : 'btn-outline'}" data-invf="EXP">á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º/á€”á€®á€¸</button>
          <button class="btn btn-xs ${invFilterMode === 'NOBC' ? 'btn-teal' : 'btn-outline'}" data-invf="NOBC">Barcode á€™á€•á€« (${missingBcCount})</button>
          ${missingBcCount > 0 ? `<button id="btn-gen-missing-bc" class="btn btn-xs btn-teal">âš¡ á€€á€¯á€’á€ºá€™á€•á€«á€žá€Šá€ºá€™á€»á€¬á€¸ á€€á€¯á€’á€ºá€‘á€¯á€á€º</button>` : ''}
          ${allBranchItems.length > 0 ? `<button id="i-clear-all" class="btn btn-xs btn-danger">ðŸ—‘ï¸ á€¡á€¬á€¸á€œá€¯á€¶á€¸á€–á€»á€€á€º</button>` : ''}
        </div>
      </div>
      <div class="field" style="margin-bottom:9px;">
        <input id="inv-search" type="text" data-scan-search="1" autocomplete="off" placeholder="ðŸ” á€…á€¬á€›á€„á€ºá€¸á€›á€¾á€¬á€›á€”á€º (á€¡á€™á€Šá€º / á€á€¶á€†á€­á€•á€º / á€¡á€žá€€á€º / á€†á€­á€¯á€’á€º / Barcode)..." value="${escapeHtml(qInv)}" />
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>á€†á€­á€¯á€„á€º</th><th>Barcode</th><th>á€”á€­á€¯á€„á€ºá€„á€¶</th><th>á€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€™á€Šá€º</th><th>á€á€¶á€†á€­á€•á€º</th><th>á€¡á€žá€€á€º/á€†á€­á€¯á€’á€º/á€¡á€›á€±á€¬á€„á€º</th><th>á€šá€°á€”á€…á€º</th>${isOwnerMode ? `<th class="num">á€¡á€›á€„á€ºá€¸</th>` : ''}<th class="num">á€›á€±á€¬á€„á€ºá€¸á€ˆá€±á€¸</th><th class="num">á€œá€€á€ºá€€á€»á€”á€º</th><th>á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º</th><th>á€œá€¯á€•á€ºá€†á€±á€¬á€„á€ºá€á€»á€€á€º</th></tr></thead>
        <tbody id="inv-table-body"></tbody>
      </table></div>
    </div>

    <div class="card">
      <div class="card-title">ðŸ“¥ á€¡á€á€„á€ºá€…á€¬á€›á€„á€ºá€¸ á€™á€¾á€á€ºá€á€™á€ºá€¸á€™á€»á€¬á€¸ (á€•á€¼á€„á€º/á€–á€»á€€á€ºá€›á€”á€º Owner Password á€œá€­á€¯á€žá€Šá€º)</div>
      <div class="table-wrap"><table>
        <thead><tr><th>á€›á€€á€ºá€…á€½á€²</th><th>á€†á€­á€¯á€„á€º</th><th>Barcode</th><th>á€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€™á€Šá€º</th><th>á€á€¶á€†á€­á€•á€º</th><th>á€šá€°á€”á€…á€º</th><th class="num">á€¡á€›á€±á€¡á€á€½á€€á€º</th>${isOwnerMode ? `<th class="num">á€¡á€›á€„á€ºá€¸á€á€”á€ºá€–á€­á€¯á€¸</th>` : ''}<th>á€œá€¯á€•á€ºá€†á€±á€¬á€„á€ºá€á€»á€€á€º</th></tr></thead>
        <tbody>
          ${purList.slice(0, 60).map((p) => `<tr>
            <td>${escapeHtml(p.date)}</td>
            <td>${escapeHtml(store.getBranchName(p.branchId))}</td>
            <td><code>${escapeHtml(p.barcode || '-')}</code></td>
            <td><strong>${escapeHtml(p.itemName)}</strong></td>
            <td>${escapeHtml(p.brandName)}</td>
            <td>${escapeHtml(p.unit.split(' (')[0])}</td>
            <td class="num"><strong>${p.qty}</strong></td>
            ${isOwnerMode ? `<td class="num">${formatKs(p.totalCost)}</td>` : ''}
            <td style="display:flex; gap:5px;">
              <button class="btn btn-xs btn-outline" data-edit-pur="${escapeHtml(p.id)}">á€•á€¼á€„á€ºá€™á€Šá€º</button>
              <button class="btn btn-xs btn-danger" data-del-pur="${escapeHtml(p.id)}">á€–á€»á€€á€ºá€™á€Šá€º</button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    </div>
  `;

  function updateInvTableOnly() {
    const tb = document.getElementById('inv-table-body');
    if (!tb) return;
    const raw = qInv.trim().toLowerCase();
    const norm = normalizeBarcode(qInv).toLowerCase();
    const rows = allBranchItems.filter((i) => {
      if (invFilterMode === 'LOW' && Number(i.qty) > 3) return false;
      if (invFilterMode === 'NOBC' && normalizeBarcode(i.barcode)) return false;
      if (invFilterMode === 'EXP') { const d = daysUntil(i.expiryDate); if (d === null || d > 45) return false; }
      if (!raw) return true;
      const hay = `${i.itemName} ${i.brandName} ${i.variant || ''} ${i.category || ''} ${i.unit} ${i.barcode || ''}`.toLowerCase();
      return hay.includes(raw) || hay.includes(norm);
    });

    tb.innerHTML = rows.length === 0
      ? `<tr><td colspan="${isOwnerMode ? 12 : 11}" style="color:#64748b; text-align:center;">á€›á€¾á€¬á€–á€½á€±á€žá€±á€¬ á€•á€…á€¹á€…á€Šá€ºá€¸ á€™á€á€½á€±á€·á€•á€«</td></tr>`
      : rows.map((i) => {
        const isSplittable = i.unit.includes('á€–á€¬') || i.unit.includes('á€’á€«á€‡á€„á€º') || i.unit.includes('á€•á€«á€€á€„á€º') || i.unit.includes('á€¡á€…á€¯á€¶') || i.unit.includes('á€€á€á€º');
        const expDays = daysUntil(i.expiryDate);
        const expBadge = !i.expiryDate ? '-' : expDays <= 0 ? `<span class="badge badge-expired">${escapeHtml(i.expiryDate)}</span>` : expDays <= 45 ? `<span class="badge badge-warn">${escapeHtml(i.expiryDate)}</span>` : `<span class="badge badge-active">${escapeHtml(i.expiryDate)}</span>`;
        return `<tr>
          <td>${escapeHtml(store.getBranchName(i.branchId))}</td>
          <td><code style="font-size:11px;">${escapeHtml(i.barcode || '-')}</code></td>
          <td>${ORIGIN_LABEL[i.origin] || '-'}</td>
          <td><strong>${escapeHtml(i.itemName)}</strong></td>
          <td><span class="prod-brand">${escapeHtml(i.brandName)}</span></td>
          <td>${escapeHtml(i.variant || '-')}</td>
          <td>${escapeHtml(i.unit.split(' (')[0])}</td>
          ${isOwnerMode ? `<td class="num">${formatKs(i.costPrice)}</td>` : ''}
          <td class="num"><strong>${formatKs(i.sellPrice)}</strong></td>
          <td class="num"><strong style="color:${Number(i.qty) <= 3 ? '#dc2626' : '#0369a1'};">${i.qty}</strong></td>
          <td>${expBadge}</td>
          <td style="display:flex; gap:4px;">
            ${i.barcode ? `<button class="btn btn-xs btn-teal" data-lbl-inv="${escapeHtml(i.id)}" title="Hang-Tag á€…á€á€…á€ºá€€á€¬">ðŸ·ï¸</button>` : ''}
            ${isSplittable && Number(i.qty) > 0 ? `<button class="btn btn-xs btn-gold" data-split-inv="${escapeHtml(i.id)}">ðŸ“¦ á€á€½á€²á€›á€±á€¬á€„á€ºá€¸</button>` : ''}
            <button class="btn btn-xs btn-outline" data-edit-inv="${escapeHtml(i.id)}">á€•á€¼á€„á€ºá€™á€Šá€º</button>
            <button class="btn btn-xs btn-danger" data-del-inv="${escapeHtml(i.id)}">á€–á€»á€€á€ºá€™á€Šá€º</button>
          </td>
        </tr>`;
      }).join('');

    tb.querySelectorAll('[data-lbl-inv]').forEach((btn) => btn.onclick = () => {
      const it = store.state.inventory.find((x) => x.id === btn.dataset.lblInv);
      if (it) openLabelPrintModal({ items: [it], businessName: store.profile?.tenant?.businessName || 'Simple Kids POS', toast });
    });
    tb.querySelectorAll('[data-split-inv]').forEach((btn) => btn.onclick = () => {
      const it = store.state.inventory.find((x) => x.id === btn.dataset.splitInv);
      if (it) openPackSplitModal(it);
    });
    tb.querySelectorAll('[data-edit-inv]').forEach((btn) => btn.onclick = () => {
      const it = store.state.inventory.find((x) => x.id === btn.dataset.editInv);
      if (!it) return;
      requireOwnerPassword(`(${it.itemName}) á€•á€¼á€„á€ºá€†á€„á€ºá€á€¼á€„á€ºá€¸`, () => openEditItemModal(it));
    });
    tb.querySelectorAll('[data-del-inv]').forEach((btn) => btn.onclick = () => {
      const it = store.state.inventory.find((x) => x.id === btn.dataset.delInv);
      if (!it) return;
      requireOwnerPassword(`(${it.itemName}) á€–á€»á€€á€ºá€žá€­á€™á€ºá€¸á€á€¼á€„á€ºá€¸`, () => { store.remove('inventory', it.id); toast('á€–á€»á€€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); });
    });
  }

  function openEditItemModal(it) {
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-box">
        <div class="card-title"><span>âœï¸ á€•á€…á€¹á€…á€Šá€ºá€¸ á€•á€¼á€„á€ºá€†á€„á€ºá€›á€”á€º</span><button id="ei-close" class="btn btn-xs btn-outline">âœ• á€•á€­á€á€ºá€™á€Šá€º</button></div>
        <div class="form-grid" style="margin-bottom:10px;">
          <div class="field" style="grid-column:1 / -1;"><label>Barcode</label><div class="input-with-btn"><input id="ei-bc" type="text" data-barcode-input="1" value="${escapeHtml(it.barcode || '')}" /><button type="button" id="ei-gen" class="btn btn-xs btn-gold">âš¡ á€€á€¯á€’á€ºá€‘á€¯á€á€º</button></div></div>
          <div class="field"><label>á€¡á€™á€Šá€º</label><input id="ei-name" value="${escapeHtml(it.itemName)}" /></div>
          <div class="field"><label>á€á€¶á€†á€­á€•á€º</label><input id="ei-brand" value="${escapeHtml(it.brandName)}" /></div>
          <div class="field"><label>á€‘á€¯á€á€ºá€œá€¯á€•á€ºá€›á€¬</label><select id="ei-origin"><option value="TH" ${it.origin === 'TH' ? 'selected' : ''}>ðŸ‡¹ðŸ‡­ á€‘á€­á€¯á€„á€ºá€¸</option><option value="CN" ${it.origin === 'CN' ? 'selected' : ''}>ðŸ‡¨ðŸ‡³ á€á€›á€¯á€á€º</option><option value="MM" ${it.origin === 'MM' ? 'selected' : ''}>ðŸ‡²ðŸ‡² á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸</option></select></div>
          <div class="field"><label>á€¡á€žá€€á€º/á€†á€­á€¯á€’á€º/á€¡á€›á€±á€¬á€„á€º</label><input id="ei-var" value="${escapeHtml(it.variant || '')}" /></div>
          <div class="field"><label>á€¡á€›á€„á€ºá€¸á€ˆá€±á€¸ (Ks)</label><input id="ei-cost" type="number" value="${it.costPrice}" /></div>
          <div class="field"><label>á€›á€±á€¬á€„á€ºá€¸á€ˆá€±á€¸ (Ks)</label><input id="ei-sell" type="number" value="${it.sellPrice}" /></div>
          <div class="field"><label>á€œá€€á€ºá€€á€»á€”á€º</label><input id="ei-qty" type="number" value="${it.qty}" /></div>
          <div class="field"><label>á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€›á€€á€º</label><input id="ei-exp" type="date" value="${escapeHtml(it.expiryDate || '')}" /></div>
        </div>
        <button id="ei-save" class="btn btn-primary btn-block">âœ… á€•á€¼á€„á€ºá€†á€„á€ºá€á€»á€€á€º á€žá€­á€™á€ºá€¸á€™á€Šá€º</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#ei-close').onclick = () => modal.remove();
    modal.querySelector('#ei-gen').onclick = () => { modal.querySelector('#ei-bc').value = generateInternalBarcode(store.state.inventory); };
    modal.querySelector('#ei-save').onclick = () => {
      const bc = normalizeBarcode(modal.querySelector('#ei-bc').value);
      const dup = bc ? findItemByBarcode(store.state.inventory.filter((x) => x.id !== it.id), it.branchId, bc) : null;
      if (dup) { playScanSound('error'); return toast(`âš ï¸ á€¤ Barcode á€žá€Šá€º "${dup.itemName}" á€á€½á€„á€º á€žá€¯á€¶á€¸á€‘á€¬á€¸á€•á€¼á€®á€¸á€–á€¼á€…á€ºá€•á€«á€žá€Šá€º`); }
      store.put('inventory', it.id, {
        ...it, barcode: bc, origin: modal.querySelector('#ei-origin').value,
        itemName: modal.querySelector('#ei-name').value.trim() || it.itemName,
        brandName: modal.querySelector('#ei-brand').value.trim() || it.brandName,
        variant: modal.querySelector('#ei-var').value.trim(),
        costPrice: Number(modal.querySelector('#ei-cost').value || 0),
        sellPrice: Number(modal.querySelector('#ei-sell').value || 0),
        qty: Number(modal.querySelector('#ei-qty').value || 0),
        expiryDate: modal.querySelector('#ei-exp').value || ''
      });
      modal.remove();
      toast('âœ… á€•á€¼á€„á€ºá€†á€„á€ºá€žá€­á€™á€ºá€¸á€†á€Šá€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
    };
  }

  const bcInp = document.getElementById('i-barcode');
  const bcHint = document.getElementById('bc-match-hint');
  const checkBcHint = () => {
    const clean = normalizeBarcode(bcInp.value);
    if (!clean) { bcHint.textContent = ''; return; }
    const fmt = detectBarcodeFormat(clean);
    const match = findItemByBarcode(store.state.inventory, bId, clean);
    if (match) {
      bcHint.style.color = '#d97706';
      bcHint.innerHTML = `âš ï¸ á€›á€¾á€­á€•á€¼á€®á€¸á€žá€¬á€¸: <strong>${escapeHtml(match.itemName)}</strong> (á€€á€»á€”á€º: ${match.qty}) â€” á€žá€­á€™á€ºá€¸á€œá€­á€¯á€€á€ºá€œá€»á€¾á€„á€º á€¡á€›á€±á€¡á€á€½á€€á€º á€•á€±á€«á€„á€ºá€¸á€‘á€Šá€·á€ºá€™á€Šá€º`;
    } else {
      bcHint.style.color = '#0369a1';
      bcHint.textContent = `âœ… Barcode á€¡á€žá€…á€º (${fmt.format})`;
    }
  };
  bcInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      bcInp.value = normalizeBarcode(bcInp.value);
      playScanSound('ok');
      checkBcHint();
      const match = findItemByBarcode(store.state.inventory, bId, bcInp.value);
      if (match) openQuickStockInModal(match);
      else document.getElementById('i-name').focus();
    }
  });
  bcInp.addEventListener('input', checkBcHint);

  document.getElementById('btn-inv-cam').onclick = () => {
    openCameraScannerModal({ title: 'ðŸ“· á€¡á€á€„á€ºá€…á€¬á€›á€„á€ºá€¸ Barcode Scan á€–á€á€ºá€›á€”á€º', allowContinuous: false, toast, onScan: (code) => { handleInventoryBarcodeScan(code); checkBcHint(); } });
  };
  document.getElementById('btn-gen-bc').onclick = () => {
    bcInp.value = generateInternalBarcode(store.state.inventory);
    playScanSound('ok');
    checkBcHint();
    toast(`âš¡ á€€á€­á€¯á€šá€ºá€•á€­á€¯á€„á€º Barcode á€‘á€¯á€á€ºá€•á€¼á€®á€¸: ${bcInp.value}`);
  };
  document.getElementById('btn-print-all-labels').onclick = () => {
    openLabelPrintModal({ items: allBranchItems.filter((i) => normalizeBarcode(i.barcode)), businessName: store.profile?.tenant?.businessName || 'Simple Kids POS', toast });
  };
  if (document.getElementById('btn-gen-missing-bc')) {
    document.getElementById('btn-gen-missing-bc').onclick = () => {
      const missingItems = allBranchItems.filter((i) => !normalizeBarcode(i.barcode));
      const pool = [...store.state.inventory];
      missingItems.forEach((it) => { const code = generateInternalBarcode(pool); pool.push({ barcode: code }); store.put('inventory', it.id, { ...it, barcode: code }); });
      toast(`âš¡ Barcode á€™á€•á€«á€žá€±á€¬ ${missingItems.length} á€™á€»á€­á€¯á€¸á€¡á€á€½á€€á€º á€€á€¯á€’á€ºá€‘á€¯á€á€ºá€•á€±á€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®`);
    };
  }
  document.getElementById('btn-bulk-preset').onclick = () => {
    let added = 0;
    for (let i = 0; i < FULL_KIDS_PRESET.length; i++) {
      const id = `${store.tenantId}_${bId}_kidpreset_${i}`;
      const existing = store.state.inventory.find((x) => x.id === id);
      if (existing) store.put('inventory', id, { ...existing, barcode: existing.barcode || FULL_KIDS_PRESET[i].barcode, origin: existing.origin || FULL_KIDS_PRESET[i].origin });
      else { store.put('inventory', id, { branchId: bId, ...FULL_KIDS_PRESET[i], expiryDate: '' }); added += 1; }
    }
    toast(`á€á€›á€¯á€á€º/á€‘á€­á€¯á€„á€ºá€¸/á€•á€¼á€Šá€ºá€á€½á€„á€ºá€¸ á€€á€œá€±á€¸á€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€…á€¯á€¶ (${added > 0 ? `${added} á€™á€»á€­á€¯á€¸á€¡á€žá€…á€º` : 'á…á„ á€™á€»á€­á€¯á€¸'} Barcode á€”á€¾á€„á€·á€ºá€á€€á€½) á€‘á€Šá€·á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®`);
  };

  document.getElementById('i-add').onclick = () => {
    const bc = normalizeBarcode(bcInp.value);
    const cat = document.getElementById('i-cat').value.trim() || KIDS_CATEGORIES[0];
    const origin = document.getElementById('i-origin').value;
    const rn = document.getElementById('i-name').value.trim();
    const bn = document.getElementById('i-brand').value.trim() || 'á€›á€­á€¯á€¸á€›á€­á€¯á€¸á€á€¶á€†á€­á€•á€º';
    const variant = document.getElementById('i-var').value.trim();
    const unit = document.getElementById('i-unit').value;
    const cost = Number(document.getElementById('i-cost').value || 0);
    const sell = Number(document.getElementById('i-sell').value || 0);
    const qty = Number(document.getElementById('i-qty').value || 0);
    const exp = document.getElementById('i-exp').value || '';

    const matchByBc = bc ? findItemByBarcode(store.state.inventory, bId, bc) : null;
    if (matchByBc && !rn) { openQuickStockInModal(matchByBc); return; }
    if (!rn) return toast('á€•á€…á€¹á€…á€Šá€ºá€¸á€¡á€™á€Šá€º á€‘á€Šá€·á€ºá€•á€«');
    if (matchByBc && matchByBc.itemName !== rn) { playScanSound('error'); return toast(`âš ï¸ Barcode (${bc}) á€žá€Šá€º "${matchByBc.itemName}" á€á€½á€„á€º á€žá€¯á€¶á€¸á€‘á€¬á€¸á€•á€¼á€®á€¸á€–á€¼á€…á€ºá€•á€«á€žá€Šá€º`); }

    if (!store.state.customBrands.includes(bn)) store.state.customBrands.unshift(bn);
    if (!store.state.customCategories.includes(cat)) store.state.customCategories.push(cat);

    const existing = matchByBc || store.state.inventory.find((x) => x.branchId === bId && x.itemName === rn && x.brandName === bn && (x.variant || '') === variant && x.unit === unit);
    if (existing) {
      store.put('inventory', existing.id, {
        ...existing, barcode: bc || existing.barcode || '', origin, category: cat, variant: variant || existing.variant || '',
        costPrice: cost || existing.costPrice, sellPrice: sell || existing.sellPrice, expiryDate: exp || existing.expiryDate || '',
        qty: Number(existing.qty || 0) + qty
      });
    } else {
      store.put('inventory', uid('prod'), { branchId: bId, barcode: bc, origin, category: cat, itemName: rn, brandName: bn, variant, unit, costPrice: cost, sellPrice: sell, expiryDate: exp, qty });
    }
    if (qty > 0) {
      store.put('purchases', uid('pur'), { branchId: bId, barcode: bc, date: todayISO(), itemName: rn, brandName: bn, unit, qty, costPrice: cost, totalCost: qty * cost });
    }
    toast('á€•á€…á€¹á€…á€Šá€ºá€¸á€”á€¾á€„á€·á€º á€¡á€á€„á€ºá€…á€¬á€›á€„á€ºá€¸ á€žá€­á€™á€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
  };

  if (document.getElementById('i-clear-all')) {
    document.getElementById('i-clear-all').onclick = () => {
      requireOwnerPassword('á€œá€€á€ºá€€á€»á€”á€ºá€•á€…á€¹á€…á€Šá€ºá€¸á€…á€¬á€›á€„á€ºá€¸á€¡á€¬á€¸á€œá€¯á€¶á€¸ á€–á€»á€€á€ºá€žá€­á€™á€ºá€¸á€á€¼á€„á€ºá€¸', () => {
        for (const item of [...allBranchItems]) store.remove('inventory', item.id);
        toast('á€…á€¬á€›á€„á€ºá€¸á€¡á€¬á€¸á€œá€¯á€¶á€¸ á€–á€»á€€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
      });
    };
  }
  el.querySelectorAll('[data-invf]').forEach((btn) => btn.onclick = () => { invFilterMode = btn.dataset.invf; renderInv(el); });
  document.getElementById('inv-search').addEventListener('input', (e) => { qInv = e.target.value; updateInvTableOnly(); });

  el.querySelectorAll('[data-edit-pur]').forEach((btn) => btn.onclick = () => {
    const p = store.state.purchases.find((x) => x.id === btn.dataset.editPur);
    if (!p) return;
    requireOwnerPassword(`á€¡á€á€„á€ºá€…á€¬á€›á€„á€ºá€¸ (${p.itemName}) á€•á€¼á€„á€ºá€†á€„á€ºá€á€¼á€„á€ºá€¸`, () => {
      const val = prompt(`á€¡á€á€„á€ºá€¡á€›á€±á€¡á€á€½á€€á€º á€¡á€žá€…á€º (${p.itemName}):`, p.qty);
      if (val === null) return;
      const newQty = Number(val);
      const diff = newQty - Number(p.qty || 0);
      const inv = store.state.inventory.find((x) => x.branchId === p.branchId && x.itemName === p.itemName && x.brandName === p.brandName && x.unit === p.unit);
      if (inv) store.put('inventory', inv.id, { ...inv, qty: Math.max(0, Number(inv.qty || 0) + diff) });
      store.put('purchases', p.id, { ...p, qty: newQty, totalCost: newQty * Number(p.costPrice || 0) });
      toast('á€¡á€á€„á€ºá€…á€¬á€›á€„á€ºá€¸ á€•á€¼á€„á€ºá€†á€„á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
    });
  });
  el.querySelectorAll('[data-del-pur]').forEach((btn) => btn.onclick = () => {
    const p = store.state.purchases.find((x) => x.id === btn.dataset.delPur);
    if (!p) return;
    requireOwnerPassword(`á€¡á€á€„á€ºá€…á€¬á€›á€„á€ºá€¸ (${p.itemName}) á€–á€»á€€á€ºá€žá€­á€™á€ºá€¸á€á€¼á€„á€ºá€¸`, () => {
      const inv = store.state.inventory.find((x) => x.branchId === p.branchId && x.itemName === p.itemName && x.brandName === p.brandName && x.unit === p.unit);
      if (inv) store.put('inventory', inv.id, { ...inv, qty: Math.max(0, Number(inv.qty || 0) - Number(p.qty || 0)) });
      store.remove('purchases', p.id);
      toast('á€¡á€á€„á€ºá€…á€¬á€›á€„á€ºá€¸ á€–á€»á€€á€ºá€•á€¼á€®á€¸ á€œá€€á€ºá€€á€»á€”á€ºá€”á€¯á€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
    });
  });

  updateInvTableOnly();
}

// ============================================================================
// Tab 3: Pre-Order / Gift Box Deposit (ORD-...) & Quick Size/Color Swap Exchange
// ============================================================================
function renderOrdersAndExchange(el) {
  const bId = store.activeBranch === 'all_shops' ? (store.getBranches()[0]?.branchId || 'shop_1') : store.activeBranch;
  const ordList = (store.state.orders || []).filter((o) => store.activeBranch === 'all_shops' ? true : o.branchId === store.activeBranch);
  const branchItems = store.state.inventory.filter((i) => i.branchId === bId);

  el.innerHTML = `
    <div class="card">
      <div class="card-title">ðŸ”„ á€œá€€á€ºá€†á€±á€¬á€„á€º á€¡á€á€á€ºá€¡á€‘á€Šá€º á€†á€­á€¯á€’á€º / á€¡á€›á€±á€¬á€„á€º á€¡á€™á€¼á€”á€ºá€œá€²á€œá€¾á€šá€ºá€›á€”á€º (Gift Exchange)</div>
      <p style="font-size:12px; color:#64748b; margin-bottom:10px;">
        á€–á€±á€¬á€€á€ºá€žá€Šá€º á€•á€¼á€”á€ºá€œá€¬á€œá€²á€žá€±á€¬ á€•á€…á€¹á€…á€Šá€ºá€¸á€€á€­á€¯ á€œá€€á€ºá€€á€»á€”á€ºá€‘á€² <strong>+1 á€•á€¼á€”á€ºá€‘á€Šá€·á€º</strong> á€•á€¼á€®á€¸ á€¡á€žá€…á€ºá€šá€°á€žá€½á€¬á€¸á€žá€±á€¬ á€†á€­á€¯á€’á€º/á€¡á€›á€±á€¬á€„á€ºá€€á€­á€¯ <strong>-1 á€”á€¯á€á€º</strong> á€•á€±á€¸á€€á€¬ á€ˆá€±á€¸á€€á€½á€¬á€á€¼á€¬á€¸á€á€»á€€á€ºá€€á€­á€¯ á€¡á€±á€¬á€ºá€á€­á€¯á€á€½á€€á€ºá€•á€±á€¸á€•á€«á€™á€Šá€ºá‹
      </p>
      <div class="form-grid">
        <div class="field">
          <label>á€•á€¼á€”á€ºá€¡á€•á€ºá€•á€…á€¹á€…á€Šá€ºá€¸ (á€œá€€á€ºá€€á€»á€”á€º +1)</label>
          <select id="ex-old">${branchItems.map((i) => `<option value="${escapeHtml(i.id)}">${escapeHtml(i.itemName)} [${escapeHtml(i.variant || '-')}] - ${formatKs(i.sellPrice)}</option>`).join('')}</select>
        </div>
        <div class="field">
          <label>á€¡á€žá€…á€ºá€šá€°á€™á€Šá€·á€º á€†á€­á€¯á€’á€º/á€¡á€›á€±á€¬á€„á€º (á€œá€€á€ºá€€á€»á€”á€º -1)</label>
          <select id="ex-new">${branchItems.map((i) => `<option value="${escapeHtml(i.id)}">${escapeHtml(i.itemName)} [${escapeHtml(i.variant || '-')}] - ${formatKs(i.sellPrice)} (á€€á€»á€”á€º:${i.qty})</option>`).join('')}</select>
        </div>
        <div class="field"><label>á€–á€±á€¬á€€á€ºá€žá€Šá€ºá€¡á€™á€Šá€º</label><input id="ex-cust" placeholder="á€¥á€•á€™á€¬ - á€™á€±á€žá€€á€º (á€†á€­á€¯á€’á€ºá€œá€²)" /></div>
      </div>
      <button id="ex-swap-go" class="btn btn-teal" style="margin-top:10px;">ðŸ”„ á€œá€²á€œá€¾á€šá€ºá€™á€¾á€¯ á€¡á€á€Šá€ºá€•á€¼á€¯á€™á€Šá€º</button>
    </div>

    <div class="card">
      <div class="card-title">
        <span>ðŸŽ á€¡á€±á€¬á€ºá€’á€« / á€œá€€á€ºá€†á€±á€¬á€„á€ºá€˜á€°á€¸ á€…á€›á€”á€ºá€™á€¾á€á€ºá€á€™á€ºá€¸ (${escapeHtml(store.getBranchName(bId))})</span>
        <button id="btn-ord-cam" class="btn btn-xs btn-primary">ðŸ“· ORD-... Scan á€›á€¾á€¬á€›á€”á€º</button>
      </div>
      <div class="form-grid">
        <div class="field"><label>á€–á€±á€¬á€€á€ºá€žá€Šá€ºá€¡á€™á€Šá€º &amp; á€–á€¯á€”á€ºá€¸ *</label><input id="ord-cust" placeholder="á€¥á€•á€™á€¬ - á€’á€±á€«á€ºá€á€„á€ºá€™á€± (09-xxxxxxx)" /></div>
        <div class="field"><label>á€™á€¾á€¬á€šá€°á€žá€Šá€·á€º á€¡á€±á€¬á€ºá€’á€«/á€œá€€á€ºá€†á€±á€¬á€„á€ºá€˜á€°á€¸ *</label><input id="ord-desc" placeholder="á€¥á€•á€™á€¬ - Balabala 3-4Y á€¡á€…á€¯á€¶ á‚ á€…á€¯á€¶ / á€™á€½á€±á€¸á€€á€„á€ºá€¸á€…á€œá€€á€ºá€†á€±á€¬á€„á€ºá€˜á€°á€¸" /></div>
        <div class="field"><label>á€…á€¯á€…á€¯á€•á€±á€«á€„á€ºá€¸ á€€á€»á€žá€„á€·á€ºá€„á€½á€± (Ks) *</label><input id="ord-total" type="number" placeholder="35000" /></div>
        <div class="field"><label>á€€á€¼á€­á€¯á€•á€±á€¸ á€…á€›á€”á€ºá€„á€½á€± (Deposit Ks)</label><input id="ord-dep" type="number" value="0" /></div>
      </div>
      <button id="ord-add" class="btn btn-primary" style="margin-top:10px;">ðŸ“ á€¡á€±á€¬á€ºá€’á€«á€žá€­á€™á€ºá€¸ &amp; ORD-... á€œá€€á€ºá€™á€¾á€á€ºá€‘á€¯á€á€ºá€™á€Šá€º</button>
    </div>

    <div class="card">
      <div class="card-title">ðŸ“‹ á€¡á€±á€¬á€ºá€’á€«á€”á€¾á€„á€·á€º á€œá€²á€œá€¾á€šá€ºá€™á€¾á€¯ á€™á€¾á€á€ºá€á€™á€ºá€¸á€™á€»á€¬á€¸ (${ordList.length})</div>
      <div class="field" style="margin-bottom:9px;">
        <input id="ord-search" type="text" data-scan-search="1" autocomplete="off" placeholder="ðŸ” á€–á€±á€¬á€€á€ºá€žá€Šá€ºá€¡á€™á€Šá€ºáŠ á€–á€¯á€”á€ºá€¸áŠ ORD-... á€€á€¯á€’á€ºá€–á€¼á€„á€·á€º á€›á€¾á€¬á€›á€”á€º..." value="${escapeHtml(qOrd)}" />
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>á€œá€€á€ºá€™á€¾á€á€ºá€€á€¯á€’á€º</th><th>á€›á€€á€ºá€…á€½á€²</th><th>á€–á€±á€¬á€€á€ºá€žá€Šá€º</th><th>á€¡á€€á€¼á€±á€¬á€„á€ºá€¸á€¡á€›á€¬</th><th class="num">á€€á€»á€žá€„á€·á€ºá€„á€½á€±</th><th class="num">á€…á€›á€”á€º</th><th class="num">á€€á€»á€”á€ºá€„á€½á€±</th><th>á€¡á€á€¼á€±á€¡á€”á€±</th></tr></thead>
        <tbody id="ord-table-body"></tbody>
      </table></div>
    </div>
  `;

  function updateOrdTableOnly() {
    const tb = document.getElementById('ord-table-body');
    if (!tb) return;
    const q = qOrd.trim().toLowerCase();
    const rows = ordList.filter((o) => !q || `${o.ticketCode || ''} ${o.customerName} ${o.description} ${o.date}`.toLowerCase().includes(q));
    tb.innerHTML = rows.length === 0
      ? `<tr><td colspan="8" style="color:#64748b; text-align:center;">á€™á€¾á€á€ºá€á€™á€ºá€¸ á€™á€á€½á€±á€·á€•á€«</td></tr>`
      : rows.map((o) => {
        const bal = Math.max(0, Number(o.totalFee || 0) - Number(o.deposit || 0));
        return `<tr>
          <td><code><strong>${escapeHtml(o.ticketCode || '-')}</strong></code></td>
          <td>${escapeHtml(o.date)}</td>
          <td><strong>${escapeHtml(o.customerName)}</strong></td>
          <td>${escapeHtml(o.description)}</td>
          <td class="num">${formatKs(o.totalFee)}</td>
          <td class="num">${formatKs(o.deposit)}</td>
          <td class="num" style="color:${bal > 0 ? '#dc2626' : '#166534'};"><strong>${formatKs(bal)}</strong></td>
          <td style="display:flex; gap:5px;">
            <button class="btn btn-xs btn-teal" data-lbl-ord="${escapeHtml(o.id)}">ðŸ·ï¸ á€œá€€á€ºá€™á€¾á€á€º</button>
            ${o.status !== 'done' ? `<button class="btn btn-xs btn-gold" data-bill-ord="${escapeHtml(o.id)}">ðŸ§¾ á€„á€½á€±á€›á€¾á€„á€ºá€¸</button>` : `<span class="badge badge-active">á€•á€¼á€®á€¸á€…á€®á€¸á€•á€¼á€®</span>`}
            <button class="btn btn-xs btn-danger" data-del-ord="${escapeHtml(o.id)}">á€–á€»á€€á€ºá€™á€Šá€º</button>
          </td>
        </tr>`;
      }).join('');

    tb.querySelectorAll('[data-lbl-ord]').forEach((btn) => btn.onclick = () => {
      let o = (store.state.orders || []).find((x) => x.id === btn.dataset.lblOrd);
      if (!o) return;
      if (!o.ticketCode) { o = { ...o, ticketCode: makeOrderTicketCode(store.state.orders) }; store.put('orders', o.id, o); }
      const bal = Math.max(0, Number(o.totalFee || 0) - Number(o.deposit || 0));
      openLabelPrintModal({ items: [{ barcode: o.ticketCode, itemName: o.description, variant: `${o.customerName} | á€…á€›á€”á€º ${formatKs(o.deposit)}`, sellPrice: bal }], businessName: store.profile?.tenant?.businessName || 'Simple Kids POS', toast });
    });
    tb.querySelectorAll('[data-bill-ord]').forEach((btn) => btn.onclick = () => {
      const o = (store.state.orders || []).find((x) => x.id === btn.dataset.billOrd);
      if (o) openOrderSettleModal(o);
    });
    tb.querySelectorAll('[data-del-ord]').forEach((btn) => btn.onclick = () => {
      requireOwnerPassword('á€¡á€±á€¬á€ºá€’á€«á€™á€¾á€á€ºá€á€™á€ºá€¸ á€–á€»á€€á€ºá€žá€­á€™á€ºá€¸á€á€¼á€„á€ºá€¸', () => { store.remove('orders', btn.dataset.delOrd); toast('á€–á€»á€€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); });
    });
  }

  document.getElementById('ex-swap-go').onclick = () => {
    const oldId = document.getElementById('ex-old').value;
    const newId = document.getElementById('ex-new').value;
    if (!oldId || !newId || oldId === newId) return toast('á€™á€á€°á€Šá€®á€žá€±á€¬ á€•á€…á€¹á€…á€Šá€ºá€¸ á‚ á€™á€»á€­á€¯á€¸ á€›á€½á€±á€¸á€•á€«');
    const oldIt = store.state.inventory.find((x) => x.id === oldId);
    const newIt = store.state.inventory.find((x) => x.id === newId);
    if (!oldIt || !newIt || Number(newIt.qty) <= 0) return toast('á€¡á€žá€…á€ºá€šá€°á€™á€Šá€·á€º á€•á€…á€¹á€…á€Šá€ºá€¸ á€œá€€á€ºá€€á€»á€”á€ºá€™á€›á€¾á€­á€•á€«');
    const cust = document.getElementById('ex-cust').value.trim() || 'á€œá€€á€ºá€†á€±á€¬á€„á€ºá€œá€²á€œá€¾á€šá€ºá€žá€°';
    const diff = Number(newIt.sellPrice || 0) - Number(oldIt.sellPrice || 0);
    store.put('inventory', oldIt.id, { ...oldIt, qty: Number(oldIt.qty || 0) + 1 });
    store.put('inventory', newIt.id, { ...newIt, qty: Math.max(0, Number(newIt.qty || 0) - 1) });
    const desc = `á€œá€²á€œá€¾á€šá€º: ${oldIt.itemName} [${oldIt.variant || ''}] â†’ ${newIt.itemName} [${newIt.variant || ''}]`;
    const ticketCode = makeOrderTicketCode(store.state.orders);
    store.put('orders', uid('ord'), { branchId: bId, ticketCode, date: todayISO(), customerName: cust, description: desc, totalFee: Math.max(0, diff), deposit: Math.max(0, diff), status: 'done' });
    if (diff > 0) {
      const brIdx = store.getBranches().findIndex((b) => b.branchId === bId) + 1;
      const saleObj = {
        branchId: bId, voucherNo: voucherNoFor(brIdx || 1), date: todayISO(), time: new Date().toTimeString().slice(0, 5),
        items: [{ barcode: newIt.barcode || '', itemName: `á€†á€­á€¯á€’á€ºá€œá€² á€€á€½á€¬á€á€¼á€¬á€¸á€„á€½á€± (${newIt.itemName})`, brandName: newIt.brandName, variant: newIt.variant || '', qty: 1, sellPrice: diff, costPrice: 0 }],
        subTotal: diff, discount: 0, totalAmount: diff, receivedAmount: diff, totalCost: 0, profit: diff,
        paymentMethod: 'Cash', customerName: cust, note: desc
      };
      store.put('sales', uid('sale'), saleObj);
      openReceiptModal(saleObj);
    } else {
      toast(`âœ… á€œá€²á€œá€¾á€šá€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€® (á€ˆá€±á€¸á€€á€½á€¬á€á€¼á€¬á€¸á€á€»á€€á€º: ${formatKs(diff)})`);
    }
  };

  document.getElementById('btn-ord-cam').onclick = () => {
    openCameraScannerModal({ title: 'ðŸ“· á€¡á€±á€¬á€ºá€’á€«á€œá€€á€ºá€™á€¾á€á€º (ORD-...) Scan á€–á€á€ºá€›á€”á€º', allowContinuous: false, toast, onScan: (code, meta) => handleGlobalBarcodeScan(code, meta) });
  };
  document.getElementById('ord-search').addEventListener('input', (e) => { qOrd = e.target.value; updateOrdTableOnly(); });

  document.getElementById('ord-add').onclick = () => {
    const cust = document.getElementById('ord-cust').value.trim();
    const desc = document.getElementById('ord-desc').value.trim();
    const totalFee = Number(document.getElementById('ord-total').value || 0);
    const deposit = Number(document.getElementById('ord-dep').value || 0);
    if (!cust || !desc || totalFee <= 0) return toast('á€–á€±á€¬á€€á€ºá€žá€Šá€ºá€¡á€™á€Šá€ºáŠ á€¡á€€á€¼á€±á€¬á€„á€ºá€¸á€¡á€›á€¬á€”á€¾á€„á€·á€º á€€á€»á€žá€„á€·á€ºá€„á€½á€± á€–á€¼á€Šá€·á€ºá€•á€«');
    const ticketCode = makeOrderTicketCode(store.state.orders);
    store.put('orders', uid('ord'), { branchId: bId, ticketCode, date: todayISO(), customerName: cust, description: desc, totalFee, deposit, status: 'pending' });
    playScanSound('ok');
    toast(`âœ… á€žá€­á€™á€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€® â€” á€œá€€á€ºá€™á€¾á€á€ºá€€á€¯á€’á€º: ${ticketCode}`);
    openLabelPrintModal({ items: [{ barcode: ticketCode, itemName: desc, variant: `${cust} | á€…á€›á€”á€º ${formatKs(deposit)}`, sellPrice: Math.max(0, totalFee - deposit) }], businessName: store.profile?.tenant?.businessName || 'Simple Kids POS', toast });
  };

  updateOrdTableOnly();
}

// ============================================================================
// Tab 4: Damaged / Stain / Expired Loss Log
// ============================================================================
function renderDamages(el) {
  const bId = store.activeBranch === 'all_shops' ? (store.getBranches()[0]?.branchId || 'shop_1') : store.activeBranch;
  const invItems = store.state.inventory.filter((i) => i.branchId === bId && Number(i.qty) > 0);
  const dmgList = (store.state.damages || []).filter((d) => store.activeBranch === 'all_shops' ? true : d.branchId === store.activeBranch);

  el.innerHTML = `
    <div class="card">
      <div class="card-title">âš ï¸ á€•á€»á€€á€ºá€…á€®á€¸ / á€…á€½á€”á€ºá€¸á€‘á€„á€ºá€¸ / á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º á€…á€¬á€›á€„á€ºá€¸á€žá€½á€„á€ºá€¸á€›á€”á€º (${escapeHtml(store.getBranchName(bId))})</div>
      <div class="form-grid">
        <div class="field"><label>á€•á€…á€¹á€…á€Šá€ºá€¸ á€›á€½á€±á€¸á€•á€«</label><select id="dm-item">${invItems.map((i) => `<option value="${escapeHtml(i.id)}">${escapeHtml(i.itemName)} [${escapeHtml(i.variant || '-')}] - á€€á€»á€”á€º: ${i.qty}</option>`).join('')}</select></div>
        <div class="field"><label>á€¡á€€á€¼á€±á€¬á€„á€ºá€¸á€¡á€›á€„á€ºá€¸</label><select id="dm-reason"><option value="á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€œá€½á€”á€º (Expired)">â³ á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€ºá€œá€½á€”á€º (á€’á€­á€¯á€„á€ºá€•á€«/á€á€­á€¯á€€á€ºá€á€…á€ºá€›á€¾á€°á€¸/á€•á€±á€«á€„á€ºá€’á€«)</option><option value="á€¡á€…á€½á€”á€ºá€¸á€¡á€‘á€„á€ºá€¸ / á€á€»á€¯á€•á€ºá€›á€­á€¯á€¸á€•á€»á€€á€º (Stain/Defect)">ðŸ‘• á€¡á€…á€½á€”á€ºá€¸á€¡á€‘á€„á€ºá€¸ / á€á€»á€¯á€•á€ºá€›á€­á€¯á€¸á€•á€»á€€á€º</option><option value="á€”á€­á€¯á€·á€˜á€°á€¸/á€¡á€›á€¯á€•á€º á€€á€½á€²á€¡á€€á€ºá€•á€»á€€á€ºá€…á€®á€¸á€™á€¾á€¯">ðŸ§¸ á€”á€­á€¯á€·á€˜á€°á€¸/á€¡á€›á€¯á€•á€º á€€á€½á€²á€¡á€€á€ºá€•á€»á€€á€ºá€…á€®á€¸á€™á€¾á€¯</option></select></div>
        <div class="field"><label>á€¡á€›á€±á€¡á€á€½á€€á€º</label><input id="dm-qty" type="number" value="1" min="1" /></div>
      </div>
      <button id="dm-add" class="btn btn-danger" style="margin-top:10px;">ðŸ“ á€•á€»á€€á€ºá€…á€®á€¸á€…á€¬á€›á€„á€ºá€¸á€žá€½á€„á€ºá€¸á€™á€Šá€º</button>
    </div>
    <div class="card">
      <div class="card-title">ðŸ“‹ á€•á€»á€€á€ºá€…á€®á€¸ / á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º á€™á€¾á€á€ºá€á€™á€ºá€¸á€™á€»á€¬á€¸ (${dmgList.length})</div>
      <div class="table-wrap"><table>
        <thead><tr><th>á€›á€€á€ºá€…á€½á€²</th><th>á€†á€­á€¯á€„á€º</th><th>á€•á€…á€¹á€…á€Šá€ºá€¸</th><th>á€¡á€€á€¼á€±á€¬á€„á€ºá€¸á€¡á€›á€„á€ºá€¸</th><th class="num">á€¡á€›á€±á€¡á€á€½á€€á€º</th><th class="num">á€†á€¯á€¶á€¸á€›á€¾á€¯á€¶á€¸á€á€”á€ºá€–á€­á€¯á€¸</th><th>á€œá€¯á€•á€ºá€†á€±á€¬á€„á€ºá€á€»á€€á€º</th></tr></thead>
        <tbody>
          ${dmgList.map((d) => `<tr><td>${escapeHtml(d.date)}</td><td>${escapeHtml(store.getBranchName(d.branchId))}</td><td><strong>${escapeHtml(d.itemName)}</strong></td><td>${escapeHtml(d.reason)}</td><td class="num"><strong>${d.qty}</strong></td><td class="num" style="color:#dc2626;">${formatKs(d.totalLoss)}</td><td><button class="btn btn-xs btn-danger" data-del-dmg="${escapeHtml(d.id)}">á€–á€»á€€á€ºá€™á€Šá€º</button></td></tr>`).join('')}
        </tbody>
      </table></div>
    </div>`;

  document.getElementById('dm-add').onclick = () => {
    const inv = store.state.inventory.find((x) => x.id === document.getElementById('dm-item').value);
    const qty = Number(document.getElementById('dm-qty').value || 0);
    const reason = document.getElementById('dm-reason').value;
    if (!inv || qty <= 0 || qty > Number(inv.qty)) return toast('á€¡á€›á€±á€¡á€á€½á€€á€º á€™á€¾á€”á€ºá€€á€”á€ºá€…á€½á€¬ á€‘á€Šá€·á€ºá€•á€«');
    requireOwnerPassword(`á€•á€»á€€á€ºá€…á€®á€¸á€…á€¬á€›á€„á€ºá€¸ (${inv.itemName} - ${qty}) á€žá€½á€„á€ºá€¸á€á€¼á€„á€ºá€¸`, () => {
      store.put('inventory', inv.id, { ...inv, qty: Number(inv.qty) - qty });
      store.put('damages', uid('dmg'), { branchId: inv.branchId, invId: inv.id, date: todayISO(), itemName: inv.itemName, brandName: inv.brandName, reason, qty, totalLoss: qty * Number(inv.costPrice || 0) });
      toast('á€•á€»á€€á€ºá€…á€®á€¸á€…á€¬á€›á€„á€ºá€¸á€žá€½á€„á€ºá€¸á€•á€¼á€®á€¸ á€œá€€á€ºá€€á€»á€”á€ºá€”á€¯á€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
    });
  };
  el.querySelectorAll('[data-del-dmg]').forEach((btn) => btn.onclick = () => {
    const d = (store.state.damages || []).find((x) => x.id === btn.dataset.delDmg);
    if (!d) return;
    requireOwnerPassword('á€•á€»á€€á€ºá€…á€®á€¸á€™á€¾á€á€ºá€á€™á€ºá€¸ á€–á€»á€€á€ºá€žá€­á€™á€ºá€¸á€á€¼á€„á€ºá€¸', () => {
      const inv = store.state.inventory.find((x) => x.id === d.invId);
      if (inv) store.put('inventory', inv.id, { ...inv, qty: Number(inv.qty || 0) + Number(d.qty || 0) });
      store.remove('damages', d.id);
      toast('á€™á€¾á€á€ºá€á€™á€ºá€¸á€–á€»á€€á€ºá€•á€¼á€®á€¸ á€œá€€á€ºá€€á€»á€”á€ºá€•á€¼á€”á€ºá€•á€±á€«á€„á€ºá€¸á€•á€±á€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
    });
  });
}

// ============================================================================
// Tab 5: Branch Stock Transfers
// ============================================================================
function renderTrf(el) {
  const branches = store.getBranches();
  const map = new Map();
  store.state.inventory.forEach((i) => {
    const k = `${i.itemName}|${i.brandName}|${i.variant || ''}|${i.unit}`;
    map.set(k, `${i.itemName} (${i.brandName}${i.variant ? ` - ${i.variant}` : ''}) - ${i.unit.split(' (')[0]}`);
  });
  el.innerHTML = `
    <div class="card">
      <div class="card-title">ðŸšš á€†á€­á€¯á€„á€ºá€á€½á€²á€¡á€á€»á€„á€ºá€¸á€á€»á€„á€ºá€¸ á€•á€…á€¹á€…á€Šá€ºá€¸á€œá€½á€¾á€²á€•á€¼á€±á€¬á€„á€ºá€¸á€á€¼á€„á€ºá€¸</div>
      <div class="form-grid">
        <div class="field"><label>á€•á€±á€¸á€•á€­á€¯á€·á€†á€­á€¯á€„á€º</label><select id="tf-from">${branches.map((b) => `<option value="${escapeHtml(b.branchId)}">${escapeHtml(b.name)}</option>`).join('')}</select></div>
        <div class="field"><label>á€œá€€á€ºá€á€¶á€†á€­á€¯á€„á€º</label><select id="tf-to">${branches.slice().reverse().map((b) => `<option value="${escapeHtml(b.branchId)}">${escapeHtml(b.name)}</option>`).join('')}</select></div>
        <div class="field"><label>á€•á€…á€¹á€…á€Šá€ºá€¸</label><select id="tf-prod">${Array.from(map.entries()).map(([k, v]) => `<option value="${escapeHtml(k)}">${escapeHtml(v)}</option>`).join('')}</select></div>
        <div class="field"><label>á€¡á€›á€±á€¡á€á€½á€€á€º</label><input id="tf-qty" type="number" value="5" /></div>
      </div>
      <button id="tf-go" class="btn btn-primary" style="margin-top:10px;">á€œá€½á€¾á€²á€•á€¼á€±á€¬á€„á€ºá€¸á€™á€Šá€º</button>
    </div>
    <div class="card">
      <div class="card-title">ðŸ“œ á€œá€½á€¾á€²á€•á€¼á€±á€¬á€„á€ºá€¸á€™á€¾á€¯ á€™á€¾á€á€ºá€á€™á€ºá€¸á€™á€»á€¬á€¸</div>
      <div class="table-wrap"><table>
        <thead><tr><th>á€›á€€á€ºá€…á€½á€²</th><th>á€•á€±á€¸á€•á€­á€¯á€·á€†á€­á€¯á€„á€º</th><th>á€œá€€á€ºá€á€¶á€†á€­á€¯á€„á€º</th><th>á€•á€…á€¹á€…á€Šá€ºá€¸</th><th class="num">á€¡á€›á€±á€¡á€á€½á€€á€º</th><th>á€œá€¯á€•á€ºá€†á€±á€¬á€„á€ºá€á€»á€€á€º</th></tr></thead>
        <tbody>
          ${store.state.transfers.map((t) => `<tr><td>${escapeHtml(t.date)}</td><td>${escapeHtml(store.getBranchName(t.fromBranchId))}</td><td>${escapeHtml(store.getBranchName(t.toBranchId))}</td><td><strong>${escapeHtml(t.itemName)}</strong> (${escapeHtml(t.brandName)})</td><td class="num"><strong>${t.qty}</strong></td><td><button class="btn btn-xs btn-danger" data-del-trf="${escapeHtml(t.id)}">á€–á€»á€€á€ºá€™á€Šá€º</button></td></tr>`).join('')}
        </tbody>
      </table></div>
    </div>`;
  document.getElementById('tf-go').onclick = () => {
    const f = document.getElementById('tf-from').value, t = document.getElementById('tf-to').value, k = document.getElementById('tf-prod').value, q = Number(document.getElementById('tf-qty').value || 0);
    if (f === t || q <= 0) return toast('á€†á€­á€¯á€„á€ºá€á€½á€²á€”á€¾á€„á€·á€º á€¡á€›á€±á€¡á€á€½á€€á€º á€™á€¾á€”á€ºá€€á€”á€ºá€…á€½á€¬á€›á€½á€±á€¸á€•á€«');
    const src = store.state.inventory.find((i) => i.branchId === f && `${i.itemName}|${i.brandName}|${i.variant || ''}|${i.unit}` === k);
    if (!src || Number(src.qty) < q) return toast('á€•á€±á€¸á€•á€­á€¯á€·á€™á€Šá€·á€ºá€†á€­á€¯á€„á€ºá€á€½á€„á€º á€œá€€á€ºá€€á€»á€”á€ºá€™á€œá€±á€¬á€€á€ºá€•á€«');
    store.put('inventory', src.id, { ...src, qty: Number(src.qty) - q });
    const dst = store.state.inventory.find((i) => i.branchId === t && `${i.itemName}|${i.brandName}|${i.variant || ''}|${i.unit}` === k);
    if (dst) store.put('inventory', dst.id, { ...dst, barcode: dst.barcode || src.barcode || '', qty: Number(dst.qty) + q });
    else store.put('inventory', uid('prod'), { branchId: t, barcode: src.barcode || '', origin: src.origin || 'TH', category: src.category || KIDS_CATEGORIES[0], itemName: src.itemName, brandName: src.brandName, variant: src.variant || '', unit: src.unit, costPrice: src.costPrice, sellPrice: src.sellPrice, expiryDate: src.expiryDate || '', qty: q });
    store.put('transfers', uid('trf'), { fromBranchId: f, toBranchId: t, itemName: src.itemName, brandName: src.brandName, unit: src.unit, qty: q, date: todayISO() });
    toast('á€†á€­á€¯á€„á€ºá€á€½á€² Stock á€œá€½á€¾á€²á€•á€¼á€±á€¬á€„á€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
  };
  el.querySelectorAll('[data-del-trf]').forEach((btn) => btn.onclick = () => {
    requireOwnerPassword('á€œá€½á€¾á€²á€•á€¼á€±á€¬á€„á€ºá€¸á€™á€¾á€¯á€™á€¾á€á€ºá€á€™á€ºá€¸ á€–á€»á€€á€ºá€žá€­á€™á€ºá€¸á€á€¼á€„á€ºá€¸', () => { store.remove('transfers', btn.dataset.delTrf); toast('á€™á€¾á€á€ºá€á€™á€ºá€¸ á€–á€»á€€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); });
  });
}

// ============================================================================
// Tab 6: Expenses & Receivables
// ============================================================================
function renderFin(el) {
  const bId = store.activeBranch === 'all_shops' ? (store.getBranches()[0]?.branchId || 'shop_1') : store.activeBranch;
  const recvs = store.state.receivables.filter((r) => (store.activeBranch === 'all_shops' ? true : r.branchId === store.activeBranch) && Number(r.balance) > 0);
  const exps = store.state.expenses.filter((e) => store.activeBranch === 'all_shops' ? true : e.branchId === store.activeBranch);
  el.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-title">ðŸ’¸ á€¡á€‘á€½á€±á€‘á€½á€±á€¡á€žá€¯á€¶á€¸á€…á€›á€­á€á€º (${escapeHtml(store.getBranchName(bId))})</div>
        <div class="form-grid">
          <div class="field"><label>á€á€±á€«á€„á€ºá€¸á€…á€‰á€º</label><select id="e-cat">${EXPENSE_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select></div>
          <div class="field"><label>á€•á€™á€¬á€ (Ks)</label><input id="e-amt" type="number" placeholder="10000" /></div>
        </div>
        <button id="e-add" class="btn btn-primary" style="margin-top:10px;">á€žá€­á€™á€ºá€¸á€™á€Šá€º</button>
        <div class="table-wrap" style="margin-top:14px;"><table>
          <thead><tr><th>á€›á€€á€ºá€…á€½á€²</th><th>á€á€±á€«á€„á€ºá€¸á€…á€‰á€º</th><th class="num">á€•á€™á€¬á€</th><th>á€•á€¼á€„á€º/á€–á€»á€€á€º</th></tr></thead>
          <tbody>
            ${exps.slice(0, 15).map((e) => `<tr><td>${escapeHtml(e.date)}</td><td>${escapeHtml(e.category)}</td><td class="num"><strong>${formatKs(e.amount)}</strong></td><td style="display:flex; gap:5px;"><button class="btn btn-xs btn-outline" data-edit-exp="${escapeHtml(e.id)}">á€•á€¼á€„á€ºá€™á€Šá€º</button><button class="btn btn-xs btn-danger" data-del-exp="${escapeHtml(e.id)}">á€–á€»á€€á€ºá€™á€Šá€º</button></td></tr>`).join('')}
          </tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-title">ðŸ“’ á€¡á€€á€¼á€½á€±á€¸á€›á€›á€”á€ºá€€á€»á€”á€º á€…á€¬á€›á€„á€ºá€¸</div>
        <div class="table-wrap"><table>
          <thead><tr><th>á€á€šá€ºá€žá€°</th><th class="num">á€€á€»á€”á€ºá€„á€½á€±</th><th>á€¡á€€á€¼á€½á€±á€¸á€†á€•á€ºá€›á€”á€º</th></tr></thead>
          <tbody>
            ${recvs.map((r) => `<tr><td><strong>${escapeHtml(r.customerName)}</strong></td><td class="num" style="color:#dc2626;"><strong>${formatKs(r.balance)}</strong></td><td style="display:flex; gap:5px;"><button class="btn btn-xs btn-outline" data-part-pay="${escapeHtml(r.id)}">á€á€½á€²á€†á€•á€ºá€™á€Šá€º</button><button class="btn btn-xs btn-primary" data-pay="${escapeHtml(r.id)}">á€¡á€•á€¼á€±á€†á€•á€ºá€™á€Šá€º</button></td></tr>`).join('')}
          </tbody>
        </table></div>
      </div>
    </div>`;
  document.getElementById('e-add').onclick = () => {
    const a = Number(document.getElementById('e-amt').value || 0); if (a <= 0) return toast('á€•á€™á€¬á€ á€‘á€Šá€·á€ºá€•á€«');
    store.put('expenses', uid('exp'), { branchId: bId, date: todayISO(), category: document.getElementById('e-cat').value, amount: a });
    toast('á€¡á€žá€¯á€¶á€¸á€…á€›á€­á€á€º á€žá€­á€™á€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
  };
  el.querySelectorAll('[data-edit-exp]').forEach((btn) => btn.onclick = () => {
    const ex = store.state.expenses.find((x) => x.id === btn.dataset.editExp);
    if (!ex) return;
    requireOwnerPassword('á€¡á€žá€¯á€¶á€¸á€…á€›á€­á€á€º á€•á€¼á€„á€ºá€†á€„á€ºá€á€¼á€„á€ºá€¸', () => {
      const val = prompt('á€•á€™á€¬á€ á€¡á€žá€…á€º (Ks):', ex.amount);
      if (val !== null) { store.put('expenses', ex.id, { ...ex, amount: Number(val) }); toast('á€•á€¼á€„á€ºá€†á€„á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); }
    });
  });
  el.querySelectorAll('[data-del-exp]').forEach((btn) => btn.onclick = () => {
    requireOwnerPassword('á€¡á€žá€¯á€¶á€¸á€…á€›á€­á€á€º á€–á€»á€€á€ºá€žá€­á€™á€ºá€¸á€á€¼á€„á€ºá€¸', () => { store.remove('expenses', btn.dataset.delExp); toast('á€–á€»á€€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); });
  });
  el.querySelectorAll('[data-part-pay]').forEach((b) => b.onclick = () => {
    const r = store.state.receivables.find((x) => x.id === b.dataset.partPay);
    if (!r) return;
    const payVal = Number(prompt(`á€šá€á€¯á€†á€•á€ºá€™á€Šá€·á€º á€„á€½á€±á€•á€™á€¬á€ (${r.balance} Ks):`, r.balance) || 0);
    if (payVal > 0) { store.put('receivables', r.id, { ...r, balance: Math.max(0, Number(r.balance) - payVal) }); toast('á€œá€€á€ºá€á€¶á€žá€­á€™á€ºá€¸á€†á€Šá€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); }
  });
  el.querySelectorAll('[data-pay]').forEach((b) => b.onclick = () => {
    const r = store.state.receivables.find((x) => x.id === b.dataset.pay);
    if (r) { store.put('receivables', r.id, { ...r, balance: 0 }); toast('á€¡á€€á€¼á€½á€±á€¸á€¡á€•á€¼á€±á€†á€•á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); }
  });
}

// ============================================================================
// Tab 7: Consolidated Profit Report (Owner Only)
// ============================================================================
function renderRep(el) {
  const branches = store.getBranches();
  const s = store.getSummary(rStart, rEnd);
  el.innerHTML = `
    <div class="card">
      <div class="card-title"><span>ðŸ“Š á€†á€­á€¯á€„á€ºá€á€½á€²á€™á€»á€¬á€¸ á€¡á€¬á€¸á€œá€¯á€¶á€¸ á€•á€±á€«á€„á€ºá€¸á€á€»á€¯á€•á€ºá€…á€¬á€›á€„á€ºá€¸ (${branches.length} á€†á€­á€¯á€„á€º)</span><button id="r-ex" class="btn btn-gold btn-sm">ðŸ“¥ Excel á€‘á€¯á€á€ºá€™á€Šá€º</button></div>
      <div class="form-grid" style="margin-bottom:12px;">
        <div class="field"><label>á€…á€á€„á€ºá€›á€€á€º</label><input id="rs" type="date" value="${escapeHtml(rStart)}" /></div>
        <div class="field"><label>á€•á€¼á€®á€¸á€†á€¯á€¶á€¸á€›á€€á€º</label><input id="re" type="date" value="${escapeHtml(rEnd)}" /></div>
        <div class="field" style="display:flex; align-items:flex-end;"><button id="rf" class="btn btn-primary btn-block">á€…á€¬á€›á€„á€ºá€¸á€…á€…á€ºá€™á€Šá€º</button></div>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>á€…á€¬á€›á€„á€ºá€¸á€á€±á€«á€„á€ºá€¸á€…á€‰á€º</th>${branches.map((b) => `<th class="num">${escapeHtml(b.name)}</th>`).join('')}<th class="num" style="background:#fffbeb;">á€•á€±á€«á€„á€ºá€¸á€á€»á€¯á€•á€º</th></tr></thead>
        <tbody>
          <tr><td><strong>á€›á€±á€¬á€„á€ºá€¸á€›á€„á€½á€± (Sales)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.sales)}</td>`).join('')}<td class="num" style="background:#fffbeb;"><strong>${formatKs(s.all_shops.sales)}</strong></td></tr>
          <tr><td><strong>á€¡á€›á€„á€ºá€¸ (COGS)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.cogs)}</td>`).join('')}<td class="num" style="background:#fffbeb;">${formatKs(s.all_shops.cogs)}</td></tr>
          <tr><td><strong>á€¡á€žá€¯á€¶á€¸á€…á€›á€­á€á€º (Expenses)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.expenses)}</td>`).join('')}<td class="num" style="background:#fffbeb;">${formatKs(s.all_shops.expenses)}</td></tr>
          <tr><td><strong>á€•á€»á€€á€ºá€…á€®á€¸/á€žá€€á€ºá€á€™á€ºá€¸á€€á€¯á€”á€º (Damage)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.damageCost)}</td>`).join('')}<td class="num" style="background:#fffbeb;">${formatKs(s.all_shops.damageCost)}</td></tr>
          <tr><td><strong>á€¡á€€á€¼á€½á€±á€¸á€€á€»á€”á€º (Receivables)</strong></td>${branches.map((b) => `<td class="num">${formatKs(s[b.branchId]?.receivables)}</td>`).join('')}<td class="num" style="background:#fffbeb; color:#dc2626;"><strong>${formatKs(s.all_shops.receivables)}</strong></td></tr>
          <tr><td><strong>á€œá€€á€ºá€€á€»á€”á€º (Stock Qty)</strong></td>${branches.map((b) => `<td class="num">${s[b.branchId]?.stockQty || 0}</td>`).join('')}<td class="num" style="background:#fffbeb;"><strong>${s.all_shops.stockQty}</strong></td></tr>
          <tr style="background:#f0fdfa;"><td><strong style="color:#0f766e;">á€¡á€žá€¬á€¸á€á€„á€ºá€¡á€™á€¼á€á€º</strong></td>${branches.map((b) => `<td class="num" style="color:#0f766e;"><strong>${formatKs(s[b.branchId]?.netProfit)}</strong></td>`).join('')}<td class="num" style="background:#fef3c7; color:#0f766e;"><strong>${formatKs(s.all_shops.netProfit)}</strong></td></tr>
        </tbody>
      </table></div>
    </div>`;
  document.getElementById('rf').onclick = () => { rStart = document.getElementById('rs').value; rEnd = document.getElementById('re').value; renderRep(el); };
  document.getElementById('r-ex').onclick = async () => { await exportExcel(store, rStart, rEnd); toast('Excel á€–á€­á€¯á€„á€º á€‘á€¯á€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®'); };
}

// ============================================================================
// Tab 8: Branches, Password, Scanner Settings & Renewal Contact (Owner Only)
// ============================================================================
function renderSettings(el) {
  const branches = store.getBranches();
  el.innerHTML = `
    ${renderContactCardHTML('ðŸ“ž á€žá€€á€ºá€á€™á€ºá€¸á€á€­á€¯á€¸á€›á€”á€ºá€”á€¾á€„á€·á€º á€¡á€€á€°á€¡á€Šá€® á€†á€€á€ºá€žá€½á€šá€ºá€›á€”á€º')}
    <div class="grid-2">
      <div class="card">
        <div class="card-title">ðŸª á€†á€­á€¯á€„á€ºá€¡á€›á€±á€¡á€á€½á€€á€º Manual á€á€­á€¯á€¸/á€•á€¼á€„á€º/á€–á€»á€€á€ºá€›á€”á€º (á€œá€€á€ºá€›á€¾á€­ ${branches.length} á€†á€­á€¯á€„á€º)</div>
        <div class="form-grid" style="margin-bottom:10px;">
          <div class="field"><label>á€†á€­á€¯á€„á€ºá€á€½á€²á€¡á€žá€…á€º á€¡á€™á€Šá€º</label><input id="new-br-name" placeholder="á€¥á€•á€™á€¬ - á€†á€­á€¯á€„á€º(á„) á€žá€­á€¯á€·á€™á€Ÿá€¯á€á€º á€‚á€­á€¯á€’á€±á€«á€„á€º" /></div>
          <div class="field"><label>á€œá€­á€•á€ºá€…á€¬ / á€–á€¯á€”á€ºá€¸</label><input id="new-br-addr" placeholder="á€œá€­á€•á€ºá€…á€¬á€”á€¾á€„á€·á€º á€–á€¯á€”á€ºá€¸á€”á€¶á€•á€«á€á€º" /></div>
        </div>
        <button id="btn-add-branch" class="btn btn-primary">âž• á€†á€­á€¯á€„á€ºá€á€½á€²á€¡á€žá€…á€º á€‘á€Šá€·á€ºá€žá€½á€„á€ºá€¸á€™á€Šá€º</button>
        <div class="table-wrap" style="margin-top:12px;"><table>
          <thead><tr><th>á€†á€­á€¯á€„á€ºá€¡á€™á€Šá€º</th><th>á€œá€­á€•á€ºá€…á€¬/á€–á€¯á€”á€ºá€¸</th><th>á€•á€¼á€„á€º/á€–á€»á€€á€º</th></tr></thead>
          <tbody>
            ${branches.map((b) => `<tr><td><strong>${escapeHtml(b.name)}</strong></td><td>${escapeHtml(b.address || '')} ${escapeHtml(b.phone || '')}</td><td style="display:flex; gap:5px;"><button class="btn btn-xs btn-outline" data-rename-br="${escapeHtml(b.branchId)}">á€¡á€™á€Šá€ºá€•á€¼á€„á€º</button>${branches.length > 1 ? `<button class="btn btn-xs btn-danger" data-del-br="${escapeHtml(b.branchId)}">á€–á€»á€€á€ºá€™á€Šá€º</button>` : ''}</td></tr>`).join('')}
          </tbody>
        </table></div>
      </div>

      <div class="card">
        <div class="card-title">ðŸ” Owner Password &amp; Barcode Scanner</div>
        <p style="font-size:12.5px; color:#64748b; margin-bottom:10px;">
          á€¡á€á€„á€ºá€¡á€‘á€½á€€á€ºá€…á€¬á€›á€„á€ºá€¸á€™á€»á€¬á€¸ á€•á€¼á€„á€º/á€–á€»á€€á€ºá€á€¼á€„á€ºá€¸áŠ Owner Mode á€•á€¼á€”á€ºá€á€„á€ºá€á€¼á€„á€ºá€¸á€”á€¾á€„á€·á€º Barcode Scanner á€†á€€á€ºá€á€„á€ºá€™á€»á€¬á€¸á€€á€­á€¯ á€¤á€”á€±á€›á€¬á€™á€¾ á€…á€®á€™á€¶á€”á€­á€¯á€„á€ºá€•á€«á€žá€Šá€ºá‹
        </p>
        <button id="btn-open-pw-modal" class="btn btn-gold btn-block" style="padding:12px; margin-bottom:8px;">ðŸ” Owner á€…á€€á€¬á€¸á€á€¾á€€á€º (Password) á€•á€¼á€±á€¬á€„á€ºá€¸á€œá€²á€™á€Šá€º</button>
        <button id="btn-set-scanner" class="btn btn-teal btn-block" style="padding:12px; margin-bottom:8px;">âš™ï¸ Barcode Scanner á€…á€™á€ºá€¸á€žá€•á€º &amp; á€•á€¼á€„á€ºá€†á€„á€ºá€™á€Šá€º</button>
        <button id="btn-set-guide" class="btn btn-outline btn-block" style="padding:11px;">ðŸ“– á€¡á€žá€¯á€¶á€¸á€•á€¼á€¯á€”á€Šá€ºá€¸ á€œá€™á€ºá€¸á€Šá€½á€¾á€”á€ºá€…á€¬á€¡á€¯á€•á€º á€–á€½á€„á€·á€ºá€™á€Šá€º</button>
      </div>
    </div>`;

  bindGuideEvents(el, toast);
  document.getElementById('btn-open-pw-modal').onclick = openChangePasswordModal;
  document.getElementById('btn-set-scanner').onclick = () => openScannerTestModal({ toast });
  document.getElementById('btn-set-guide').onclick = () => { tab = 'guide'; render(); };

  document.getElementById('btn-add-branch').onclick = () => {
    const name = document.getElementById('new-br-name').value.trim();
    if (!name) return toast('á€†á€­á€¯á€„á€ºá€¡á€™á€Šá€º á€‘á€Šá€·á€ºá€•á€«');
    const bId = `shop_${Date.now().toString().slice(-5)}`;
    store.put('branches', `${store.tenantId}_${bId}`, { branchId: bId, order: branches.length + 1, name, address: document.getElementById('new-br-addr').value.trim(), phone: '' });
    toast(`"${name}" á€†á€­á€¯á€„á€ºá€á€½á€²á€¡á€žá€…á€º á€‘á€Šá€·á€ºá€žá€½á€„á€ºá€¸á€•á€¼á€®á€¸á€•á€«á€•á€¼á€®`);
  };
  el.querySelectorAll('[data-rename-br]').forEach((btn) => btn.onclick = () => {
    const b = branches.find((x) => x.branchId === btn.dataset.renameBr);
    if (!b) return;
    const newName = prompt('á€†á€­á€¯á€„á€ºá€¡á€™á€Šá€º á€¡á€žá€…á€ºá€›á€­á€¯á€€á€ºá€•á€«:', b.name);
    if (!newName) return;
    const newAddr = prompt('á€œá€­á€•á€ºá€…á€¬ / á€–á€¯á€”á€ºá€¸á€”á€¶á€•á€«á€á€º:', b.address || '');
    store.put('branches', b.id || `${store.tenantId}_${b.branchId}`, { ...b, name: newName.trim(), address: (newAddr || '').trim() });
    toast('á€†á€­á€¯á€„á€ºá€¡á€á€»á€€á€ºá€¡á€œá€€á€º á€•á€¼á€„á€ºá€†á€„á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®');
  });
  el.querySelectorAll('[data-del-br]').forEach((btn) => btn.onclick = () => {
    const b = branches.find((x) => x.branchId === btn.dataset.delBr);
    if (!b) return;
    requireOwnerPassword(`"${b.name}" á€†á€­á€¯á€„á€ºá€á€½á€² á€–á€»á€€á€ºá€žá€­á€™á€ºá€¸á€á€¼á€„á€ºá€¸`, () => {
      store.remove('branches', b.id || `${store.tenantId}_${b.branchId}`);
      toast(`"${b.name}" á€€á€­á€¯ á€–á€»á€€á€ºá€•á€¼á€®á€¸á€•á€«á€•á€¼á€®`);
    });
  });
}

(async () => {
  const saved = localStorage.getItem(SESSION_KEY);
  if (saved) {
    try { await startSession(await resolveProfile(JSON.parse(saved))); } catch (e) { render(); }
  } else if (auth) {
    onAuthStateChanged(auth, async (u) => {
      if (u && !profile) await startSession(await resolveProfile(u));
      else if (!u) render();
    });
  } else {
    render();
  }
})();

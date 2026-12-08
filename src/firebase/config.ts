import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, } from 'firebase/app-check';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

// ========================================
// Firebase App Check 설정
// ========================================

const siteKey =
  import.meta.env.VITE_RECAPTCHA_SITE_KEY;

// 로컬 개발 환경에서만 디버그 모드 활성화
// 로컬 환경에서만 App Check 디버그 모드 활성화
if (
  ['localhost', '127.0.0.1'].includes(
    window.location.hostname
  )
) {
  Object.assign(globalThis, {
    FIREBASE_APPCHECK_DEBUG_TOKEN: true,
  });
}

// App Check 초기화
if (siteKey) {

  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey),
    isTokenAutoRefreshEnabled: true,
  });

}

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export default app;
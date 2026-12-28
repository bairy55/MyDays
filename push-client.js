const MYDAYS_FIREBASE_CONFIG = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID'
};
const MYDAYS_VAPID_KEY = 'BFsckDdP4surAIO7w-y2qcBPG0uWWmaehDUQQfzmj78lJc1f9ltebdBpyAENteBKAXv40aXLOE4LicKPFnwqq7M'
;

// GAS Web App 呼び出し共通関数（CORSプリフライト回避のため text/plain を使用）
export async function apiCall(action, payload = {}, clientReqId = null) {
  const apiUrl = localStorage.getItem('mydays_api_url') || '';
  const token = localStorage.getItem('mydays_app_token') || '';
  if (!apiUrl || !token) {
    throw new Error('GAS URL または APP_TOKEN が未設定です');
  }
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      token,
      client_req_id: clientReqId || `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      action,
      payload
    })
  });
  return await res.json();
}

// ユーザー操作（ボタン押下）の中から呼び出すこと（iOS/iPadOS必須）
export async function enableWebPush(deviceLabel = 'MyDevice') {
  if (!('serviceWorker' in navigator) || !('Notification' in window)) {
    throw new Error('このブラウザ環境は Web Push に未対応です（iOSはホーム画面追加後に起動してください）');
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('通知が許可されませんでした');
  }

  const swReg = await navigator.serviceWorker.register('./firebase-messaging-sw.js', { scope: './' });
  if (!firebase.apps.length) firebase.initializeApp(MYDAYS_FIREBASE_CONFIG);
  const messaging = firebase.messaging();

  const fcmToken = await messaging.getToken({
    vapidKey: MYDAYS_VAPID_KEY,
    serviceWorkerRegistration: swReg
  });
  if (!fcmToken) throw new Error('FCMトークンの取得に失敗しました');

  localStorage.setItem('mydays_fcm_token', fcmToken);
  return await apiCall('register_push', {
    fcm_token: fcmToken,
    device_label: deviceLabel,
    user_agent: navigator.userAgent
  });
}

const MYDAYS_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDqfUXjJdeQW-2vRXb7cQHQLuRz7iRMdYw',
  authDomain: 'mydays-5edfb.firebaseapp.com',
  projectId: 'mydays-5edfb',
  storageBucket: 'mydays-5edfb.firebasestorage.app',
  messagingSenderId: '626510275012',
  appId: '1:626510275012:web:28148017b5755ec281c491'
};
// ▼ 必ず前後をシングルクォート ' ' で囲むこと
const MYDAYS_VAPID_KEY = 'BFsckDdP4surAIO7w-y2qcBPG0uWWmaehDUQQfzmj78lJc1f9ltebdBpyAENteBKAXv40aXLOE4LicKPFnwqq7M';

// GAS Web App 呼び出し共通関数（CORSプリフライト回避 + 30秒タイムアウト + JSON解析保護）
export async function apiCall(action, payload = {}, clientReqId = null, timeoutMs = 30000) {
  const apiUrl = localStorage.getItem('mydays_api_url') || '';
  const token = localStorage.getItem('mydays_app_token') || '';
  if (!apiUrl || !token) {
    throw new Error('GAS URL または APP_TOKEN が未設定です');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      signal: controller.signal,
      body: JSON.stringify({
        token,
        client_req_id: clientReqId || `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        action,
        payload
      })
    });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`GAS応答の解析に失敗しました (HTTP ${res.status}): ${text.slice(0, 120)}`);
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('通信がタイムアウトしました（30秒）。Apps Scriptの「実行数」を確認するか、GEMINI_MODELを gemini-3.5-flash-lite に変更してみてください');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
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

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
}

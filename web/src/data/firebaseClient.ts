// Mesmo projeto Firebase e mesma cópia offline da 4.5. Não trocar o appId nem o nome do app: a fila de envio do aparelho depende deles.
const CONFIG = {
  apiKey: "AIzaSyBLaelit27tZ0WeG3WKjB8a8FR8qJfJ-e0", authDomain: "treino-a-dois-7d8cd.firebaseapp.com", projectId: "treino-a-dois-7d8cd",
  storageBucket: "treino-a-dois-7d8cd.firebasestorage.app", messagingSenderId: "697042315294", appId: "1:697042315294:web:6ef796380cc4d5197fa60f"
};
export const fb = (): any => (window as any).firebase;
export let auth: any = null, db: any = null;
export function init() {
  if (!fb()) return false;
  fb().initializeApp(CONFIG); auth = fb().auth(); db = fb().firestore();
  try { db.settings({ ignoreUndefinedProperties: true, cacheSizeBytes: fb().firestore.CACHE_SIZE_UNLIMITED ?? -1, merge: true }); } catch { }
  db.enablePersistence().catch((e: any) => console.warn("sem cópia offline", e?.code));
  return true;
}

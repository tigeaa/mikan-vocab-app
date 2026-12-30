import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { Mascot } from './Mascot';

interface AuthViewProps {
  onContinueGuest: () => void;
  canClose?: boolean;
  onClose?: () => void;
}

function mapFirebaseAuthError(code: string): string {
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'メール／パスワード認証が Firebase Console で有効化されていません。Googleでログインするか、Firebase Console の Authentication から有効化してください。';
    case 'auth/invalid-email':
      return 'メールアドレスの形式が正しくありません。';
    case 'auth/weak-password':
      return 'パスワードは6文字以上で入力してください。';
    case 'auth/email-already-in-use':
      return 'このメールアドレスはすでに登録されています。';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'メールアドレスまたはパスワードが正しくありません。';
    case 'auth/popup-closed-by-user':
      return 'ログインウィンドウが閉じられました。';
    default:
      return '認証に失敗しました。時間をおいてもう一度お試しください。';
  }
}

export function AuthView({ onContinueGuest, canClose, onClose }: AuthViewProps) {
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onClose?.();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      setErrorMsg(mapFirebaseAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('メールアドレスとパスワードを入力してください。');
      return;
    }
    setLoading(true);
    try {
      if (tab === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Non-fatal
        }
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      onClose?.();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      setErrorMsg(mapFirebaseAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF7EF] flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-sm border border-orange-100 p-6 space-y-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <Mascot variant="happy" className="w-20 h-20" />
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">英単語アプリ</h1>
          <p className="text-xs text-slate-500">
            学習履歴・単語帳・設定をアカウントで同期
          </p>
        </div>

        {/* Google Login (works out of the box) */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full h-12 rounded-full bg-[#FF7A00] text-white text-sm font-extrabold shadow-[0_3px_0_#E06A00] hover:bg-[#f27300] disabled:opacity-50 cursor-pointer"
        >
          Googleアカウントでログイン / 登録
        </button>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-slate-100" />
          <span className="text-xs font-bold text-slate-400">または</span>
          <div className="flex-1 h-px bg-slate-100" />
        </div>

        {/* Tabs: ログイン / 新規登録 */}
        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-full">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setErrorMsg('');
            }}
            className={`h-9 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              tab === 'login' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            ログイン
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setErrorMsg('');
            }}
            className={`h-9 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              tab === 'signup' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            新規登録
          </button>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {tab === 'signup' && (
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="表示名（例：たろう）"
              aria-label="表示名"
              className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
            />
          )}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="メールアドレス"
            aria-label="メールアドレス"
            autoComplete="email"
            className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="パスワード（6文字以上）"
            aria-label="パスワード"
            autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
            className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
          />
          {errorMsg && (
            <p className="text-xs font-medium text-red-500 leading-relaxed">{errorMsg}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-full border-2 border-[#FF7A00] text-[#FF7A00] text-sm font-bold hover:bg-orange-50 disabled:opacity-50 cursor-pointer"
          >
            {tab === 'signup' ? 'メールで新規登録' : 'メールでログイン'}
          </button>
        </form>

        <div className="pt-1 flex flex-col gap-2">
          <button
            type="button"
            onClick={onContinueGuest}
            className="w-full py-2.5 rounded-full text-xs font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            ゲストで試す（この端末に保存）
          </button>
          {canClose && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              キャンセル
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

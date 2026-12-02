import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { ToothLogo } from '../ToothLogo';

interface AdminLoginModalProps {
  onSuccess: () => void;
  onClose: () => void;
}

const DEMO_PIN = '1234';

export function AdminLoginModal({ onSuccess, onClose }: AdminLoginModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pin.trim() === DEMO_PIN) {
      setError('');
      onSuccess();
    } else {
      setError('Incorrect PIN. Use Demo PIN 1234 to explore the dashboard.');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xl">
        <div className="bg-[#F0FDFA] border-b border-teal-100 px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-teal-200 text-[#0D9488]">
              <ToothLogo className="w-5 h-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">Care Dental Clinic</p>
              <h2 id="admin-login-title" className="text-lg font-bold text-[#0F172A]">
                Clinic Admin &amp; EMR Login
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin login"
            className="p-2 rounded-lg text-slate-500 hover:text-[#0F172A] hover:bg-white/80 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-slate-700">
              <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
              <span>
                Demo PIN: <strong className="font-semibold text-[#0F172A] tabular-nums">1234</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setPin(DEMO_PIN);
                setError('');
              }}
              className="text-xs font-semibold text-[#0D9488] hover:text-[#0F766E] cursor-pointer whitespace-nowrap"
            >
              Auto-fill PIN
            </button>
          </div>

          <div>
            <label
              htmlFor="admin-pin-input"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              Enter 4-Digit Staff PIN
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="admin-pin-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                placeholder="••••"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error) setError('');
                }}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-base tracking-widest font-semibold text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-[#0D9488] min-h-[48px]"
              />
            </div>
            {error && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer min-h-[46px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold px-5 py-3 rounded-xl transition-colors cursor-pointer min-h-[46px]"
            >
              Unlock Clinic Dashboard
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

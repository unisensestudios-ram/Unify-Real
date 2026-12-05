import React, { useEffect, useRef } from "react";
import { LogOut, X } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { triggerHaptic } from "../services/speechService";

interface LogoutConfirmModalProps {
  isOpen: boolean;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const LogoutConfirmModal: React.FC<LogoutConfirmModalProps> = ({
  isOpen,
  isSubmitting = false,
  onCancel,
  onConfirm,
}) => {
  const { t } = useLanguage();
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => cancelBtnRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      id="logout-confirm-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19343A]/55 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)] text-[var(--danger-text)]">
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="logout-confirm-title"
                className="text-lg font-extrabold text-[var(--text-primary)]"
              >
                {t.auth.logoutConfirmTitle}
              </h2>
              <p className="text-sm font-semibold text-[var(--text-primary)] mt-1">
                {t.auth.logoutConfirmMessage}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            aria-label={t.common.close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
          {t.auth.logoutPreserveNote}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            ref={cancelBtnRef}
            id="logout-cancel-btn"
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              triggerHaptic(15);
              onCancel();
            }}
            className="touch-target rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
          >
            {t.auth.cancelBtn}
          </button>

          <button
            id="logout-confirm-btn"
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              triggerHaptic(35);
              onConfirm();
            }}
            className="touch-target inline-flex items-center gap-2 rounded-xl bg-[var(--danger)] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-[var(--danger-hover)] transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.auth.confirmLogoutBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

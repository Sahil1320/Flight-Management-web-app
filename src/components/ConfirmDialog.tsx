'use client';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: 'danger' | 'primary';
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant = 'primary',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Dialog */}
      <div className="relative glass-card rounded-2xl p-6 max-w-md w-full animate-fade-in">
        <h2 className="text-lg font-bold text-white mb-2">{title}</h2>
        <p className="text-surface-400 text-sm mb-6">{message}</p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 py-3 border border-surface-600 text-surface-300 hover:text-white hover:border-surface-400 font-medium rounded-xl transition-all disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 py-3 font-semibold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${
              confirmVariant === 'danger'
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white'
            }`}
          >
            {isLoading ? <div className="spinner" /> : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

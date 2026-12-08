import type { ReactNode } from "react";
import { useI18n } from "../i18n";

/** A side panel over a dimmed page. Escape handling lives in App, which knows
 * which drawer is on top. */
export function Drawer({
  label,
  title,
  subtitle,
  actions,
  onClose,
  children,
  className = "",
}: {
  label: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className={`drawer ${className}`} role="dialog" aria-modal="true" aria-label={label}>
        <header className="drawer-head">
          <div className="drawer-titles">
            <h2>{title}</h2>
            {subtitle && <p className="drawer-sub">{subtitle}</p>}
          </div>
          <div className="drawer-actions">
            {actions}
            <button className="icon-btn" onClick={onClose} aria-label={t.receipt.close} title={t.receipt.close}>
              ✕
            </button>
          </div>
        </header>
        <div className="drawer-body">{children}</div>
      </aside>
    </>
  );
}

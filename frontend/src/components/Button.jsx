function Button({ variant, busy, disabled, children, type = 'button', className = '', ...props }) {
  return <button {...props} type={type} className={`btn action-button action-${variant} ${className}`} disabled={disabled || busy} aria-busy={busy || undefined}>{busy && <span className="action-spinner" aria-hidden="true" />}{children}</button>
}
export const PrimaryButton = (props) => <Button {...props} variant="primary" />
export const SecondaryButton = (props) => <Button {...props} variant="secondary" />
export const OutlineButton = (props) => <Button {...props} variant="outline" />
export const DangerButton = (props) => <Button {...props} variant="danger" />
export const IconButton = ({ label, ...props }) => <Button {...props} variant="outline" aria-label={label} />

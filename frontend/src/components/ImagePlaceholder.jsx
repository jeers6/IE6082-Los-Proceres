
export default function ImagePlaceholder({
  label = 'Imagen institucional',
  className = '',
}) {
  return (
    <div
      className={`image-placeholder ${className}`}
      role="img"
      aria-label={label}
    >
      <span className="image-placeholder__text">
        {label}
      </span>
    </div>
  )
}

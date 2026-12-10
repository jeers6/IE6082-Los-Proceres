export default function SectionHeader({ eyebrow, title, description, align = 'left' }) {
  return (
    <header className={`section-header section-header--${align}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="section-header__title">{title}</h2>
      {description && <p className="section-header__desc">{description}</p>}
    </header>
  )
}
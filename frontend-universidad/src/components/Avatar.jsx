const ROLE_LABELS = {
  ROLE_ADMIN: 'Administrador',
  ROLE_DOCENTE: 'Docente',
  ROLE_ESTUDIANTE: 'Estudiante',
};

function initials(nombre = '') {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

const PALETTE = ['#2457D6', '#0F766E', '#B45309', '#7C3AED', '#BE123C', '#0369A1'];

export function Avatar({ nombre, size = 'md', index = 0, variant }) {
  const color = PALETTE[index % PALETTE.length];
  const className = `avatar avatar-${size}${variant ? ` avatar-${variant}` : ''}`;
  return (
    <span
      className={className}
      style={!variant ? { background: `linear-gradient(140deg, ${color}, ${color}CC)` } : undefined}
      aria-hidden="true"
    >
      {initials(nombre)}
    </span>
  );
}

export function RoleBadge({ rol }) {
  const key = rol?.replace('ROLE_', '').toLowerCase();
  return <span className={`badge badge-${key}`}>{ROLE_LABELS[rol] || rol}</span>;
}

export function roleLabel(rol) {
  return ROLE_LABELS[rol] || rol;
}

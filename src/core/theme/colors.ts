export const colors = {
  // Fondo de las pantallas: blanco con un toque frío para separar las tarjetas.
  cream: '#FCF8F2',
  primary: '#7142D8',
  primaryDark: '#5630B5',
  // Fondo y borde suaves para lo seleccionado o destacado en azul.
  primarySoft: '#F0EAFE',
  primaryBorder: '#D9C9FA',
  gradientStart: '#8A5AF0',
  gradientEnd: '#6335D1',
  text: '#292333',
  textSoft: '#332B40',
  body: '#5F556C',
  muted: '#756B80',
  subtle: '#9A90A4',
  disabled: '#CFC7D4',
  border: '#EAE2D8',
  divider: '#F2ECE5',
  white: '#FFFFFF',
  inputFill: '#FFFDFC',
  green: '#2E9E5B',
  greenBg: '#E3F5EA',
  amber: '#C98A2B',
  amberBg: '#FDF1DC',
  red: '#D45A5A',
  redBg: '#FBE4E4',
  danger: '#D32F2F',
  error: '#D32F2F',
  accentOrange: '#FF6B00',
  chipBg: '#F5F0EA',
  avatarBg: '#E9DFFC',
};

export const gradient = [colors.gradientStart, colors.gradientEnd] as const;

export const cardShadow = {
  shadowColor: '#452678',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 7 },
  elevation: 4,
};


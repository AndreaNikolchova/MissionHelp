// Етикети и икони за категориите (съответстват на backend-а)
export const CATEGORY_INFO = {
  transport: { label: 'Превоз', icon: '🚗', sensitive: true },
  shopping: { label: 'Покупки / доставка', icon: '🛒', sensitive: true },
  cleaning: { label: 'Почистване', icon: '🧹', sensitive: true },
  donation: { label: 'Дарение', icon: '🎁', sensitive: false },
  home_event: { label: 'Събитие в дом за възрастни', icon: '🏠', sensitive: false },
  companionship: { label: 'Компания / разговор', icon: '💬', sensitive: false },
};

export const STATUS_INFO = {
  open: { label: 'Отворена', color: '#16a34a' },
  assigned: { label: 'Назначена', color: '#1d445d' },
  in_progress: { label: 'В процес', color: '#d97706' },
  completed: { label: 'Завършена', color: '#64748b' },
  cancelled: { label: 'Отказана', color: '#dc2626' },
};

export function categoryLabel(key) {
  return CATEGORY_INFO[key]?.label || key;
}
export function categoryIcon(key) {
  return CATEGORY_INFO[key]?.icon || '•';
}

/**
 * User-friendly error messages by HTTP status and optional server message.
 * Backend sends message in JSON body; we fall back to status-based text.
 */
const STATUS_MESSAGES = {
  400: 'Проверьте заполненные поля и повторите попытку.',
  401: 'Авторизуйтесь, чтобы продолжить.',
  403: 'У вас нет прав для этого действия.',
  404: 'Заявка не найдена.',
  409: 'Заявка уже взята другим мастером.',
  500: 'Ошибка сервера. Попробуйте позже.',
};

export function getErrorMessage(status, serverMessage) {
  if (serverMessage && typeof serverMessage === 'string' && serverMessage.trim()) {
    return serverMessage.trim();
  }
  return STATUS_MESSAGES[status] || 'Произошла ошибка. Попробуйте ещё раз.';
}

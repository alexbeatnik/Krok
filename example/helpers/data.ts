export const cases = [
  { name: 'зберігає коректну адресу', email: 'qa@example.test', message: 'Збережено' },
  { name: 'відхиляє адресу без @', email: 'wrong', message: 'Некоректна пошта' },
  { name: 'пояснює помилку порожнього поля', email: '', message: 'Некоректна пошта' },
]

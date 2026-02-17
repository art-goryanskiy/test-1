import bcrypt from 'bcryptjs';
import { query } from './client.js';

const SALT_ROUNDS = 10;

async function seed() {
  const dispatcherHash = await bcrypt.hash('dispatcher123', SALT_ROUNDS);
  const masterHash = await bcrypt.hash('master123', SALT_ROUNDS);

  await query(`
    INSERT INTO users (login, password_hash, role)
    VALUES
      ('dispatcher', $1, 'dispatcher'),
      ('master1', $2, 'master'),
      ('master2', $2, 'master')
    ON CONFLICT (login) DO NOTHING
  `, [dispatcherHash, masterHash]);

  const { rows: users } = await query('SELECT id, role FROM users ORDER BY id');
  const dispatcherId = users.find((u) => u.role === 'dispatcher')?.id;
  const master1Id = users.find((u) => u.login === 'master1')?.id;
  const master2Id = users.find((u) => u.login === 'master2')?.id;

  await query(`
    INSERT INTO requests (client_name, phone, address, problem_text, status, assigned_to)
    VALUES
      ('Иван Петров', '+7 999 111-22-33', 'ул. Ленина, 1', 'Не работает кран на кухне', 'new', NULL),
      ('Мария Сидорова', '+7 999 222-33-44', 'пр. Мира, 15', 'Протекает батарея', 'assigned', $1),
      ('Алексей Козлов', '+7 999 333-44-55', 'ул. Гагарина, 7', 'Засор в трубе', 'in_progress', $1),
      ('Ольга Новикова', '+7 999 444-55-66', 'ул. Пушкина, 22', 'Замена смесителя', 'done', $2),
      ('Дмитрий Волков', '+7 999 555-66-77', 'ул. Советская, 9', 'Установка счётчика', 'canceled', NULL)
    ON CONFLICT DO NOTHING
  `, [master1Id, master2Id]);

  console.log('Seeds applied.');
}

seed().catch((e) => { console.error(e); process.exit(1); });

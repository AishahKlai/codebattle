/**
 * Показать содержимое базы данных: таблицы, число строк и последние записи.
 * Запуск: npm run db        (сервер при этом может работать)
 */
const { db, FILE } = require('../server/db');

console.log(`\n  🗄  База данных: ${FILE}\n`);
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
for (const { name } of tables) {
  const n = db.prepare(`SELECT COUNT(*) AS n FROM ${name}`).get().n;
  const cols = db.prepare(`PRAGMA table_info(${name})`).all().map((c) => c.name);
  console.log(`  ${name.padEnd(13)} ${String(n).padStart(6)} строк   (${cols.join(', ')})`);
}

console.log('\n  Пользователи:');
console.table(db.prepare('SELECT id, email, name, role, group_name AS "group", blocked FROM users ORDER BY id LIMIT 20').all());

console.log('  Топ по XP в Академии:');
console.table(db.prepare(`SELECT u.name, p.lang, SUM(p.xp) AS xp, SUM(p.kind = 'tasks') AS tasks
                          FROM progress p JOIN users u ON u.id = p.user_id
                          GROUP BY u.id, p.lang HAVING xp > 0 ORDER BY xp DESC LIMIT 10`).all());

console.log('  Последние битвы:');
console.table(db.prepare('SELECT room, mode, lang, name, score, solved, total, date FROM results ORDER BY id DESC LIMIT 10').all());

import { DatabaseSync, constants as C } from 'node:sqlite'
import { isDeepStrictEqual } from 'node:util'
const stripComments = (sql) => sql.replace(/^(?:\s+|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/, '')
function transaction(db, code) {
  let rest = stripComments(code)
  const rows = []
  // SQLite determines each statement boundary, including semicolons inside strings.
  for (const allowed of [['BEGIN'], ['UPDATE'], ['COMMIT', 'ROLLBACK']]) {
    const verb = rest.match(/^[a-z]+/i)?.[0].toUpperCase()
    if (!allowed.includes(verb))
      throw Error('Очікується ' + allowed.join(' або ') + '. Перевір порядок команд і крапки з комою.')
    const query = db.prepare(rest)
    rest = stripComments(rest.slice(query.sourceSQL.length))
    query.run()
    if (verb === 'BEGIN') continue
    const snapshot = db.prepare('SELECT id, user_id, amount, state FROM orders ORDER BY id')
    snapshot.setReturnArrays(true)
    for (const row of snapshot.all()) rows.push([verb, ...row])
  }
  if (rest) throw Error('Після завершення транзакції залишилися зайві команди.')
  return { columns: ['Етап', 'id', 'user_id', 'amount', 'state'], rows }
}
function evaluate(code, task, extra) {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec(`PRAGMA temp_store=MEMORY;
 CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT NOT NULL,city TEXT);
 CREATE TABLE orders(id INTEGER PRIMARY KEY,user_id INTEGER REFERENCES users(id),amount INTEGER,state TEXT);
 INSERT INTO users VALUES (1,'Оля','Київ'),(2,'Лев','Львів'),(3,'Ліна','Київ'),(4,'Ян',NULL);
 INSERT INTO orders VALUES (1,1,120,'paid'),(2,1,80,'new'),(3,2,50,'paid'),(4,3,200,'paid'),(5,2,90,'new');`)
    if (extra)
      db.exec(
        "INSERT INTO users VALUES (5,'Лука','Суми'),(6,'Зоя',NULL); INSERT INTO orders VALUES (6,5,77,'new'),(7,3,420,'paid'),(8,2,80,'new');",
      )
    db.setAuthorizer((op, table, field) => {
      if ([C.SQLITE_SELECT, C.SQLITE_READ].includes(op)) return C.SQLITE_OK
      if (
        op === C.SQLITE_FUNCTION &&
        /^(min|max|avg|count|sum|total|row_number|rank|dense_rank|like|coalesce|ifnull|round|upper|lower|length|substr|abs|trim|ltrim|rtrim|replace|group_concat|instr|nullif|iif|lag|lead|ntile|first_value|last_value)$/i.test(
          field,
        )
      )
        return C.SQLITE_OK
      if (
        task.transaction &&
        ((op === C.SQLITE_TRANSACTION && ['BEGIN', 'COMMIT', 'ROLLBACK'].includes(table)) ||
          (op === C.SQLITE_UPDATE && table === 'orders' && ['amount', 'state'].includes(field)))
      )
        return C.SQLITE_OK
      if (task.write === table && [C.SQLITE_INSERT, C.SQLITE_DELETE, C.SQLITE_UPDATE].includes(op))
        return C.SQLITE_OK
      return C.SQLITE_DENY
    })
    if (!stripComments(code)) throw Error('Додай SQL-запит під коментарем.')
    if (task.transaction) return transaction(db, code)
    const query = db.prepare(code)
    if (stripComments(code.slice(query.sourceSQL.length))) throw Error('Тренажер виконує один запит за раз.')
    let result = query
    if (task.write) {
      query.run()
      result = db.prepare('SELECT * FROM ' + task.write + ' ORDER BY id')
    }
    result.setReturnArrays(true)
    const rows = []
    for (const row of result.iterate()) {
      if (rows.length >= 100) throw Error('Забагато рядків. Перевір зв’язки між таблицями.')
      rows.push(row)
    }
    return { columns: result.columns().map((x) => x.name), rows }
  } finally {
    db.close()
  }
}
export function runSQL(task, code, check) {
  const table = evaluate(code, task, false)
  const rows = check
    ? [false, true].map((extra) => {
        const got = extra ? evaluate(code, task, true) : table,
          want = evaluate(task.solution, task, extra)
        return {
          label: extra ? 'Інші тестові дані' : 'Початкова база',
          ok: isDeepStrictEqual(got.rows, want.rows) && got.columns.length === want.columns.length,
          got: JSON.stringify(got.rows),
          want: JSON.stringify(want.rows),
        }
      })
    : []
  if (check && task.cte)
    rows.push({ label: 'Іменований запит WITH', ok: /^WITH\b/i.test(stripComments(code)) })
  return { rows, table }
}

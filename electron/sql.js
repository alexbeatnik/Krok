import { DatabaseSync, constants as C } from 'node:sqlite'
import { isDeepStrictEqual } from 'node:util'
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
        /^(min|max|avg|count|sum|total|row_number|rank|dense_rank|like|coalesce|ifnull|round|upper|lower|length|substr|abs|trim|ltrim|rtrim|replace|group_concat)$/i.test(
          field,
        )
      )
        return C.SQLITE_OK
      if (task.write === table && [C.SQLITE_INSERT, C.SQLITE_DELETE, C.SQLITE_UPDATE].includes(op))
        return C.SQLITE_OK
      return C.SQLITE_DENY
    })
    if (!code.replace(/--[^\n]*/g, '').trim()) throw Error('Додай SQL-запит під коментарем.')
    const query = db.prepare(code)
    if (code.slice(query.sourceSQL.length).trim()) throw Error('Тренажер виконує один запит за раз.')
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
  return { rows, table }
}

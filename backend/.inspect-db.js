const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.resolve(process.env.DB_STORAGE || './database.sqlite');
console.log('DB FILE', dbPath);
const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, err => {
  if (err) {
    console.error('OPEN ERR', err.message);
    process.exit(1);
  }
});
const queries = [
  "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;",
  "SELECT name, sql FROM sqlite_master WHERE type='table' AND name LIKE '%_backup';",
  "SELECT sql FROM sqlite_master WHERE type='table' AND name='Invoices';",
  "PRAGMA table_info('Invoices');",
  "SELECT name, sql FROM sqlite_master WHERE tbl_name='Invoices' AND type='index';",
  "PRAGMA foreign_keys;",
  "PRAGMA foreign_key_check;"
];
let i = 0;
const runNext = () => {
  if (i >= queries.length) {
    db.close();
    return;
  }
  const q = queries[i++];
  db.all(q, (err, rows) => {
    console.log('\nQUERY:', q);
    if (err) {
      console.error('ERR', err.message);
      runNext();
      return;
    }
    console.log(JSON.stringify(rows, null, 2));
    runNext();
  });
};
runNext();

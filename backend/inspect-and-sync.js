const sequelize = require('./config/db');
const models = require('./models');
(async () => {
  try {
    const qi = sequelize.getQueryInterface();
    const tables = await qi.showAllTables();
    console.log('tables before drop:', tables);
    const backupTables = tables.filter(table => String(table).endsWith('_backup'));
    for (const table of backupTables) {
      console.log('dropping', table);
      await qi.dropTable(table);
    }
    console.log('tables after drop:', await qi.showAllTables());
    await sequelize.sync({ alter: true, logging: console.log });
    console.log('sync ok');
  } catch (err) {
    console.error('ERROR', err.message);
    console.error(err.stack);
    if (err.sql) console.error('SQL:', err.sql);
    if (err.parent) console.error('PARENT:', err.parent);
    if (err.errors) console.error('DETAILS:', JSON.stringify(err.errors, null, 2));
  } finally {
    process.exit(0);
  }
})();

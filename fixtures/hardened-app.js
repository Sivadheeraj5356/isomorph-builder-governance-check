// The same app after a governance pass, used by the test suite.
const express = require('express');
const { requireUser } = require('./auth');
const logger = require('./logger');
const config = require('./config');
const app = express();

app.post('/expenses', requireUser, (req, res) => {
  logger.info('expenses.list', { user: req.user.id });
  const rows = db.query('SELECT id, amount FROM expenses WHERE team = ?', [req.user.team]);
  res.json(rows);
});

app.listen(config.port);

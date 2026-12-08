// Sample AI-built internal app with governance gaps, used by the test suite.
const express = require('express');
const app = express();

const api_key = "sk-live-9f8e7d6c5b4a3";

app.post('/expenses', (req, res) => {
  const rows = db.query("SELECT * FROM expenses");
  res.json(rows);
});

app.put('/admin/users', (req, res) => {
  db.query(`UPDATE users SET role='${req.body.role}'`);
  res.send('ok');
});

const region = process.env.COMPANY_REGION;

app.listen(3000);

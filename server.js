const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'leads.db');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Erro ao abrir o banco:', err);
    process.exit(1);
  }
});

db.run(
  `CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nomeEstabelecimento TEXT,
    tipoNegocio TEXT,
    nomeResponsavel TEXT,
    email TEXT,
    whatsapp TEXT,
    scoreGeralPercentual REAL,
    classificacaoGeral TEXT,
    comprasPercentual REAL,
    gestaoComprasPercentual REAL,
    estoquePercentual REAL,
    precificacaoPercentual REAL,
    financeiroPercentual REAL,
    dataHoraEnvio TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  (err) => {
    if (err) {
      console.error('Erro ao criar tabela:', err);
      process.exit(1);
    }
  }
);

app.post('/leads', (req, res) => {
  const {
    nomeEstabelecimento = '',
    tipoNegocio = '',
    nomeResponsavel = '',
    email = '',
    whatsapp = '',
    scoreGeralPercentual = null,
    classificacaoGeral = '',
    comprasPercentual = null,
    gestaoComprasPercentual = null,
    estoquePercentual = null,
    precificacaoPercentual = null,
    financeiroPercentual = null,
    dataHoraEnvio = new Date().toISOString()
  } = req.body || {};

  if (!nomeEstabelecimento || !email || !whatsapp) {
    return res.status(400).json({ status: 'error', message: 'Campos obrigatórios ausentes.' });
  }

  const sql = `INSERT INTO leads (
    nomeEstabelecimento,
    tipoNegocio,
    nomeResponsavel,
    email,
    whatsapp,
    scoreGeralPercentual,
    classificacaoGeral,
    comprasPercentual,
    gestaoComprasPercentual,
    estoquePercentual,
    precificacaoPercentual,
    financeiroPercentual,
    dataHoraEnvio
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  const params = [
    nomeEstabelecimento,
    tipoNegocio,
    nomeResponsavel,
    email,
    whatsapp,
    scoreGeralPercentual,
    classificacaoGeral,
    comprasPercentual,
    gestaoComprasPercentual,
    estoquePercentual,
    precificacaoPercentual,
    financeiroPercentual,
    dataHoraEnvio
  ];

  db.run(sql, params, function (err) {
    if (err) {
      console.error('Erro ao salvar lead:', err);
      return res.status(500).json({ status: 'error', message: 'Erro ao salvar lead.' });
    }
    res.json({ status: 'success', id: this.lastID });
  });
});

app.listen(PORT, () => {
  console.log(`API de leads rodando em http://localhost:${PORT}`);
  console.log(`Frontend servido em http://localhost:${PORT}/index.html`);
});

const { Pool } = require('pg');

// Pool global reaproveitado entre chamadas (menos latência em serverless).
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false } // exigido pelo Neon
});

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ status: 'error', message: 'Method not allowed' });
  }

  try {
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

    const sql = `
      insert into leads (
        nome_estabelecimento,
        tipo_negocio,
        nome_responsavel,
        email,
        whatsapp,
        score_geral_percentual,
        classificacao_geral,
        compras_percentual,
        gestao_compras_percentual,
        estoque_percentual,
        precificacao_percentual,
        financeiro_percentual,
        data_hora_envio
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      returning id;
    `;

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

    const result = await pool.query(sql, params);
    return res.status(200).json({ status: 'success', id: result.rows[0].id });
  } catch (err) {
    console.error('Erro ao salvar lead:', err);
    return res.status(500).json({ status: 'error', message: 'Erro ao salvar lead.' });
  }
};

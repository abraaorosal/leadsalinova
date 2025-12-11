// Endpoint configurável que recebe o JSON do lead.
// Produção (Vercel serverless + Neon):
const LEADS_ENDPOINT = 'https://leadsalinova.vercel.app/api/leads';

const areaConfig = {
  purchases: { label: 'Compras', max: 15 },
  purchasingManagement: { label: 'Gestão de Compras', max: 15 },
  inventory: { label: 'Estoque', max: 21 },
  pricing: { label: 'Precificação', max: 18 },
  financial: { label: 'Financeiro', max: 21 }
};

const form = document.getElementById('diagnosticForm');
const resultSection = document.getElementById('resultSection');
const feedbackEl = document.getElementById('feedback');
const areasGrid = document.getElementById('areasGrid');
const overallScoreEl = document.getElementById('overallScore');
const overallBadgeEl = document.getElementById('overallBadge');
const resultTitleEl = document.getElementById('resultTitle');
const resultMessageEl = document.getElementById('resultMessage');
const emojiEl = document.getElementById('resultEmoji');
const resetBtn = document.getElementById('resetBtn');
const leadNoticeEl = document.getElementById('leadNotice');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const validation = validateForm();
  if (!validation.valid) {
    feedbackEl.textContent = validation.message;
    return;
  }

  feedbackEl.textContent = '';
  clearAvisoEnvio();
  const scores = collectScores();
  const classification = classifyScore(scores.overallPercentage);
  renderResults(scores, classification);
  resultSection.classList.remove('hidden');
  resultSection.scrollIntoView({ behavior: 'smooth' });

  const leadData = buildLeadData(scores, classification);
  enviarLead(leadData);
});

resetBtn.addEventListener('click', () => {
  document.querySelectorAll('.question-group input[type="radio"]').forEach((input) => {
    input.checked = false;
  });
  feedbackEl.textContent = '';
  resultSection.classList.add('hidden');
});

function validateForm() {
  // Validate required text fields
  const requiredFields = [
    { id: 'businessName', label: 'Nome do estabelecimento' },
    { id: 'ownerName', label: 'Nome do responsável' },
    { id: 'email', label: 'E-mail' },
    { id: 'whatsapp', label: 'WhatsApp' }
  ];

  const missingFields = requiredFields.filter((field) => {
    const el = document.getElementById(field.id);
    return !el.value.trim();
  });

  if (missingFields.length) {
    const names = missingFields.map((f) => f.label).join(', ');
    return { valid: false, message: `Preencha os campos obrigatórios: ${names}.` };
  }

  // Check all radio questions
  const areaMissing = {};
  document.querySelectorAll('.question-group').forEach((group) => {
    const name = `q${group.dataset.question}`;
    const checked = group.querySelector(`input[name="${name}"]:checked`);
    if (!checked) {
      const areaKey = group.dataset.area;
      const areaLabel = areaConfig[areaKey]?.label || 'Seção';
      areaMissing[areaLabel] = true;
    }
  });

  const missingAreas = Object.keys(areaMissing);
  if (missingAreas.length) {
    return { valid: false, message: `Responda todas as perguntas das seções: ${missingAreas.join(', ')}.` };
  }

  // Basic e-mail validation
  const emailValue = document.getElementById('email').value.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(emailValue)) {
    return { valid: false, message: 'Informe um e-mail válido.' };
  }

  // Basic WhatsApp/phone validation (digits and + allowed)
  const whatsappValue = document.getElementById('whatsapp').value.trim();
  const phoneRegex = /^[+]?[\d\s()-]{8,20}$/;
  if (!phoneRegex.test(whatsappValue)) {
    return { valid: false, message: 'Informe um número de WhatsApp válido (use DDD/DDD internacional).' };
  }

  return { valid: true, message: '' };
}

function collectScores() {
  // Sum scores per area and overall
  const areaScores = {
    purchases: 0,
    purchasingManagement: 0,
    inventory: 0,
    pricing: 0,
    financial: 0
  };

  let totalScore = 0;
  const questionGroups = document.querySelectorAll('.question-group');

  questionGroups.forEach((group) => {
    const questionName = `q${group.dataset.question}`;
    const areaKey = group.dataset.area;
    const value = Number(group.querySelector(`input[name="${questionName}"]:checked`)?.value || 0);
    areaScores[areaKey] += value;
    totalScore += value;
  });

  const areaPercentages = {};
  Object.entries(areaScores).forEach(([key, score]) => {
    const max = areaConfig[key].max;
    areaPercentages[key] = formatPercentageValue(score, max);
  });

  const overallPercentage = formatPercentageValue(totalScore, 90);

  return {
    areaScores,
    areaPercentages,
    totalScore,
    overallPercentage
  };
}

function classifyScore(percentage) {
  if (percentage <= 39) {
    return {
      label: 'RUIM',
      message:
        'Seu negócio está em um nível crítico de organização. Existem pontos importantes em compras, estoque, precificação e/ou financeiro que precisam de atenção imediata. Com um plano estruturado, é possível virar esse jogo e transformar os resultados do seu negócio.',
      emoji: '😟',
      badgeClass: 'bad'
    };
  }

  if (percentage <= 69) {
    return {
      label: 'PODE MELHORAR',
      message:
        'Seu negócio já tem alguns pontos positivos, mas ainda apresenta gargalos que podem estar consumindo seu lucro sem que você perceba. Com ajustes em processos e controles, você pode ganhar mais previsibilidade e segurança financeira.',
      emoji: '😐',
      badgeClass: 'warn'
    };
  }

  return {
    label: 'BOM',
    message:
      'Parabéns! Seu negócio demonstra um bom nível de organização e gestão. Ainda assim, sempre é possível otimizar processos, margem de lucro e crescimento de forma estratégica.',
    emoji: '😄',
    badgeClass: 'good'
  };
}

function areaMessage(percentage) {
  if (percentage <= 39) return 'Área crítica, precisa de ajustes estruturais.';
  if (percentage <= 69) return 'Área em atenção, já existem práticas, mas precisam ser fortalecidas.';
  return 'Área bem estruturada, foque em refinamentos e ganhos de eficiência.';
}

function renderResults(scores, classification) {
  resultTitleEl.textContent = `Sua saúde do negócio está: ${classification.label}`;
  resultMessageEl.textContent = classification.message;
  overallScoreEl.textContent = `${formatPercentageText(scores.overallPercentage)}%`;
  overallBadgeEl.textContent = classification.label;
  overallBadgeEl.className = `badge ${classification.badgeClass}`;
  emojiEl.textContent = classification.emoji;

  // Build area cards
  areasGrid.innerHTML = '';
  Object.entries(areaConfig).forEach(([key, area]) => {
    const percentage = scores.areaPercentages[key];
    const card = document.createElement('div');
    card.className = 'area-card';
    card.innerHTML = `
      <h4>${area.label}</h4>
      <div class="area-score">${formatPercentageText(percentage)}%</div>
      <div class="progress"><span style="width: ${percentage}%"></span></div>
      <p class="area-message">${areaMessage(percentage)}</p>
    `;
    areasGrid.appendChild(card);
  });
}

function formatPercentageValue(score, max) {
  return Number(((score / max) * 100).toFixed(1));
}

function formatPercentageText(value) {
  return value % 1 === 0 ? value.toString() : value.toFixed(1);
}

function buildLeadData(scores, classification) {
  const nomeEstabelecimento = document.getElementById('businessName').value.trim();
  const tipoNegocio = document.getElementById('businessType').value;
  const nomeResponsavel = document.getElementById('ownerName').value.trim();
  const email = document.getElementById('email').value.trim();
  const whatsapp = document.getElementById('whatsapp').value.trim();

  return {
    nomeEstabelecimento,
    tipoNegocio,
    nomeResponsavel,
    email,
    whatsapp,
    scoreGeralPercentual: scores.overallPercentage,
    classificacaoGeral: classification.label,
    comprasPercentual: scores.areaPercentages.purchases,
    gestaoComprasPercentual: scores.areaPercentages.purchasingManagement,
    estoquePercentual: scores.areaPercentages.inventory,
    precificacaoPercentual: scores.areaPercentages.pricing,
    financeiroPercentual: scores.areaPercentages.financial,
    dataHoraEnvio: new Date().toISOString()
  };
}

// Envia o lead para o endpoint externo sem bloquear a experiência do usuário.
// Em caso de falha, uma mensagem discreta é mostrada no resultado.
async function enviarLead(leadData) {
  try {
    const response = await fetch(LEADS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(leadData)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Falha ao enviar lead:', response.status, response.statusText);
      console.error('Corpo da resposta:', errorText);
      mostrarAvisoEnvio(
        'Seu diagnóstico foi gerado, mas houve um problema ao registrar seus dados para contato. Se desejar, entre em contato pelo nosso WhatsApp.'
      );
      return;
    }

    const data = await response.json().catch(() => null);
    console.log('Lead enviado com sucesso', data);
  } catch (error) {
    console.error('Erro ao enviar lead:', error);
    mostrarAvisoEnvio(
      'Seu diagnóstico foi gerado, mas houve um problema de conexão ao registrar seus dados. Caso não entremos em contato, envie uma mensagem pelo nosso WhatsApp.'
    );
  }
}

function mostrarAvisoEnvio(mensagem) {
  if (!leadNoticeEl) return;
  leadNoticeEl.textContent = mensagem;
  leadNoticeEl.classList.remove('is-hidden');
}

function clearAvisoEnvio() {
  if (!leadNoticeEl) return;
  leadNoticeEl.textContent = '';
  leadNoticeEl.classList.add('is-hidden');
}

// LISTA GLOBAL DOS ATLETAS DA LIGA
const ATLETAS_LIGA = ["MARCOS", "THIAGO", "LUCAS", "DECO", "FLAVINHO", "MARRECO"];

// VARIÁVEL TEMPORÁRIA PARA A MENSALIDADE
let dadosMensalidadeTemp = {};

/* --- MÓDULO DE LOGIN E NAVEGAÇÃO --- */

function realizarLogin(event) {
  event.preventDefault();
  
  const usuarioInput = document.getElementById('usuario').value.toLowerCase().trim();
  
  if (usuarioInput) {
    document.getElementById('tela-login').style.display = 'none';
    document.getElementById('app-principal').style.display = 'flex';
    
    // Define o nome de exibição (ex: dandao -> DANDAO)
    const nomeExibicao = usuarioInput.split('@')[0];
    document.getElementById('nome-usuario-header').textContent = nomeExibicao.toUpperCase();

    const badgeAdmin = document.querySelector('.badge-admin');
    
    if (usuarioInput === 'admin@afc.com') {
      badgeAdmin.style.display = 'inline-block';
      badgeAdmin.textContent = 'Modo Administrador';
      document.body.classList.add('is-admin');
    } else {
      badgeAdmin.style.display = 'none';
      document.body.classList.remove('is-admin');
    }

    // Inicializa mensalidades e presença
    inicializarFiltroMeses();
    carregarMensalidadesAdmin();

    const primeiroBotao = document.querySelector('.bottom-nav .nav-item');
    mostrarSecao('escalacao', primeiroBotao);

    carregarPresencasPorData();
    atualizarHistoricoPresencas();
  }
}

function fazerLogout() {
  document.getElementById('app-principal').style.display = 'none';
  document.getElementById('tela-login').style.display = 'flex';
  document.getElementById('form-login').reset();
  document.body.classList.remove('is-admin');
}

function mostrarSecao(secaoId, elementoClicado) {
  const secoes = document.querySelectorAll('.secao-conteudo');
  secoes.forEach(secao => {
    secao.style.display = 'none';
  });

  const botoes = document.querySelectorAll('.nav-item');
  botoes.forEach(btn => {
    btn.classList.remove('active');
  });

  const secaoAlvo = document.getElementById(secaoId);
  if (secaoAlvo) {
    secaoAlvo.style.display = 'flex';
  }

  if (elementoClicado) {
    elementoClicado.classList.add('active');
  }

  // Ações ao trocar de aba
  if (secaoId === 'estatisticas') {
    atualizarHistoricoPresencas();
  } else if (secaoId === 'mensalidade') {
    inicializarFiltroMeses();
    carregarMensalidadesAdmin();
  }
}

/* --- MÓDULO DE MENSALIDADES --- */

function inicializarFiltroMeses() {
  const select = document.getElementById('filtro-mes-mensalidade');
  if (!select || select.children.length > 0) return;

  select.innerHTML = '';
  const agora = new Date();
  const anoAtual = agora.getFullYear();
  const mesAtual = agora.getMonth();

  const nomesMeses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  for (let i = -6; i <= 6; i++) {
    const d = new Date(anoAtual, mesAtual + i, 1);
    const ano = d.getFullYear();
    const mesNum = String(d.getMonth() + 1).padStart(2, '0');
    const valorChave = `${ano}-${mesNum}`;
    const textoExibicao = `${nomesMeses[d.getMonth()]} / ${ano}`;

    const option = document.createElement('option');
    option.value = valorChave;
    option.textContent = textoExibicao;

    if (i === 0) option.selected = true;
    select.appendChild(option);
  }
}

function carregarMensalidadesAdmin() {
  const selectMes = document.getElementById('filtro-mes-mensalidade');
  if (!selectMes) return;

  const mesChave = selectMes.value;
  const dadosSalvos = localStorage.getItem(`mensalidade_${mesChave}`);
  
  dadosMensalidadeTemp = dadosSalvos ? JSON.parse(dadosSalvos) : {};
  renderizarTabelaMensalidadeAdmin();
}

function renderizarTabelaMensalidadeAdmin() {
  const tbody = document.getElementById('lista-mensalidade-admin');
  if (!tbody) return;

  tbody.innerHTML = '';
  let qtdPagos = 0;
  
  const isAdmin = document.body.classList.contains('is-admin');
  const usuarioLogado = document.getElementById('nome-usuario-header')?.textContent?.trim() || '';

  ATLETAS_LIGA.forEach(atleta => {
    const statusAtleta = dadosMensalidadeTemp[atleta] || 'PENDENTE';
    if (statusAtleta === 'PAGO') qtdPagos++;

    const isPago = statusAtleta === 'PAGO';
    const isPendente = statusAtleta === 'PENDENTE';

    // Se o usuário atual for um atleta comum (não admin), atualiza o Card do Início
    if (!isAdmin && atleta.toUpperCase() === usuarioLogado.toUpperCase()) {
      atualizarCardJogadorLogado(statusAtleta);
    }

    const tr = document.createElement('tr');
    
    const colunaAcaoHTML = isAdmin ? `
      <td class="text-center admin-only">
        <button type="button" 
                class="btn-toggle p-btn ${isPago ? 'active' : ''}" 
                style="width:auto; padding: 4px 12px; font-size: 0.75rem;"
                onclick="selecionarStatusMensalidade('${atleta}', 'PAGO')">PAGO</button>
        <button type="button" 
                class="btn-toggle f-btn ${isPendente ? 'active' : ''}" 
                style="width:auto; padding: 4px 12px; font-size: 0.75rem;"
                onclick="selecionarStatusMensalidade('${atleta}', 'PENDENTE')">PENDENTE</button>
      </td>
    ` : '';

    tr.innerHTML = `
      <td class="nome-atleta">${atleta}</td>
      <td class="text-center">
        <span class="badge-status ${isPago ? 'status-p' : 'status-f'}">
          ${statusAtleta}
        </span>
      </td>
      ${colunaAcaoHTML}
    `;
    tbody.appendChild(tr);
  });

  const contador = document.getElementById('contador-pagos');
  if (contador) contador.textContent = `${qtdPagos} / ${ATLETAS_LIGA.length} Pagos`;

  // Controla a exibição do Card no topo do Início
  const cardJogador = document.getElementById('card-status-mensalidade');
  if (cardJogador) {
    cardJogador.style.display = isAdmin ? 'none' : 'flex';
  }
}

// Atualiza o Card Visual na tela inicial
function atualizarCardJogadorLogado(status) {
  const selectMes = document.getElementById('filtro-mes-mensalidade');
  const mesTexto = selectMes ? selectMes.options[selectMes.selectedIndex]?.text?.toUpperCase() : '';

  const icone = document.getElementById('icon-status-pago');
  const textoStatus = document.getElementById('usuario-status-texto');
  const descStatus = document.getElementById('usuario-status-desc');
  const mesReferente = document.getElementById('usuario-mes-referente');
  const descMes = document.getElementById('usuario-mes-desc');

  if (mesReferente && mesTexto) {
    mesReferente.textContent = mesTexto;
  }

  if (status === 'PAGO') {
    if (icone) { icone.textContent = '✓'; icone.className = 'icon-status icon-pago'; }
    if (textoStatus) { textoStatus.textContent = 'PAGO'; textoStatus.className = 'status-valor status-verde'; }
    if (descStatus) descStatus.textContent = 'Situação em dia';
    if (descMes) descMes.textContent = 'Mensalidade quitada';
  } else {
    if (icone) { icone.textContent = '✕'; icone.className = 'icon-status icon-pendente'; }
    if (textoStatus) { textoStatus.textContent = 'PENDENTE'; textoStatus.className = 'status-valor status-vermelho'; }
    if (descStatus) descStatus.textContent = 'Pagamento pendente';
    if (descMes) descMes.textContent = 'Aguardando pagamento';
  }
}

function selecionarStatusMensalidade(atleta, novoStatus) {
  dadosMensalidadeTemp[atleta] = novoStatus;
  renderizarTabelaMensalidadeAdmin();
}

function salvarMensalidadesAdmin() {
  const selectMes = document.getElementById('filtro-mes-mensalidade');
  if (!selectMes) return;

  const mesChave = selectMes.value;
  localStorage.setItem(`mensalidade_${mesChave}`, JSON.stringify(dadosMensalidadeTemp));
  
  alert(`Mensalidades salvas com sucesso!`);
}

/* --- MÓDULO DE PRESENÇA --- */

function marcarPresenca(botao, tipo) {
  const tr = botao.closest('tr');
  const btnP = tr.querySelector('.p-btn');
  const btnF = tr.querySelector('.f-btn');
  const statusP = tr.querySelector('.status-p');
  const statusF = tr.querySelector('.status-f');

  if (botao.classList.contains('active')) {
    limparLinhaJogador(tr);
  } else {
    if (tipo === 'P') {
      btnP.classList.add('active');
      btnF.classList.remove('active');
      statusP.textContent = '✓';
      statusP.classList.remove('off');
      statusF.textContent = '-';
      statusF.classList.add('off');
    } else if (tipo === 'F') {
      btnF.classList.add('active');
      btnP.classList.remove('active');
      statusF.textContent = '✗';
      statusF.classList.remove('off');
      statusP.textContent = '-';
      statusP.classList.add('off');
    }
  }

  atualizarContadorPresenca();
}

function limparLinhaJogador(tr) {
  const btnP = tr.querySelector('.p-btn');
  const btnF = tr.querySelector('.f-btn');
  const statusP = tr.querySelector('.status-p');
  const statusF = tr.querySelector('.status-f');

  if (btnP) btnP.classList.remove('active');
  if (btnF) btnF.classList.remove('active');
  if (statusP) { statusP.textContent = '-'; statusP.classList.add('off'); }
  if (statusF) { statusF.textContent = '-'; statusF.classList.add('off'); }
}

function zerarTabelaPresenca() {
  const linhas = document.querySelectorAll('#lista-jogadores-presenca tr');
  linhas.forEach(tr => limparLinhaJogador(tr));
  atualizarContadorPresenca();
}

function atualizarContadorPresenca() {
  const confirmados = document.querySelectorAll('.tabela-presenca .p-btn.active').length;
  const contador = document.getElementById('total-confirmados');
  if (contador) contador.textContent = confirmados;
}

function salvarListaPresenca() {
  const dataSelecionada = document.getElementById('data-pelada').value;
  if (!dataSelecionada) {
    alert('Selecione uma data válida.');
    return;
  }

  const linhas = document.querySelectorAll('#lista-jogadores-presenca tr');
  const dadosPresenca = {};

  linhas.forEach(tr => {
    const nome = tr.getAttribute('data-jogador');
    const isP = tr.querySelector('.p-btn').classList.contains('active');
    const isF = tr.querySelector('.f-btn').classList.contains('active');

    if (isP) dadosPresenca[nome] = 'P';
    else if (isF) dadosPresenca[nome] = 'F';
    else dadosPresenca[nome] = null;
  });

  localStorage.setItem(`presenca_${dataSelecionada}`, JSON.stringify(dadosPresenca));
  alert(`Lista salva com sucesso para a data ${dataSelecionada}!`);
  
  atualizarHistoricoPresencas();
}

function carregarPresencasPorData() {
  zerarTabelaPresenca();

  const dataSelecionada = document.getElementById('data-pelada').value;
  const dadosSalvos = localStorage.getItem(`presenca_${dataSelecionada}`);

  if (dadosSalvos) {
    const presencas = JSON.parse(dadosSalvos);
    const linhas = document.querySelectorAll('#lista-jogadores-presenca tr');

    linhas.forEach(tr => {
      const nome = tr.getAttribute('data-jogador');
      const status = presencas[nome];

      if (status === 'P') {
        const btnP = tr.querySelector('.p-btn');
        if (btnP) marcarPresenca(btnP, 'P');
      } else if (status === 'F') {
        const btnF = tr.querySelector('.f-btn');
        if (btnF) marcarPresenca(btnF, 'F');
      }
    });
  }
}

/* --- MÓDULO DE HISTÓRICO DE PRESENÇAS --- */

function atualizarHistoricoPresencas() {
  const tbody = document.getElementById('historico-presencas-body');
  if (!tbody) return;

  const inputMes = document.getElementById('filtro-mes-historico');
  const mesSelecionado = inputMes ? inputMes.value : '';

  const resumo = {};

  const listaJogadores = document.querySelectorAll('#lista-jogadores-presenca tr');
  listaJogadores.forEach(tr => {
    const nome = tr.getAttribute('data-jogador');
    resumo[nome] = { presencas: 0, faltas: 0 };
  });

  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i);
    
    if (chave.startsWith('presenca_')) {
      const dataChave = chave.replace('presenca_', '');
      
      if (mesSelecionado && !dataChave.startsWith(mesSelecionado)) {
        continue;
      }

      const dados = JSON.parse(localStorage.getItem(chave));
      for (const jogador in dados) {
        if (resumo[jogador]) {
          if (dados[jogador] === 'P') resumo[jogador].presencas++;
          if (dados[jogador] === 'F') resumo[jogador].faltas++;
        }
      }
    }
  }

  tbody.innerHTML = '';
  for (const jogador in resumo) {
    const p = resumo[jogador].presencas;
    const f = resumo[jogador].faltas;
    const totalJogos = p + f;
    const porc = totalJogos > 0 ? Math.round((p / totalJogos) * 100) : 0;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="nome-atleta">${jogador}</td>
      <td class="text-center" style="color: #22c55e; font-weight: 800;">${p}</td>
      <td class="text-center" style="color: #ef4444; font-weight: 800;">${f}</td>
      <td class="text-center" style="color: #38bdf8; font-weight: 800;">${porc}%</td>
    `;
    tbody.appendChild(tr);
  }
}

// Inicializa os filtros ao carregar a página
document.addEventListener('DOMContentLoaded', () => {
  inicializarFiltroMeses();
});
/* --- AUTENTICAÇÃO E NAVEGAÇÃO --- */

function realizarLogin(event) {
  event.preventDefault();
  
  const usuarioInput = document.getElementById('usuario').value.toLowerCase().trim();
  
  if (usuarioInput) {
    document.getElementById('tela-login').style.display = 'none';
    document.getElementById('app-principal').style.display = 'flex';
    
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

    const primeiroBotao = document.querySelector('.bottom-nav .nav-item');
    mostrarSecao('escalacao', primeiroBotao);

    carregarPresencasPorData();
    atualizarHistoricoPresencas();
    atualizarStatusMensalidadeJogador();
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

  if (secaoId === 'estatisticas') {
    atualizarHistoricoPresencas();
  }
}

/* --- ABA DE PRESENÇA --- */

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

  const dataInput = document.getElementById('data-pelada');
  if (!dataInput) return;

  const dataSelecionada = dataInput.value;
  const dadosSalvos = localStorage.getItem(`presenca_${dataSelecionada}`);

  if (dadosSalvos) {
    try {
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
    } catch (e) {
      console.error('Erro ao carregar presença:', e);
    }
  }
}

/* --- HISTÓRICO ACUMULADO --- */

function atualizarHistoricoPresencas() {
  const tbody = document.getElementById('historico-presencas-body');
  if (!tbody) return;

  const inputMes = document.getElementById('filtro-mes-historico');
  const mesSelecionado = inputMes ? inputMes.value : '';

  const resumo = {};

  const listaJogadores = document.querySelectorAll('#lista-jogadores-presenca tr');
  listaJogadores.forEach(tr => {
    const nome = tr.getAttribute('data-jogador');
    if (nome) resumo[nome] = { presencas: 0, faltas: 0 };
  });

  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i);
    
    if (chave.startsWith('presenca_')) {
      const dataChave = chave.replace('presenca_', '');
      
      if (mesSelecionado && !dataChave.startsWith(mesSelecionado)) {
        continue;
      }

      try {
        const dados = JSON.parse(localStorage.getItem(chave));
        for (const jogador in dados) {
          if (resumo[jogador]) {
            if (dados[jogador] === 'P') resumo[jogador].presencas++;
            if (dados[jogador] === 'F') resumo[jogador].faltas++;
          }
        }
      } catch (e) {
        console.error('Erro ao ler dados do histórico:', e);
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

/* --- INICIALIZAÇÃO DE EVENTOS --- */

document.addEventListener('DOMContentLoaded', () => {
  const formLogin = document.getElementById('form-login');
  if (formLogin) {
    formLogin.addEventListener('submit', realizarLogin);
  }

  const inputData = document.getElementById('data-pelada');
  if (inputData) {
    inputData.addEventListener('change', carregarPresencasPorData);
  }
});
function atualizarStatusMensalidadeJogador() {
  const usuarioInput = document.getElementById('usuario').value.toLowerCase().trim();
  const cardMensalidade = document.getElementById('card-mensalidade-jogador');

  // Se for o admin, oculta o card individual
  if (usuarioInput === 'admin@afc.com') {
    if (cardMensalidade) cardMensalidade.style.display = 'none';
    return;
  }

  // Pega o mês selecionado no filtro ou o padrão
  const mesSelect = document.getElementById('filtro-mes-mensalidade');
  const mesAtual = mesSelect ? mesSelect.value : '2026-08';
  
  if (mesSelect && mesSelect.selectedIndex !== -1) {
    const textoMes = mesSelect.options[mesSelect.selectedIndex].text;
    const elementoTextoMes = document.getElementById('mes-referencia-jogador');
    if (elementoTextoMes) elementoTextoMes.textContent = textoMes;
  }

  const nomeJogadorLogado = usuarioInput.split('@')[0].toUpperCase();
  const dadosSalvos = localStorage.getItem(`mensalidade_${mesAtual}`);
  const boxPago = document.getElementById('box-status-pago');
  const boxPendente = document.getElementById('box-status-pendente');

  if (cardMensalidade) cardMensalidade.style.display = 'flex';

  if (dadosSalvos) {
    const pagamentos = JSON.parse(dadosSalvos);
    const status = pagamentos[nomeJogadorLogado];

    if (status === 'PAGO') {
      if (boxPago) boxPago.style.display = 'flex';
      if (boxPendente) boxPendente.style.display = 'none';
      if (cardMensalidade) cardMensalidade.style.borderColor = '#10b981';
    } else {
      if (boxPago) boxPago.style.display = 'none';
      if (boxPendente) boxPendente.style.display = 'flex';
      if (cardMensalidade) cardMensalidade.style.borderColor = '#ef4444';
    }
  } else {
    if (boxPago) boxPago.style.display = 'none';
    if (boxPendente) boxPendente.style.display = 'flex';
    if (cardMensalidade) cardMensalidade.style.borderColor = '#ef4444';
  }
}
function atualizarStatusMensalidadeJogador() {
  const usuarioInput = document.getElementById('usuario').value.toLowerCase().trim();
  const cardMensalidade = document.getElementById('card-mensalidade-jogador');

  // Se for o admin, oculta o card individual
  if (usuarioInput === 'admin@afc.com') {
    if (cardMensalidade) cardMensalidade.style.display = 'none';
    return;
  }

  // Pega o mês selecionado no filtro ou o padrão
  const mesSelect = document.getElementById('filtro-mes-mensalidade');
  const mesAtual = mesSelect ? mesSelect.value : '2026-08';
  
  if (mesSelect && mesSelect.selectedIndex !== -1) {
    const textoMes = mesSelect.options[mesSelect.selectedIndex].text;
    const elementoTextoMes = document.getElementById('mes-referencia-jogador');
    if (elementoTextoMes) elementoTextoMes.textContent = textoMes;
  }

  const nomeJogadorLogado = usuarioInput.split('@')[0].toUpperCase();
  const dadosSalvos = localStorage.getItem(`mensalidade_${mesAtual}`);
  const boxPago = document.getElementById('box-status-pago');
  const boxPendente = document.getElementById('box-status-pendente');

  if (cardMensalidade) cardMensalidade.style.display = 'flex';

  if (dadosSalvos) {
    const pagamentos = JSON.parse(dadosSalvos);
    const status = pagamentos[nomeJogadorLogado];

    if (status === 'PAGO') {
      if (boxPago) boxPago.style.display = 'flex';
      if (boxPendente) boxPendente.style.display = 'none';
      if (cardMensalidade) cardMensalidade.style.borderColor = '#10b981';
    } else {
      if (boxPago) boxPago.style.display = 'none';
      if (boxPendente) boxPendente.style.display = 'flex';
      if (cardMensalidade) cardMensalidade.style.borderColor = '#ef4444';
    }
  } else {
    if (boxPago) boxPago.style.display = 'none';
    if (boxPendente) boxPendente.style.display = 'flex';
    if (cardMensalidade) cardMensalidade.style.borderColor = '#ef4444';
  }
}
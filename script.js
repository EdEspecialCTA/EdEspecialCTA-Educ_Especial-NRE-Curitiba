const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbx4GLXpLjwtvqdgvoXjjcMKPypitU2fNo9V-b3ZLOfgDW5ixBtZ68vLTYs8VKZSTTVCqg/exec'; 

let todosDocumentos = [];
let documentosCategoriaAtual = [];
let categoriaAtual = '';

// Normaliza texto removendo acentos, convertendo para minúsculas
function normalizarTexto(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Sanea texto removendo hífens/travessões e espaços duplos para comparação flexível
function sanearTexto(str) {
  return normalizarTexto(str)
    .replace(/[-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

document.addEventListener('DOMContentLoaded', () => {
  carregarDocumentos();
});

async function carregarDocumentos() {
  exibirLoading(true);

  if (!SCRIPT_URL || SCRIPT_URL.includes('SEU_URL_DO_GOOGLE_APPS_SCRIPT')) {
    console.warn('URL do Apps Script não foi configurada no script.js');
    todosDocumentos = [];
    atualizarInterface();
    exibirLoading(false);
    return;
  }

  try {
    const response = await fetch(SCRIPT_URL);
    if (!response.ok) throw new Error('Erro ao buscar dados do servidor');
    
    const dados = await response.json();
    todosDocumentos = Array.isArray(dados) ? dados : (dados.documentos || []);
    atualizarInterface();
  } catch (erro) {
    console.error('Erro na conexão com o Drive:', erro);
    todosDocumentos = [];
    atualizarInterface();
  } finally {
    exibirLoading(false);
  }
}

function atualizarInterface() {
  atualizarEstatisticas();
  atualizarContadores();
  
  const dataEl = document.getElementById('ultima-atualizacao');
  if (dataEl) {
    dataEl.textContent = new Date().toLocaleDateString('pt-BR');
  }
}

function mostrarInicio() {
  document.getElementById('home-section').classList.remove('hidden');
  document.getElementById('documents-section').classList.add('hidden');
  atualizarMenuAtivo('inicio');
}

function abrirCategoria(nomeCategoria) {
  categoriaAtual = nomeCategoria;
  
  document.getElementById('home-section').classList.add('hidden');
  document.getElementById('documents-section').classList.remove('hidden');

  document.getElementById('page-breadcrumb').textContent = `EDUCAÇÃO ESPECIAL / ${nomeCategoria.toUpperCase()}`;
  document.getElementById('page-title').textContent = nomeCategoria;
  document.getElementById('page-description').textContent = `Documentos vinculados à categoria ${nomeCategoria}.`;

  const localSearch = document.getElementById('local-search');
  if (localSearch) localSearch.value = '';
  
  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) sortSelect.value = 'nome';

  atualizarMenuAtivo(nomeCategoria);

  const catSanada = sanearTexto(nomeCategoria);

  // Filtragem flexível que aceita variações de digitação na planilha
  documentosCategoriaAtual = todosDocumentos.filter(doc => {
    const docCatSanada = sanearTexto(doc.categoria);
    return docCatSanada === catSanada;
  });

  renderizarDocumentos(documentosCategoriaAtual, 'documents-list');
}

function renderizarDocumentos(lista, elementId) {
  const container = document.getElementById(elementId);
  if (!container) return;
  
  container.innerHTML = '';

  if (!lista || lista.length === 0) {
    container.innerHTML = '<p style="color: #64748b; padding: 20px 0; font-size: 14px;">Nenhum documento encontrado.</p>';
    return;
  }

  lista.forEach(doc => {
    const card = document.createElement('div');
    card.className = 'document-card';
    card.innerHTML = `
      <div class="file-icon">${obterIconeArquivo(doc.nome)}</div>
      <div class="file-info">
        <div class="file-name">${doc.nome}</div>
        <div class="file-meta">
          <span>${doc.categoria || 'Geral'}</span> • <span>${formatarData(doc.data)}</span>
        </div>
      </div>
      <a href="${doc.url || '#'}" target="_blank" rel="noopener noreferrer" class="open-button">Abrir</a>
    `;
    container.appendChild(card);
  });
}

function pesquisaLocal() {
  const termo = normalizarTexto(document.getElementById('local-search').value);
  
  const filtrados = documentosCategoriaAtual.filter(doc => 
    normalizarTexto(doc.nome).includes(termo)
  );

  renderizarDocumentos(filtrados, 'documents-list');
}

function ordenarDocumentos() {
  const tipo = document.getElementById('sort-select').value;
  let ordenados = [...documentosCategoriaAtual];

  if (tipo === 'nome') {
    ordenados.sort((a, b) => a.nome.localeCompare(b.nome));
  } else if (tipo === 'recente') {
    ordenados.sort((a, b) => new Date(b.data || 0) - new Date(a.data || 0));
  } else if (tipo === 'antigo') {
    ordenados.sort((a, b) => new Date(a.data || 0) - new Date(b.data || 0));
  }

  const termo = normalizarTexto(document.getElementById('local-search').value);
  if (termo) {
    ordenados = ordenados.filter(doc => normalizarTexto(doc.nome).includes(termo));
  }

  renderizarDocumentos(ordenados, 'documents-list');
}

function atualizarEstatisticas() {
  const totalDocs = document.getElementById('total-documentos');
  if (totalDocs) totalDocs.textContent = todosDocumentos.length;
  
  const totalCats = document.getElementById('total-categorias');
  if (totalCats) {
    const categoriasUnicas = new Set(todosDocumentos.map(d => sanearTexto(d.categoria)));
    totalCats.textContent = categoriasUnicas.size;
  }
}

function atualizarContadores() {
  const mapaCategorias = {
    'PAEE': ['count-PAEE', 'card-total-PAEE'],
    'PAC': ['count-PAC', 'card-total-PAC'],
    'AEE Integral': ['count-AEE-I', 'card-total-AEE Integral'],
    'SRM Multi': ['count-SRM-MULTI', 'card-total-SRM Multi'],
    'SRM AHSD': ['count-SRM-AHSD', 'card-total-SRM AHSD'],
    'CAEE DV': ['count-CAEE-DV', 'card-total-CAEE DV'],
    'SAREH Domiciliar': ['count-SAREH-DOMICILIAR', 'card-total-SAREH Domiciliar'],
    'SAREH Hospitalar': ['count-SAREH-HOSPITALAR', 'card-total-SAREH Hospitalar'],
    'TILS': ['count-TILS', 'card-total-TILS'],
    'Escolas Especializadas': ['count-EE', 'card-total-Escolas Especializadas'],
    'Escolas Especializadas - II Seminário': ['count-EE-SEMINARIO', 'card-total-Escolas Especializadas - II Seminário'],
    'Legislação': [null, 'card-total-Legislação'],
    'Formações': [null, 'card-total-Formações'],
    'Outros documentos': [null, 'card-total-Outros documentos']
  };

  Object.entries(mapaCategorias).forEach(([cat, ids]) => {
    const catSanada = sanearTexto(cat);
    
    // Contagem flexível ignorando diferenças de hífens/espaços
    const qtd = todosDocumentos.filter(d => {
      const docCatSanada = sanearTexto(d.categoria);
      return docCatSanada === catSanada;
    }).length;

    if (ids[0]) {
      const sidebarEl = document.getElementById(ids[0]);
      if (sidebarEl) sidebarEl.textContent = qtd;
    }
    if (ids[1]) {
      const cardEl = document.getElementById(ids[1]);
      if (cardEl) cardEl.textContent = `${qtd} docs`;
    }
  });
}

function atualizarMenuAtivo(secao) {
  document.querySelectorAll('.menu-item').forEach(el => {
    if (el.getAttribute('data-section') === secao) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });
}

function obterIconeArquivo(nome) {
  if (!nome) return '📄';
  const ext = nome.split('.').pop().toLowerCase();
  if (ext === 'pdf') return '📕';
  if (['doc', 'docx'].includes(ext)) return '📘';
  if (['xls', 'xlsx'].includes(ext)) return '📗';
  if (['ppt', 'pptx'].includes(ext)) return '📙';
  return '📄';
}

function formatarData(dataStr) {
  if (!dataStr) return 'Sem data';
  const partes = dataStr.split('-');
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return dataStr;
}

function exibirLoading(visivel) {
  const loading = document.getElementById('loading');
  if (loading) {
    if (visivel) loading.classList.remove('hidden');
    else loading.classList.add('hidden');
  }
}
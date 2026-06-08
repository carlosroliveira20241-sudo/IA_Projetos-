// =============================================================
//  Paleta de cores fechada por coordenação
// =============================================================

var PALETA = {
  'ACE':     { primaria: '#e8920a', secundaria: '#F3E5F5', texto: '#FFFFFF' },
  'CCE':     { primaria: '#e891a8', secundaria: '#E0F2F1', texto: '#FFFFFF' },
  'MNP':     { primaria: '#e05c6a', secundaria: '#FCE4EC', texto: '#FFFFFF' },
  'PRO':     { primaria: '#7c4dbc', secundaria: '#E3F2FD', texto: '#FFFFFF' },
  'QAB':     { primaria: '#3a9e5c', secundaria: '#FFF3E0', texto: '#FFFFFF' },
  'DEFAULT': { primaria: '#424242', secundaria: '#F5F5F5', texto: '#FFFFFF' }
};

// função que retorna a cor da paleta de cores da coordenação

function CorDaCoordenacao(coord){
  return PALETA[coord] || PALETA['DEFAULT'];
}

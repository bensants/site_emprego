// regras conferidas em dez/2026; revisar periodicamente (fonte: gov.br/nfse)

export const URL_EMISSOR_NACIONAL = 'https://www.nfse.gov.br/EmissorNacional';
export const URL_PORTAL_NFSE = 'https://www.gov.br/nfse/pt-br';

export const AVISO_FIXO_PLATAFORMA =
  'O Óbidos Conect não emite nem guarda notas fiscais; a emissão é feita no sistema do governo';

export const OPCOES_REGIME_TRIBUTARIO = [
  { value: '', label: 'Não informado' },
  { value: 'MEI', label: 'MEI (Microempreendedor Individual)' },
  { value: 'SIMPLES', label: 'Simples Nacional' },
  { value: 'OUTRO', label: 'Outro regime empresarial' },
  { value: 'SEM_CNPJ', label: 'Não possuo CNPJ (autônomo pessoa física)' },
];

export const ROTULOS_REGIME = {
  MEI: 'MEI',
  SIMPLES: 'Simples Nacional',
  OUTRO: 'Outro regime',
  SEM_CNPJ: 'Sem CNPJ',
};

/**
 * Retorna a orientação de destino para emissão de NFS-e conforme o regime tributário.
 * Função pura, sem dependência de React.
 * @param {string} regime
 * @returns {{ url: string | null, rotulo: string, aviso: string } | null}
 */
export function destinoNfse(regime) {
  if (regime === 'MEI' || regime === 'SIMPLES') {
    return {
      url: URL_EMISSOR_NACIONAL,
      rotulo: 'Acessar Emissor Nacional',
      aviso:
        'Emita sua NFS-e pelo Emissor Nacional (também disponível no aplicativo "NFS-e Mobile"). O acesso é feito com conta gov.br nível prata ou ouro, ou com certificado digital.',
    };
  }

  if (regime === 'OUTRO') {
    return {
      url: URL_PORTAL_NFSE,
      rotulo: 'Consultar Portal da NFS-e',
      aviso:
        'Dependendo do município e do enquadramento da empresa, pode existir emissor próprio da prefeitura. Confirme com seu contador antes de emitir.',
    };
  }

  if (regime === 'SEM_CNPJ') {
    return {
      url: null,
      rotulo: 'Sem emissão pelo Emissor Nacional',
      aviso:
        'Sem CNPJ, a emissão de nota fiscal avulsa ou documento equivalente depende da legislação do município. Consulte a Prefeitura de Óbidos para verificar as regras vigentes.',
    };
  }

  return null;
}

/**
 * Remove caracteres não numéricos de um CNPJ.
 * @param {string} valor
 * @returns {string}
 */
export function limparCnpj(valor) {
  if (typeof valor !== 'string') return '';
  return valor.replace(/\D/g, '').slice(0, 14);
}

/**
 * Formata uma string numérica para o padrão visual 00.000.000/0000-00.
 * @param {string} valor
 * @returns {string}
 */
export function formatarCnpj(valor) {
  const digitos = limparCnpj(valor);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 5) return `${digitos.slice(0, 2)}.${digitos.slice(2)}`;
  if (digitos.length <= 8) return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5)}`;
  if (digitos.length <= 12) {
    return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8)}`;
  }
  return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8, 12)}-${digitos.slice(12, 14)}`;
}

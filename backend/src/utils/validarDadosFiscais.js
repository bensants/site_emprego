import { normalizarCnpj, validarCnpj } from './validarCnpj.js';

export const REGIMES_TRIBUTARIOS = ['MEI', 'SIMPLES', 'OUTRO', 'SEM_CNPJ'];

/**
 * Valida a consistência entre regime tributário e CNPJ.
 * @param {{ cnpj?: string, regimeTributario?: string }} dados
 * @returns {{ valido: boolean, mensagem: string }}
 */
export const validarDadosFiscais = ({ cnpj, regimeTributario } = {}) => {
  const cnpjNormalizado = normalizarCnpj(cnpj ?? '');
  const regime = typeof regimeTributario === 'string' ? regimeTributario.trim() : regimeTributario;

  if (regime === undefined || regime === null || regime === '') {
    if (cnpjNormalizado.length > 0) {
      return {
        valido: false,
        mensagem: 'Informe o regime tributário antes de cadastrar o CNPJ.',
      };
    }
    return { valido: true, mensagem: '' };
  }

  if (typeof regime !== 'string' || !REGIMES_TRIBUTARIOS.includes(regime)) {
    return {
      valido: false,
      mensagem: 'Regime tributário inválido. Valores permitidos: MEI, SIMPLES, OUTRO ou SEM_CNPJ.',
    };
  }

  if (regime === 'SEM_CNPJ') {
    if (cnpjNormalizado.length > 0 || (typeof cnpj === 'string' && cnpj.trim().length > 0)) {
      return {
        valido: false,
        mensagem: 'Para o regime SEM_CNPJ, o campo CNPJ deve ficar vazio.',
      };
    }
    return { valido: true, mensagem: '' };
  }

  if (!cnpjNormalizado) {
    return {
      valido: false,
      mensagem: 'CNPJ é obrigatório para o regime tributário selecionado.',
    };
  }

  if (!validarCnpj(cnpjNormalizado)) {
    return {
      valido: false,
      mensagem: 'CNPJ inválido. Informe um número com 14 dígitos válidos.',
    };
  }

  return { valido: true, mensagem: '' };
};

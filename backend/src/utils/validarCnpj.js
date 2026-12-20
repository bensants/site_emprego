/**
 * Remove caracteres não numéricos de um CNPJ.
 * @param {string} valor
 * @returns {string}
 */
export const normalizarCnpj = (valor) => {
  if (typeof valor !== 'string') return '';
  return valor.replace(/\D/g, '');
};

const calcularDigitoVerificador = (digitosBase, pesos) => {
  let soma = 0;
  for (let i = 0; i < pesos.length; i += 1) {
    soma += Number(digitosBase[i]) * pesos[i];
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
};

const PESOS_DV1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_DV2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/**
 * Valida um CNPJ (com ou sem máscara) verificando tamanho,
 * sequências repetidas e os dois dígitos verificadores.
 * @param {string} cnpj
 * @returns {boolean}
 */
export const validarCnpj = (cnpj) => {
  const digitos = normalizarCnpj(cnpj);

  if (digitos.length !== 14) {
    return false;
  }

  if (/^(\d)\1{13}$/.test(digitos)) {
    return false;
  }

  const dv1 = calcularDigitoVerificador(digitos.slice(0, 12), PESOS_DV1);
  if (Number(digitos[12]) !== dv1) {
    return false;
  }

  const dv2 = calcularDigitoVerificador(digitos.slice(0, 13), PESOS_DV2);
  return Number(digitos[13]) === dv2;
};

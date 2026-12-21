const DATA_URL_IMAGEM_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const TAMANHO_MAXIMO_CARACTERES = 200 * 1024;

/**
 * Valida a foto de perfil enviada como string vazia (remoção) ou Data URL base64 segura.
 * Bloqueia SVG e URLs externas arbitrárias.
 * @param {string} valor
 * @returns {{ valido: boolean, mensagem: string }}
 */
export const validarFotoPerfil = (valor) => {
  if (valor === undefined || valor === null || valor === '') {
    return { valido: true, mensagem: '' };
  }

  if (typeof valor !== 'string') {
    return { valido: false, mensagem: 'A foto de perfil deve ser enviada em formato válido.' };
  }

  if (valor.length > TAMANHO_MAXIMO_CARACTERES) {
    return {
      valido: false,
      mensagem: 'A imagem é muito grande. Escolha uma foto menor.',
    };
  }

  if (!DATA_URL_IMAGEM_REGEX.test(valor)) {
    return {
      valido: false,
      mensagem: 'Formato de imagem inválido. Use JPEG, PNG ou WebP.',
    };
  }

  return { valido: true, mensagem: '' };
};

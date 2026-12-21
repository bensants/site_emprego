const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANHO_MAX_ENTRADA_BYTES = 5 * 1024 * 1024; // 5 MB
const LADO_MAXIMO_PX = 256;
const QUALIDADE_JPEG = 0.82;

const lerComoDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });

const carregarImagem = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Arquivo de imagem inválido ou corrompido.'));
    img.src = src;
  });

/**
 * Valida, redimensiona (máx. 256px) e comprime uma imagem para foto de perfil.
 * @param {File} file
 * @returns {Promise<string>} Data URL JPEG compacta
 */
export async function processarImagemPerfil(file) {
  if (!file) {
    throw new Error('Nenhum arquivo selecionado.');
  }

  if (!TIPOS_PERMITIDOS.includes(file.type)) {
    throw new Error('Formato não suportado. Escolha uma imagem JPEG, PNG ou WebP.');
  }

  if (file.size > TAMANHO_MAX_ENTRADA_BYTES) {
    throw new Error('A imagem deve ter no máximo 5 MB.');
  }

  const dataUrlOriginal = await lerComoDataUrl(file);
  const img = await carregarImagem(dataUrlOriginal);

  const maiorLado = Math.max(img.width, img.height);
  const escala = maiorLado > LADO_MAXIMO_PX ? LADO_MAXIMO_PX / maiorLado : 1;
  const largura = Math.max(1, Math.round(img.width * escala));
  const altura = Math.max(1, Math.round(img.height * escala));

  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível processar a imagem neste navegador.');
  }

  ctx.drawImage(img, 0, 0, largura, altura);
  return canvas.toDataURL('image/jpeg', QUALIDADE_JPEG);
}

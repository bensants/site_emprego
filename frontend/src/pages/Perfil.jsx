// frontend/src/pages/Perfil.jsx
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Phone,
  Briefcase,
  MapPin,
  Save,
  CheckCircle2,
  ShieldCheck,
  Eye,
  EyeOff,
  Store,
  AlertCircle,
  FileText,
  Trash2,
  Receipt,
  Camera
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/api/api';
import { OPCOES_REGIME_TRIBUTARIO, formatarCnpj, limparCnpj } from '@/config/nfse';
import { processarImagemPerfil } from '@/lib/imagemPerfil';

// Taxonomia de Categorias oficiais de Óbidos/PA
const CATEGORIAS_OFICIAIS = [
  'Obras, Reformas e Manutenção Residencial',
  'Reparos Técnicos e Instalações Mecânicas',
  'Estética, Cuidados Pessoais e Beleza',
  'Fretes, Mudanças e Transporte Municipal',
  'Tecnologia da Informação e Serviços Digitais',
  'Outros Serviços e Ofícios Manuais'
];

// Principais Bairros de Óbidos para indexação regional
const BAIRROS_OBIDOS = [
  'Centro',
  'Santa Terezinha',
  'São Francisco',
  'Fátima',
  'Cidade Nova',
  'Laguinho',
  'Vila União',
  'Zona Rural / Comunidades'
];

export default function Perfil() {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuth();

  const [formData, setFormData] = useState({
    nome: '',
    telefone: '',
    nomeComercial: '',
    profissao: '',
    categoria: CATEGORIAS_OFICIAIS[0],
    bairro: 'Centro',
    bio: '',
    fotoPerfil: '',
    visivelNoCatalogo: true,
    regimeTributario: '',
    cnpj: '',
  });

  const inputFotoRef = useRef(null);
  const [salvando, setSalvando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState(false);
  const [erro, setErro] = useState('');
  const [modalExcluirAberto, setModalExcluirAberto] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState('');

  // Sincroniza os dados do usuário autenticado no formulário
  useEffect(() => {
    if (user) {
      setFormData({
        nome: user.nome || '',
        telefone: user.telefone || '',
        nomeComercial: user.nomeComercial || '',
        profissao: user.profissao || '',
        categoria: user.categoria || CATEGORIAS_OFICIAIS[0],
        bairro: user.bairro || 'Centro',
        bio: user.bio || '',
        fotoPerfil: user.fotoPerfil || '',
        visivelNoCatalogo: user.visivelNoCatalogo !== undefined ? user.visivelNoCatalogo : true,
        regimeTributario: user.regimeTributario || '',
        cnpj: formatarCnpj(user.cnpj || ''),
      });
    }
  }, [user]);

  const handleSelecionarFoto = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;

    setErro('');
    setMensagemSucesso(false);
    try {
      const dataUrl = await processarImagemPerfil(arquivo);
      setFormData((prev) => ({ ...prev, fotoPerfil: dataUrl }));
    } catch (err) {
      setErro(err?.message || 'Não foi possível carregar a foto.');
    }
  };

  const handleRemoverFoto = () => {
    setFormData((prev) => ({ ...prev, fotoPerfil: '' }));
    setMensagemSucesso(false);
    setErro('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'cnpj') {
      setFormData((prev) => ({ ...prev, cnpj: formatarCnpj(value) }));
    } else if (name === 'regimeTributario') {
      setFormData((prev) => ({
        ...prev,
        regimeTributario: value,
        cnpj: value === 'SEM_CNPJ' ? '' : prev.cnpj,
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    setMensagemSucesso(false);
    setErro('');
  };

  const handleToggleVisibilidade = () => {
    setFormData((prev) => ({ ...prev, visivelNoCatalogo: !prev.visivelNoCatalogo }));
    setMensagemSucesso(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSalvando(true);
    setErro('');
    setMensagemSucesso(false);

    try {
      const payload = {
        ...formData,
        cnpj: formData.regimeTributario === 'SEM_CNPJ' ? '' : limparCnpj(formData.cnpj),
      };
      const response = await authApi.updateMe(payload);
      if (response?.user) {
        updateUser(response.user);
      }
      setMensagemSucesso(true);
      setTimeout(() => setMensagemSucesso(false), 4000);
    } catch (err) {
      console.error('Erro ao atualizar dados:', err);
      setErro(err?.response?.data?.message || 'Falha ao salvar as alterações. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  const handleExcluirConta = async () => {
    setExcluindo(true);
    setErroExclusao('');
    try {
      await authApi.deleteMe();
      setModalExcluirAberto(false);
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      console.error('Erro ao excluir conta:', err);
      setErroExclusao(err?.response?.data?.message || 'Não foi possível excluir a conta. Tente novamente.');
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Cabeçalho do Painel */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Painel do Prestador (MEI / Autônomo)
        </h1>
        <p className="text-sm sm:text-base text-slate-500 mt-1">
          Gerencie sua vitrine de serviços, canais de contato e sua visibilidade no município de Óbidos.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* BLOCO 1: INTERRUPTOR DE VISIBILIDADE LGPD (RF-05) */}
        <Card className="border-emerald-200 bg-emerald-50/40 rounded-2xl overflow-hidden shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base sm:text-lg text-slate-900 font-bold flex items-center gap-2">
                    {formData.visivelNoCatalogo ? (
                      <Eye className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <EyeOff className="w-5 h-5 text-amber-600" />
                    )}
                    Disponibilidade no Catálogo de Óbidos
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className={
                      formData.visivelNoCatalogo
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold'
                        : 'bg-amber-100 text-amber-800 border-amber-300 font-semibold'
                    }
                  >
                    {formData.visivelNoCatalogo ? 'Perfil Ativo na Busca' : 'Perfil Oculto'}
                  </Badge>
                </div>
                <CardDescription className="text-xs sm:text-sm text-slate-600">
                  Exercício da autodeterminação informativa (Art. 18 da LGPD). Desative caso sua agenda esteja lotada ou durante viagens.
                </CardDescription>
              </div>

              <Button
                type="button"
                onClick={handleToggleVisibilidade}
                variant={formData.visivelNoCatalogo ? 'default' : 'outline'}
                className={
                  formData.visivelNoCatalogo
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm text-xs sm:text-sm'
                    : 'border-amber-500 text-amber-800 hover:bg-amber-50 rounded-xl text-xs sm:text-sm'
                }
              >
                {formData.visivelNoCatalogo ? 'Pausar Exibição Pública' : 'Ativar Exibição Pública'}
              </Button>
            </div>
          </CardHeader>
        </Card>

        {/* BLOCO 2: DADOS DA VITRINE COMERCIAL (RF-02) */}
        <Card className="border-slate-200 rounded-2xl bg-white shadow-sm">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Store className="w-5 h-5 text-emerald-600" />
              Informações Comerciais da Vitrine
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-slate-500">
              Esses dados serão apresentados aos contratantes nos resultados de busca.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6 space-y-4">
            {/* Foto de Perfil */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                {formData.fotoPerfil ? (
                  <img
                    src={formData.fotoPerfil}
                    alt={`Foto de perfil de ${formData.nome || 'usuário'}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-slate-400" />
                )}
              </div>

              <div className="space-y-2 flex-1 min-w-0">
                <div>
                  <p className="text-sm font-bold text-slate-900">Foto de Perfil</p>
                  <p className="text-xs text-slate-500">
                    Escolha uma imagem JPEG, PNG ou WebP (até 5 MB). Ela será ajustada automaticamente.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={inputFotoRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelecionarFoto}
                    className="hidden"
                    aria-label="Escolher foto de perfil"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => inputFotoRef.current?.click()}
                    className="rounded-xl gap-1.5 border-slate-200 text-slate-700"
                  >
                    <Camera className="w-4 h-4 text-emerald-600" />
                    {formData.fotoPerfil ? 'Alterar foto' : 'Escolher foto'}
                  </Button>

                  {formData.fotoPerfil && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoverFoto}
                      className="rounded-xl gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remover foto
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Nome Civil do Responsável
                </label>
                <Input
                  type="text"
                  name="nome"
                  value={formData.nome}
                  onChange={handleChange}
                  required
                  placeholder="Seu nome completo"
                  className="rounded-xl border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-slate-400" />
                  Nome Comercial / Nome Fantasia (MEI)
                </label>
                <Input
                  type="text"
                  name="nomeComercial"
                  value={formData.nomeComercial}
                  onChange={handleChange}
                  placeholder="Ex: Silva Instalações Elétricas"
                  className="rounded-xl border-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  WhatsApp Comercial (com DDD)
                </label>
                <Input
                  type="text"
                  name="telefone"
                  value={formData.telefone}
                  onChange={handleChange}
                  placeholder="Ex: 93991234567"
                  required
                  className="rounded-xl border-slate-200"
                />
                <span className="text-[11px] text-slate-400">Utilizado no acionamento direto do botão da vitrine.</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  Ofício Principal / Ocupação
                </label>
                <Input
                  type="text"
                  name="profissao"
                  value={formData.profissao}
                  onChange={handleChange}
                  placeholder="Ex: Eletricista Predial, Marceneiro, Técnica de Ar Split"
                  className="rounded-xl border-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  Categoria de Enquadramento no Sistema
                </label>
                <select
                  name="categoria"
                  value={formData.categoria}
                  onChange={handleChange}
                  className="w-full h-10 px-3 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                >
                  {CATEGORIAS_OFICIAIS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  Bairro Base de Atendimento (Óbidos/PA)
                </label>
                <select
                  name="bairro"
                  value={formData.bairro}
                  onChange={handleChange}
                  className="w-full h-10 px-3 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                >
                  {BAIRROS_OBIDOS.map((b) => (
                    <option key={b} value={b}>
                      Bairro {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                Descrição dos Serviços e Habilidades Comerciais (Vitrine)
              </label>
              <Textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={4}
                placeholder="Descreva sua experiência, tipos de reparos realizados, ferramentas que possui e facilidades de atendimento..."
                className="rounded-xl border-slate-200 text-xs sm:text-sm"
              />
            </div>

            {/* Dados Fiscais Privados (NFS-e) */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Receipt className="w-4 h-4 text-emerald-600" />
                    Dados Fiscais (Orientação de NFS-e)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Uso exclusivo para orientar onde emitir suas notas fiscais. Nunca exibido ao público.
                  </p>
                </div>
                <Link
                  to="/perfil/nota-fiscal"
                  className="inline-flex items-center justify-center h-10 w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-2 text-sm font-medium px-6 shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 active:scale-[0.98]"
                >
                  <Receipt className="w-4 h-4" />
                  Nota fiscal (NFS-e)
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="regimeTributario"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Regime Tributário
                  </label>
                  <select
                    id="regimeTributario"
                    name="regimeTributario"
                    value={formData.regimeTributario}
                    onChange={handleChange}
                    className="w-full h-10 px-3 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                  >
                    {OPCOES_REGIME_TRIBUTARIO.map((op) => (
                      <option key={op.value || 'vazio'} value={op.value}>
                        {op.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="cnpj"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    CNPJ (somente para uso próprio)
                  </label>
                  <Input
                    id="cnpj"
                    type="text"
                    name="cnpj"
                    inputMode="numeric"
                    maxLength={18}
                    value={formData.cnpj}
                    onChange={handleChange}
                    disabled={formData.regimeTributario === 'SEM_CNPJ'}
                    placeholder="00.000.000/0000-00"
                    className="rounded-xl border-slate-200 disabled:bg-slate-100"
                  />
                </div>
              </div>
            </div>
          </CardContent>

          {/* BLOCO 3: SALVAGUARDA DE MINIMIZAÇÃO LGPD (RNF-01) */}
          <div className="mx-6 mb-6 p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800">Garantia de Privacidade e Minimização de Dados (LGPD)</p>
              <p>
                Seus registros civis particulares (CPF, endereço domiciliar e credenciais bancárias) estão segregados com segurança no banco de dados e nunca são expostos em nenhuma tela pública de consulta.
              </p>
            </div>
          </div>

          <CardFooter className="border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4">
            <div className="flex items-center gap-2 text-xs">
              {mensagemSucesso && (
                <span className="flex items-center gap-1.5 text-emerald-600 font-semibold animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4" />
                  Perfil atualizado com sucesso!
                </span>
              )}
              {erro && (
                <span className="flex items-center gap-1.5 text-red-600 font-semibold animate-in fade-in">
                  <AlertCircle className="w-4 h-4" />
                  {erro}
                </span>
              )}
            </div>

            <Button
              type="submit"
              disabled={salvando}
              className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-2 font-medium px-6 shadow-sm"
            >
              <Save className="w-4 h-4" />
              {salvando ? 'Gravando Alterações...' : 'Salvar Alterações'}
            </Button>
          </CardFooter>
        </Card>
      </form>

      {/* BLOCO 4: EXCLUSÃO DEFINITIVA DE CONTA (ART. 18 LGPD) */}
      <Card className="border-red-200 bg-red-50/40 rounded-2xl overflow-hidden shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <CardTitle className="text-base sm:text-lg text-red-900 font-bold flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-red-600" />
                Excluir Conta e Dados Pessoais (Art. 18 da LGPD)
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-red-800/80">
                Remove permanentemente seu cadastro do catálogo e todas as demandas publicadas por você. Essa ação não pode ser desfeita.
              </CardDescription>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setErroExclusao('');
                setModalExcluirAberto(true);
              }}
              className="border-red-300 text-red-700 hover:bg-red-100 rounded-xl gap-2 text-xs sm:text-sm shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              Excluir Minha Conta
            </Button>
          </div>
        </CardHeader>
      </Card>

      <Dialog open={modalExcluirAberto} onOpenChange={setModalExcluirAberto}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-red-700 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Confirmar exclusão da conta
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-slate-600">
              Tem certeza de que deseja excluir definitivamente sua conta e todas as oportunidades associadas? Esta operação é irreversível conforme o Art. 18 da LGPD.
            </DialogDescription>
          </DialogHeader>

          {erroExclusao && (
            <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{erroExclusao}</span>
            </div>
          )}

          <DialogFooter className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={excluindo}
              onClick={() => setModalExcluirAberto(false)}
              className="w-full sm:w-auto rounded-xl text-xs sm:text-sm"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={excluindo}
              onClick={handleExcluirConta}
              className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs sm:text-sm shadow-sm"
            >
              {excluindo ? 'Excluindo...' : 'Sim, excluir definitivamente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

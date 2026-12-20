import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  FileCheck2,
  Info,
  ListChecks,
  ShieldAlert,
  UserCog,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { AVISO_FIXO_PLATAFORMA, ROTULOS_REGIME, destinoNfse } from '@/config/nfse';

const PASSOS_EMISSAO = [
  {
    numero: '1',
    titulo: 'Prepare seu acesso gov.br',
    descricao: 'Tenha em mãos sua conta gov.br (nível prata ou ouro) ou certificado digital válido.',
  },
  {
    numero: '2',
    titulo: 'Abra o portal oficial',
    descricao: 'Acesse o Emissor Nacional (ou o portal indicado para seu regime tributário).',
  },
  {
    numero: '3',
    titulo: 'Preencha e emita a NFS-e',
    descricao: 'Informe os dados do tomador do serviço, a descrição e o valor para gerar a nota.',
  },
];

export default function NotaFiscal() {
  const { user } = useAuth();
  const regime = user?.regimeTributario || '';
  const destino = destinoNfse(regime);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="space-y-2">
        <Link
          to="/perfil"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 rounded-lg px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao Painel do Prestador
        </Link>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Orientação de NFS-e
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Veja onde emitir sua Nota Fiscal de Serviço Eletrônica de acordo com o regime tributário cadastrado no seu perfil.
        </p>
      </div>

      {/* Aviso fixo de escopo da plataforma */}
      <Card className="border-amber-200 bg-amber-50/70 rounded-2xl shadow-sm">
        <CardContent className="pt-5 pb-5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-medium text-amber-950 leading-relaxed">
            {AVISO_FIXO_PLATAFORMA}.
          </p>
        </CardContent>
      </Card>

      {!destino ? (
        <Card className="border-slate-200 bg-white rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserCog className="w-5 h-5 text-emerald-600" />
              Regime tributário não informado
            </CardTitle>
            <CardDescription className="text-sm text-slate-600">
              Para exibir a orientação correta de emissão de NFS-e, informe seu regime tributário (e CNPJ, quando aplicável) no seu perfil.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/perfil" className="inline-block w-full sm:w-auto">
              <Button className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-2">
                <UserCog className="w-4 h-4" />
                Completar dados fiscais no perfil
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-emerald-200 bg-white rounded-2xl shadow-sm">
            <CardHeader className="border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-emerald-600" />
                  Destino recomendado para emissão
                </CardTitle>
                <Badge variant="success" className="text-xs font-semibold">
                  Regime: {ROTULOS_REGIME[regime] || regime}
                </Badge>
              </div>
              <CardDescription className="text-xs sm:text-sm text-slate-600">
                Orientação baseada no regime tributário informado no seu cadastro privado.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-5 space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <Info className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-slate-700 leading-relaxed">{destino.aviso}</p>
              </div>

              {destino.url ? (
                <div className="pt-1">
                  <a
                    href={destino.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm px-5 py-3 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                  >
                    <span className="break-words text-center">
                      {destino.rotulo} (abre em nova aba)
                    </span>
                    <span className="sr-only"> (abre em nova aba)</span>
                    <ExternalLink className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <p className="text-xs font-medium text-slate-600">
                  {destino.rotulo}: não há link de emissor nacional aplicável para prestadores sem CNPJ.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <ListChecks className="w-5 h-5 text-emerald-600" />
                Passo a passo resumido
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500">
                Checklist rápido antes de acessar o sistema governamental.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {PASSOS_EMISSAO.map((passo) => (
                  <li
                    key={passo.numero}
                    className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-bold">
                      {passo.numero}
                    </span>
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{passo.titulo}</p>
                      <p className="text-xs sm:text-sm text-slate-600">{passo.descricao}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

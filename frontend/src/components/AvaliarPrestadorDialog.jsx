import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Star } from 'lucide-react';
import { prestadoresApi } from '@/api/api';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const NOTAS = [1, 2, 3, 4, 5];

export default function AvaliarPrestadorDialog({ prestador, aberto, onOpenChange, onAvaliado }) {
  const queryClient = useQueryClient();
  const [notaSelecionada, setNotaSelecionada] = useState(0);
  const [notaHover, setNotaHover] = useState(0);

  useEffect(() => {
    if (aberto) {
      setNotaSelecionada(0);
      setNotaHover(0);
    }
  }, [aberto, prestador?._id]);

  const avaliarMutation = useMutation({
    mutationFn: ({ id, nota }) => prestadoresApi.avaliar(id, nota),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['prestadores'] });
      onOpenChange(false);
      onAvaliado?.(data?.message || 'Avaliação registrada com sucesso!');
    },
  });

  const notaAtiva = notaHover || notaSelecionada;
  const erroMsg = avaliarMutation.error?.response?.data?.message || 'Não foi possível enviar sua avaliação.';

  const handleConfirmar = () => {
    if (!prestador?._id || notaSelecionada < 1) return;
    avaliarMutation.mutate({ id: prestador._id, nota: notaSelecionada });
  };

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl bg-white p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-900">
            Avaliar {prestador?.nomeComercial || prestador?.nome}
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-slate-600">
            Selecione de 1 a 5 estrelas para avaliar o atendimento prestado.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 flex flex-col items-center gap-3">
          <div
            className="flex items-center gap-2"
            role="radiogroup"
            aria-label="Nota de 1 a 5 estrelas"
            onMouseLeave={() => setNotaHover(0)}
          >
            {NOTAS.map((valor) => {
              const preenchida = valor <= notaAtiva;
              return (
                <button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={notaSelecionada === valor}
                  aria-label={`${valor} ${valor === 1 ? 'estrela' : 'estrelas'}`}
                  onMouseEnter={() => setNotaHover(valor)}
                  onClick={() => setNotaSelecionada(valor)}
                  className="p-1.5 rounded-xl transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      preenchida ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <p className="text-xs font-medium text-slate-500 min-h-[1rem]">
            {notaAtiva > 0
              ? `${notaAtiva} ${notaAtiva === 1 ? 'estrela selecionada' : 'estrelas selecionadas'}`
              : 'Toque nas estrelas para escolher sua nota'}
          </p>

          {avaliarMutation.isError && (
            <div className="w-full p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{erroMsg}</span>
            </div>
          )}
        </div>

        <DialogFooter className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={avaliarMutation.isPending}
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto rounded-xl text-xs sm:text-sm"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={notaSelecionada < 1 || avaliarMutation.isPending}
            onClick={handleConfirmar}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm shadow-sm"
          >
            {avaliarMutation.isPending ? 'Enviando...' : 'Enviar Avaliação'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

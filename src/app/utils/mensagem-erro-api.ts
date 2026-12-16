import { HttpErrorResponse } from '@angular/common/http';

export function mensagemErroApi(erro: HttpErrorResponse): string {
  if (erro.status === 0) {
    return 'Não foi possível conectar com a API.';
  }

  const mensagem: string = erro.error?.userMessage ?? 'Ocorreu um erro ao executar a operação.';
  const detalhes: string[] = erro.error?.details ?? [];

  return detalhes.length > 0 ? `${mensagem} ${detalhes.join(' ')}` : mensagem;
}

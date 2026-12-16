export type StatusReserva = 'AGENDADA' | 'CANCELADA';

export interface Reserva {
  id: number;
  idPet: number;
  nomePet: string;
  dataCadastro: string;
  dataEntrada: string;
  dataSaida: string;
  incluiBanho: boolean;
  status: StatusReserva;
  quantidadeDiarias: number;
  valorDiaria: number;
  valorTotal: number;
  valorMulta: number;
}

export interface ReservaRequest {
  idPet: number;
  dataEntrada: string;
  dataSaida: string;
  incluiBanho: boolean;
}
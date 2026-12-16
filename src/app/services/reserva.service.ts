import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Reserva, ReservaRequest, StatusReserva } from '../models/reserva';
import { dataDaApi, dataParaApi } from '../utils/datas-api';

@Injectable({
  providedIn: 'root'
})
export class ReservaService {
  private readonly url = 'http://localhost:8080/api/reservas';

  constructor(private http: HttpClient) { }

  listarReservas(status: StatusReserva | null): Observable<Reserva[]> {
    const url = status ? `${this.url}?status=${status}` : this.url;

    return this.http.get<Reserva[]>(url)
      .pipe(map((reservas) => reservas.map((reserva) => this.converterDaApi(reserva))));
  }

  cadastrarReserva(reserva: ReservaRequest): Observable<Reserva> {
    return this.http.post<Reserva>(this.url, this.converterParaApi(reserva))
      .pipe(map((reservaSalva) => this.converterDaApi(reservaSalva)));
  }

  editarReserva(id: number, reserva: ReservaRequest): Observable<Reserva> {
    return this.http.put<Reserva>(`${this.url}/${id}`, this.converterParaApi(reserva))
      .pipe(map((reservaSalva) => this.converterDaApi(reservaSalva)));
  }

  cancelarReserva(id: number): Observable<Reserva> {
    return this.http.patch<Reserva>(`${this.url}/${id}/cancelar`, null)
      .pipe(map((reservaCancelada) => this.converterDaApi(reservaCancelada)));
  }

  private converterParaApi(reserva: ReservaRequest): ReservaRequest {
    return {
      ...reserva,
      dataEntrada: dataParaApi(reserva.dataEntrada),
      dataSaida: dataParaApi(reserva.dataSaida)
    };
  }

  private converterDaApi(reserva: Reserva): Reserva {
    return {
      ...reserva,
      dataCadastro: dataDaApi(reserva.dataCadastro),
      dataEntrada: dataDaApi(reserva.dataEntrada),
      dataSaida: dataDaApi(reserva.dataSaida)
    };
  }
}

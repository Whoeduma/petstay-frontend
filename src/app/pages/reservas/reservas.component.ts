import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Pet } from '../../models/pet';
import { Reserva, ReservaRequest, StatusReserva } from '../../models/reserva';
import { PetService } from '../../services/pet.service';
import { ReservaService } from '../../services/reserva.service';
import { descreverEspecie } from '../../utils/descrever-especie';
import { mensagemErroApi } from '../../utils/mensagem-erro-api';
import { periodoReservaValidator } from '../../utils/periodo-reserva.validator';
import { textoParaData } from '../../utils/texto-para-data';

@Component({
  selector: 'app-reservas',
  templateUrl: './reservas.component.html',
  styleUrl: './reservas.component.scss'
})
export class ReservasComponent implements OnInit {
  public readonly valorBanho = 40;

  public listaPets: Pet[] = [];
  public listaReservas: Reserva[] = [];
  public opcoesPet: { label: string; value: number }[] = [];
  public filtroStatus: StatusReserva | null = null;
  public reservaEmEdicao: Reserva | null = null;
  public idReservaConfirmandoCancelamento: number | null = null;
  public tentouSalvar = false;

  public opcoesFiltro: { label: string; value: StatusReserva | null }[] = [
    { label: 'Todas', value: null },
    { label: 'Agendadas', value: 'AGENDADA' },
    { label: 'Canceladas', value: 'CANCELADA' }
  ];

  public formReserva = new FormGroup({
    idPet: new FormControl<number | null>(null, Validators.required),
    dataEntrada: new FormControl<Date | null>(null, Validators.required),
    dataSaida: new FormControl<Date | null>(null, Validators.required),
    incluiBanho: new FormControl(false)
  }, { validators: periodoReservaValidator });

  constructor(
    private petService: PetService,
    private reservaService: ReservaService,
    private toastr: ToastrService,
    private datePipe: DatePipe,
    private currencyPipe: CurrencyPipe
  ) { }

  ngOnInit(): void {
    this.carregarPets();
    this.carregarReservas();
  }

  carregarPets(): void {
    this.petService.listarPets().subscribe({
      next: (pets) => {
        this.listaPets = pets;
        this.opcoesPet = this.listaPets.map((pet) => ({
          label: `${pet.nome} (${descreverEspecie(pet)}, vacina até ${this.formatarData(pet.validadeVacina)})`,
          value: pet.id
        }));
      },
      error: (erro: HttpErrorResponse) => this.mostrarErro(erro)
    });
  }

  carregarReservas(): void {
    this.reservaService.listarReservas(this.filtroStatus).subscribe({
      next: (reservas) => this.listaReservas = reservas,
      error: (erro: HttpErrorResponse) => this.mostrarErro(erro)
    });
  }

  filtrarPorStatus(status: StatusReserva | null): void {
    this.filtroStatus = status;
    this.carregarReservas();
  }

  campoInvalido(nomeCampo: string): boolean {
    const campo = this.formReserva.get(nomeCampo);
    return !!campo && campo.invalid && (campo.touched || this.tentouSalvar);
  }

  saidaAntesDaEntrada(): boolean {
    const dataSaida = this.formReserva.controls.dataSaida;
    return this.formReserva.hasError('saidaAntesDaEntrada') && (dataSaida.touched || this.tentouSalvar);
  }

  salvarReserva(): void {
    this.tentouSalvar = true;

    if (this.formReserva.invalid) {
      this.toastr.error('Verifique os campos marcados.', 'Erro');
      return;
    }

    const valores = this.formReserva.getRawValue();
    const reserva: ReservaRequest = {
      idPet: valores.idPet!,
      dataEntrada: this.converterParaTexto(valores.dataEntrada!),
      dataSaida: this.converterParaTexto(valores.dataSaida!),
      incluiBanho: !!valores.incluiBanho
    };

    if (this.reservaEmEdicao) {
      this.reservaService.editarReserva(this.reservaEmEdicao.id, reserva).subscribe({
        next: (reservaSalva) =>
          this.concluirSalvamento(`Reserva atualizada. Valor: ${this.formatarValor(reservaSalva.valorTotal)}.`),
        error: (erro: HttpErrorResponse) => this.mostrarErro(erro)
      });
    } else {
      this.reservaService.cadastrarReserva(reserva).subscribe({
        next: (reservaSalva) =>
          this.concluirSalvamento(`Reserva cadastrada. Valor: ${this.formatarValor(reservaSalva.valorTotal)}.`),
        error: (erro: HttpErrorResponse) => this.mostrarErro(erro)
      });
    }
  }

  editarReserva(reserva: Reserva): void {
    if (reserva.status !== 'AGENDADA') {
      this.toastr.error('Só reservas agendadas podem ser editadas.', 'Erro');
      return;
    }

    this.reservaEmEdicao = reserva;
    this.formReserva.patchValue({
      idPet: reserva.idPet,
      dataEntrada: textoParaData(reserva.dataEntrada),
      dataSaida: textoParaData(reserva.dataSaida),
      incluiBanho: reserva.incluiBanho
    });
    this.tentouSalvar = false;
  }

  cancelarReserva(reserva: Reserva): void {
    if (reserva.status !== 'AGENDADA') {
      this.toastr.error('Só reservas agendadas podem ser canceladas.', 'Erro');
      return;
    }

    this.idReservaConfirmandoCancelamento = reserva.id;
  }

  confirmarCancelamento(reserva: Reserva): void {
    this.reservaService.cancelarReserva(reserva.id).subscribe({
      next: (reservaCancelada) => {
        this.idReservaConfirmandoCancelamento = null;

        if (this.reservaEmEdicao?.id === reserva.id) {
          this.limparFormulario();
        }

        this.carregarReservas();
        this.toastr.success(`Reserva cancelada. Multa: ${this.formatarValor(reservaCancelada.valorMulta)}.`, 'Sucesso');
      },
      error: (erro: HttpErrorResponse) => {
        this.idReservaConfirmandoCancelamento = null;
        this.mostrarErro(erro);
      }
    });
  }

  desistirDoCancelamento(): void {
    this.idReservaConfirmandoCancelamento = null;
  }

  limparFormulario(): void {
    this.formReserva.reset({ idPet: null, dataEntrada: null, dataSaida: null, incluiBanho: false });
    this.reservaEmEdicao = null;
    this.tentouSalvar = false;
  }

  nomeDoPet(reserva: Reserva): string {
    const pet = this.listaPets.find((petSalvo) => petSalvo.id === reserva.idPet);
    return pet ? pet.nome : reserva.nomePet;
  }

  especieDoPet(reserva: Reserva): string {
    const pet = this.listaPets.find((petSalvo) => petSalvo.id === reserva.idPet);
    return pet ? descreverEspecie(pet) : '';
  }

  descreverEstadia(reserva: Reserva): string {
    const diarias = reserva.quantidadeDiarias === 1 ? 'diária' : 'diárias';
    const banho = reserva.incluiBanho ? 'com banho' : 'sem banho';
    return `${reserva.quantidadeDiarias} ${diarias}, ${banho}`;
  }

  private concluirSalvamento(mensagem: string): void {
    this.toastr.success(mensagem, 'Sucesso');
    this.carregarReservas();
    this.limparFormulario();
  }

  private mostrarErro(erro: HttpErrorResponse): void {
    this.toastr.error(mensagemErroApi(erro), 'Erro');
  }

  private converterParaTexto(data: Date): string {
    return this.datePipe.transform(data, 'yyyy-MM-dd')!;
  }

  private formatarData(data: string): string {
    return this.datePipe.transform(data, 'dd/MM/yyyy')!;
  }

  private formatarValor(valor: number): string {
    return this.currencyPipe.transform(valor)!;
  }
}

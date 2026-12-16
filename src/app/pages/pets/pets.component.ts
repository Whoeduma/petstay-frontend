import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Especie, Pet, PetRequest, Porte } from '../../models/pet';
import { PetService } from '../../services/pet.service';
import { descreverEspecie } from '../../utils/descrever-especie';
import { mensagemErroApi } from '../../utils/mensagem-erro-api';
import { textoParaData } from '../../utils/texto-para-data';

@Component({
  selector: 'app-pets',
  templateUrl: './pets.component.html'
})
export class PetsComponent implements OnInit {
  private readonly diasParaAlertaVacina = 15;

  public listaPets: Pet[] = [];
  public idPetEmEdicao: number | null = null;
  public idPetConfirmandoExclusao: number | null = null;
  public tentouSalvar = false;
  public descreverEspecie = descreverEspecie;

  public listaEspecies = [
    { label: 'Cão', value: 'CAO' },
    { label: 'Gato', value: 'GATO' }
  ];

  public listaPortes = [
    { label: 'P', value: 'P' },
    { label: 'M', value: 'M' },
    { label: 'G', value: 'G' }
  ];

  public formPet = new FormGroup({
    nome: new FormControl('', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]),
    especie: new FormControl<Especie | null>(null, Validators.required),
    porte: new FormControl<Porte | null>(null),
    dataNascimento: new FormControl<Date | null>(null, Validators.required),
    validadeVacina: new FormControl<Date | null>(null, Validators.required),
    nomeTutor: new FormControl('', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]),
    telefoneTutor: new FormControl('', [Validators.required, Validators.pattern(/^(\(\d{2}\)|\d{2}) ?\d{4,5}-?\d{4}$/)])
  });

  constructor(
    private petService: PetService,
    private toastr: ToastrService,
    private datePipe: DatePipe
  ) { }

  ngOnInit(): void {
    this.carregarPets();
  }

  carregarPets(): void {
    this.petService.listarPets().subscribe({
      next: (pets) => this.listaPets = pets,
      error: (erro: HttpErrorResponse) => this.mostrarErro(erro)
    });
  }

  campoInvalido(nomeCampo: string): boolean {
    const campo = this.formPet.get(nomeCampo);
    return !!campo && campo.invalid && (campo.touched || this.tentouSalvar);
  }

  atualizarValidacaoPorte(): void {
    const porte = this.formPet.controls.porte;

    if (this.formPet.controls.especie.value === 'CAO') {
      porte.setValidators(Validators.required);
    } else {
      porte.clearValidators();
      porte.setValue(null);
    }

    porte.updateValueAndValidity();
  }

  salvarPet(): void {
    this.tentouSalvar = true;

    if (this.formPet.invalid) {
      this.toastr.error('Verifique os campos marcados.', 'Erro');
      return;
    }

    const valores = this.formPet.getRawValue();
    const pet: PetRequest = {
      nome: valores.nome!,
      especie: valores.especie!,
      porte: valores.porte,
      dataNascimento: this.converterParaTexto(valores.dataNascimento!),
      validadeVacina: this.converterParaTexto(valores.validadeVacina!),
      nomeTutor: valores.nomeTutor!,
      telefoneTutor: valores.telefoneTutor!
    };

    if (this.idPetEmEdicao) {
      this.petService.editarPet(this.idPetEmEdicao, pet).subscribe({
        next: (petSalvo) => this.concluirSalvamento(`Pet ${petSalvo.nome} atualizado.`),
        error: (erro: HttpErrorResponse) => this.mostrarErro(erro)
      });
    } else {
      this.petService.cadastrarPet(pet).subscribe({
        next: (petSalvo) => this.concluirSalvamento(`Pet ${petSalvo.nome} cadastrado.`),
        error: (erro: HttpErrorResponse) => this.mostrarErro(erro)
      });
    }
  }

  editarPet(pet: Pet): void {
    this.idPetEmEdicao = pet.id;
    this.formPet.patchValue({
      ...pet,
      dataNascimento: textoParaData(pet.dataNascimento),
      validadeVacina: textoParaData(pet.validadeVacina)
    });
    this.atualizarValidacaoPorte();
    this.tentouSalvar = false;
  }

  excluirPet(pet: Pet): void {
    this.idPetConfirmandoExclusao = pet.id;
  }

  confirmarExclusao(pet: Pet): void {
    this.petService.excluirPet(pet.id).subscribe({
      next: () => {
        this.idPetConfirmandoExclusao = null;

        if (this.idPetEmEdicao === pet.id) {
          this.limparFormulario();
        }

        this.carregarPets();
        this.toastr.success(`Pet ${pet.nome} excluído.`, 'Sucesso');
      },
      error: (erro: HttpErrorResponse) => {
        this.idPetConfirmandoExclusao = null;
        this.mostrarErro(erro);
      }
    });
  }

  desistirDaExclusao(): void {
    this.idPetConfirmandoExclusao = null;
  }

  alertaVacina(pet: Pet): string {
    const dias = this.diasAteVencerVacina(pet);

    if (dias < 0) {
      return 'vencida';
    }
    if (dias > this.diasParaAlertaVacina) {
      return '';
    }
    return `vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  }

  limparFormulario(): void {
    this.formPet.reset();
    this.atualizarValidacaoPorte();
    this.idPetEmEdicao = null;
    this.tentouSalvar = false;
  }

  private diasAteVencerVacina(pet: Pet): number {
    const umDiaEmMilissegundos = 24 * 60 * 60 * 1000;
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const validade = textoParaData(pet.validadeVacina);

    return Math.round((validade.getTime() - hoje.getTime()) / umDiaEmMilissegundos);
  }

  private converterParaTexto(data: Date): string {
    return this.datePipe.transform(data, 'yyyy-MM-dd')!;
  }

  private concluirSalvamento(mensagem: string): void {
    this.toastr.success(mensagem, 'Sucesso');
    this.carregarPets();
    this.limparFormulario();
  }

  private mostrarErro(erro: HttpErrorResponse): void {
    this.toastr.error(mensagemErroApi(erro), 'Erro');
  }
}

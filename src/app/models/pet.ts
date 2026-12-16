export type Especie = 'CAO' | 'GATO';

export type Porte = 'P' | 'M' | 'G';

export interface Pet {
  id: number;
  nome: string;
  especie: Especie;
  porte: Porte | null;
  dataNascimento: string;
  validadeVacina: string;
  nomeTutor: string;
  telefoneTutor: string;
}

export interface PetRequest {
  nome: string;
  especie: Especie;
  porte: Porte | null;
  dataNascimento: string;
  validadeVacina: string;
  nomeTutor: string;
  telefoneTutor: string;
}
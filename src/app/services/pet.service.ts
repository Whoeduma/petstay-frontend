import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Pet, PetRequest } from '../models/pet';
import { dataDaApi, dataParaApi } from '../utils/datas-api';

@Injectable({
  providedIn: 'root'
})
export class PetService {
  private readonly url = 'http://localhost:8080/api/pets';

  constructor(private http: HttpClient) { }

  listarPets(): Observable<Pet[]> {
    return this.http.get<Pet[]>(this.url)
      .pipe(map((pets) => pets.map((pet) => this.converterDaApi(pet))));
  }

  cadastrarPet(pet: PetRequest): Observable<Pet> {
    return this.http.post<Pet>(this.url, this.converterParaApi(pet))
      .pipe(map((petSalvo) => this.converterDaApi(petSalvo)));
  }

  editarPet(id: number, pet: PetRequest): Observable<Pet> {
    return this.http.put<Pet>(`${this.url}/${id}`, this.converterParaApi(pet))
      .pipe(map((petSalvo) => this.converterDaApi(petSalvo)));
  }

  excluirPet(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  private converterParaApi(pet: PetRequest): PetRequest {
    return {
      ...pet,
      dataNascimento: dataParaApi(pet.dataNascimento),
      validadeVacina: dataParaApi(pet.validadeVacina)
    };
  }

  private converterDaApi(pet: Pet): Pet {
    return {
      ...pet,
      dataNascimento: dataDaApi(pet.dataNascimento),
      validadeVacina: dataDaApi(pet.validadeVacina)
    };
  }
}

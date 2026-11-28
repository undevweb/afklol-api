import { Injectable } from '@nestjs/common';
import { UserRepository } from '../Database/Repository/UserRepository';
import { UserInterface } from '../Interface/UserInterface';
import { AppManager } from '../../app/Manager/AppManager';
import { ParamPaginationParsedInterface } from '../../app/Interface/ParamPaginationParsedInterface';
import { PaginatedResults } from '../../app/Interface/PaginatedResults';

@Injectable()
export class UserManager extends AppManager<UserInterface> {
  constructor(protected repository: UserRepository) {
    super();
  }

  async getListPaginated(
    paramPaginationParsed: ParamPaginationParsedInterface<UserInterface>,
  ): Promise<PaginatedResults> {
    // Recherche "contient" plutôt qu'égalité stricte — sur le pseudo, le nom affiché et l'e-mail. Elle arrive dans
    // `filters.username` (le contrôleur la range là) plutôt que dans filters[username][like]=x, que le ValidationPipe
    // global rejette (whitelist strict sur les objets imbriqués).
    const search = paramPaginationParsed.filters?.username;
    if (search && typeof search === 'string') {
      return this.repository.searchPaginated(
        search,
        paramPaginationParsed.page,
        paramPaginationParsed.rowsPerPage ?? 100,
      );
    }

    // roles est eager:true sur l'entité, mais ça ne s'applique qu'aux find()/findOne() —
    // le QueryBuilder générique de getListPaginated ne le charge pas automatiquement.
    return this.repository.getListPaginated(paramPaginationParsed, { roles: ['id', 'label'] });
  }
}

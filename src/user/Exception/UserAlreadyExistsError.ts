/** Un pseudo déjà pris : le filtre d'exceptions répond 409 avec ce code, que le front traduit. */
export class UserAlreadyExistsError extends Error {
  constructor(message = 'USER_ALREADY_EXISTS') {
    super(message);
  }
}

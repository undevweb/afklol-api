import { AccountDeletionService } from '../../Service/AccountDeletionService';
import { AdminAccountController } from './AdminAccountController';

describe('AdminAccountController', () => {
  it('supprime le compte de l’adresse, au nom de l’administrateur du jeton', async () => {
    const deletion = { deleteByAdmin: jest.fn().mockResolvedValue(undefined) };
    const controller = new AdminAccountController(deletion as unknown as AccountDeletionService);

    await controller.remove({ user: { id: 'admin-1' } }, 'utilisateur-1');

    expect(deletion.deleteByAdmin).toHaveBeenCalledWith('admin-1', 'utilisateur-1');
  });
});

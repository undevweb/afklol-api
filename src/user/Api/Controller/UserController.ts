import { ApiTags } from '@nestjs/swagger';
import {
  BadRequestException,
  ConflictException,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Body,
  Request,
  UsePipes,
  ValidationPipe,
  Query,
} from '@nestjs/common';
import { WinstonLogger } from '../../../logger/winston-logger';
import { AbstractAppController } from '../../../app/Api/Controller/AbstractAppController';
import { UserManager } from '../../Manager/UserManager';
import { UserInterface } from '../../Interface/UserInterface';
import { UserPostdto } from '../Dto/UserPostdto';
import { UserLightInterface } from '../../Interface/Light/UserLightInterface';
import { UserPutdto } from '../Dto/UserPutdto';
import { UserRolesPutdto } from '../Dto/UserRolesPutdto';
import { RoleRepository } from '../../Database/Repository/RoleRepository';
import { AdminAccountService } from '../../Service/AdminAccountService';
import { Roles } from '../../Security/RolesDecorator';
import { RolesEnum } from '../../Enum/RolesEnum';
import { UserPagination } from '../Dto/UserPagination';
import { ParamPaginationParsed } from '../../../app/Api/Dto/ParamPaginationParsed';
import { PaginatedResults } from '../../../app/Interface/PaginatedResults';

@ApiTags('User')
@Controller('users')
export class UserController extends AbstractAppController<UserInterface> {
  constructor(
    protected manager: UserManager,
    protected readonly logger: WinstonLogger,
    private readonly roleRepository: RoleRepository,
    private readonly adminAccounts: AdminAccountService,
  ) {
    super();
  }

  @Roles(RolesEnum.ADMIN)
  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  async getListPaginated(@Query() paramPagination: UserPagination): Promise<PaginatedResults> {
    const parsed = new ParamPaginationParsed<UserInterface>(paramPagination);

    if (paramPagination.search) {
      parsed.filters = { ...parsed.filters, username: paramPagination.search };
    }

    return await this.manager.getListPaginated(parsed);
  }

  @Get('me')
  async me(@Request() req): Promise<UserLightInterface> {
    return req.user;
  }

  @Get('profile')
  async profile(@Request() req): Promise<UserLightInterface> {
    const user = req.user as UserInterface;
    if (!user.id) {
      throw new Error('USER_ID_MISSING');
    }

    const userMe = await this.manager.getById(user.id);
    return {
      id: userMe.id,
      username: userMe.username,
      displayName: userMe.displayName,
      email: userMe.email ?? undefined,
      emailVerified: userMe.emailVerified ?? false,
      roles: userMe.roles?.map((r) => r.label ?? '') ?? [],
    };
  }

  @Roles(RolesEnum.ADMIN)
  @Get('/:id')
  async getById(@Request() req, @Param('id') id: string): Promise<UserInterface> {
    return super.getById(req, id);
  }

  @Roles(RolesEnum.ADMIN)
  @Post()
  async post(@Request() req, @Body() itemPostDto: UserPostdto): Promise<UserInterface> {
    return await super.post(req, itemPostDto);
  }

  @Put('/me')
  async updateMe(@Request() req, @Body() item: UserPutdto): Promise<UserInterface> {
    await this.manager.update(req.user.id, item);
    return { ...item };
  }

  @Roles(RolesEnum.ADMIN)
  @Put('/:id/roles')
  async updateRoles(
    @Request() req: { user?: { id?: string } },
    @Param('id') id: string,
    @Body() dto: UserRolesPutdto,
  ): Promise<UserInterface> {
    const roles = await this.roleRepository.findByLabels(dto.roles);

    const missing = dto.roles.filter((label) => !roles.some((role) => role.label === label));
    if (missing.length > 0) {
      throw new BadRequestException(`Roles not found in database: ${missing.join(', ')}`);
    }

    // Retirer ADMIN à quelqu'un : jamais à soi-même, jamais au dernier administrateur.
    if (!dto.roles.includes(RolesEnum.ADMIN)) {
      if (req.user?.id === id) {
        throw new ConflictException('CANNOT_DEMOTE_SELF');
      }

      await this.adminAccounts.ensureNotLastAdmin(id);
    }

    return this.manager.update(id, { roles });
  }

  // `DELETE /users/:id` est dans `account/` (AdminAccountController) : supprimer un compte traverse tous les domaines
  // (étapes d'effacement), que ce module ne connaît pas.
}

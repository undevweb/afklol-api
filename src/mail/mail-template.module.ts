import { Global, Module } from '@nestjs/common';
import { MailTemplateProvider } from '../user/Service/Mail/MailTemplateProvider';
import { DefaultMailTemplateProvider } from './Template/DefaultMailTemplateProvider';

/*
 * Un seul binding, en @Global() : MailTemplateProvider -> DefaultMailTemplateProvider.
 * MailService (dans user/, réutilisable d'un projet à l'autre) l'injecte sans rien importer du
 * code applicatif. Pour personnaliser les emails d'un projet, remplacer `useClass`.
 */
@Global()
@Module({
  providers: [{ provide: MailTemplateProvider, useClass: DefaultMailTemplateProvider }],
  exports: [MailTemplateProvider],
})
export class MailTemplateModule {}

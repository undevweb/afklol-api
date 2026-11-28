import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { SocialNetworkLocalInterface } from '../../Interface/SocialNetworkLocalInterface';
import { SocialNetworkEntity } from '../Entity/SocialNetworkEntity';

export abstract class AbstractSocialNetworkRepository<T extends SocialNetworkEntity> extends AbstractAppRepository<T> {}

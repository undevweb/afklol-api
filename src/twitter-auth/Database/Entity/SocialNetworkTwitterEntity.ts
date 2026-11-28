import { ChildEntity } from 'typeorm';
import { SocialNetworkEntity } from '../../../user/Database/Entity/SocialNetworkEntity';
import { SocialNetworkTwitterInterface } from '../../Interface/SocialNetworkTwitterInterface';

/** Un compte Twitter lié à un joueur : seul son identifiant est gardé (voir `AbstractSocialNetworkManager.attach`). */
@ChildEntity('twitter')
export class SocialNetworkTwitterEntity extends SocialNetworkEntity implements SocialNetworkTwitterInterface {}

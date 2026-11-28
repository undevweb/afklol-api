import { ChildEntity } from 'typeorm';
import { SocialNetworkEntity } from '../../../user/Database/Entity/SocialNetworkEntity';
import { SocialNetworkFacebookInterface } from '../../Interface/SocialNetworkFacebookInterface';

/** Un compte Facebook lié à un joueur : seul son identifiant est gardé (voir `AbstractSocialNetworkManager.attach`). */
@ChildEntity('facebook')
export class SocialNetworkFacebookEntity extends SocialNetworkEntity implements SocialNetworkFacebookInterface {}

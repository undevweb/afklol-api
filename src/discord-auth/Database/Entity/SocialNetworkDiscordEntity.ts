import { ChildEntity } from 'typeorm';
import { SocialNetworkEntity } from '../../../user/Database/Entity/SocialNetworkEntity';
import { SocialNetworkDiscordInterface } from '../../Interface/SocialNetworkDiscordInterface';

/** Un compte Discord lié à un joueur : seul son identifiant est gardé (voir `AbstractSocialNetworkManager.attach`). */
@ChildEntity('discord')
export class SocialNetworkDiscordEntity extends SocialNetworkEntity implements SocialNetworkDiscordInterface {}

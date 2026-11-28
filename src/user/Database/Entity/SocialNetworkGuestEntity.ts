import { Entity, PrimaryGeneratedColumn, Column, ChildEntity } from 'typeorm';
import { SocialNetworkGuestInterface } from '../../Interface/SocialNetworkGuestInterface';
import { SocialNetworkEntity } from './SocialNetworkEntity';
import { SocialNetworkLocalInterface } from '../../Interface/SocialNetworkLocalInterface';

@ChildEntity('guest')
export class SocialNetworkGuestEntity extends SocialNetworkEntity implements SocialNetworkGuestInterface {}

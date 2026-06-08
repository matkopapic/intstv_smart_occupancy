import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RoomIntegrationType } from './room-integration-type.enum';

@Entity({ name: 'rooms' })
export class Room {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  name: string;

  @Index({ unique: true })
  @Column({ length: 100 })
  slug: string;

  @Column({ type: 'text' })
  integrationType: RoomIntegrationType;

  @Column({ type: 'text', nullable: true })
  mqttRoomKey: string | null;

  @Column({ default: false })
  coffeeMachineEnabled: boolean;

  @Column({ default: false })
  lightsEnabled: boolean;

  @Column({ default: false })
  blindsEnabled: boolean;

  @Column({ default: true })
  alarmEnabled: boolean;

  @Column({ default: true })
  doorLockEnabled: boolean;

  @Column({ type: 'integer', nullable: true })
  occupancyCount: number | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

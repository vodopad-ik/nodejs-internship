import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';
import { UpdateMessageDto } from './update-message.dto';

export class WsEditMessageDto extends UpdateMessageDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  chatId: string;

  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  messageId: string;
}

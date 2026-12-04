import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

export class WsDeleteMessageDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  chatId: string;

  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  messageId: string;
}

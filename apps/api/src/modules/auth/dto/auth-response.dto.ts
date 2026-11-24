import { ApiProperty } from '@nestjs/swagger';

export class AuthUserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'admin@admin.com' })
  email: string;

  @ApiProperty({ example: 'Administrador' })
  name: string;
}

export class LoginResponseDto {
  @ApiProperty({ description: 'JWT para el header Authorization: Bearer <token>' })
  accessToken: string;

  @ApiProperty({ example: '1d', description: 'Duración configurada del token' })
  expiresIn: string;

  @ApiProperty({ type: AuthUserDto })
  user: AuthUserDto;
}

import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Excluye un handler o controlador del guard JWT global. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

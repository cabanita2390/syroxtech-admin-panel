-- El nombre de la marca es único sin distinguir mayúsculas ("Nike" = "nike").
-- El servicio ya lo valida antes de escribir; este índice cierra la carrera entre
-- dos escrituras simultáneas. Prisma no modela índices por expresión, por eso va aquí.
CREATE UNIQUE INDEX "brands_name_lower_key" ON "brands" (lower("name"));

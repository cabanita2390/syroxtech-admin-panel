'use client';

import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { downloadExport } from '@/lib/api/download';
import { getErrorMessage } from '@/lib/api/errors';
import type { ListParams } from '@/lib/api/types';

interface ExportButtonProps {
  /** Endpoint de exportación del recurso, por ejemplo `/sales/export`. */
  path: string;
  /** Estado actual de la tabla: el archivo respeta la búsqueda, los filtros y el orden. */
  params: ListParams;
  fileName: string;
}

/** "Exportar CSV" para cualquier listado: un recurso nuevo solo declara su endpoint. */
export function ExportButton({ path, params, fileName }: ExportButtonProps) {
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    setBusy(true);
    try {
      await downloadExport(path, params, fileName);
    } catch (error) {
      toast.error(`No se pudo exportar: ${getErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="outline" onClick={() => void onClick()} disabled={busy}>
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
      Exportar CSV
    </Button>
  );
}

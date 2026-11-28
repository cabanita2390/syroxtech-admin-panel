'use client';

import { CheckCircle2, PackagePlus, ReceiptText, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { GENDER_LABELS, type Product } from '@/features/products/api';
import { ProductForm } from '@/features/products/product-form';
import { PAYMENT_METHOD_LABELS, type Sale } from '@/features/sales/api';
import { GenerateSaleDialog } from '@/features/sales/generate-sale-dialog';
import { formatMoney } from '@/lib/format';
import type { AssistantProposal } from './api';

export type ProposalState = 'pending' | 'confirmed' | 'discarded';

interface ProposalCardProps {
  proposal: AssistantProposal;
  state: ProposalState;
  onConfirmed: (message: string) => void;
  onDiscard: () => void;
}

/**
 * Propuesta de la IA (human-in-the-loop): muestra los datos y abre el formulario de
 * siempre, prellenado. Solo se crea algo cuando el usuario confirma en ese formulario.
 */
export function ProposalCard({ proposal, state, onConfirmed, onDiscard }: ProposalCardProps) {
  const [reviewing, setReviewing] = useState(false);
  const isProduct = proposal.type === 'product';
  const Icon = isProduct ? PackagePlus : ReceiptText;

  return (
    <div className="rounded-lg border bg-card p-3 text-sm shadow-xs">
      <div className="mb-2 flex items-center gap-2 font-medium">
        <Icon className="size-4 text-muted-foreground" />
        {isProduct ? 'Propuesta de producto' : 'Propuesta de venta'}
      </div>

      {proposal.type === 'product' ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted-foreground">
          <dt>Nombre</dt>
          <dd className="text-foreground">{proposal.payload.name}</dd>
          <dt>Marca</dt>
          <dd className="text-foreground">{proposal.display.brand.name}</dd>
          <dt>Categoría</dt>
          <dd className="text-foreground">{proposal.display.category?.name ?? 'Sin categoría'}</dd>
          <dt>Género</dt>
          <dd className="text-foreground">{GENDER_LABELS[proposal.payload.gender]}</dd>
          <dt>Precio</dt>
          <dd className="text-foreground tabular-nums">{formatMoney(proposal.payload.price)}</dd>
        </dl>
      ) : (
        <div className="grid gap-1 text-muted-foreground">
          <p>
            <span className="text-foreground">{proposal.payload.customer.name}</span> ·{' '}
            {proposal.payload.customer.email}
          </p>
          <ul className="list-disc pl-5 text-foreground">
            {proposal.payload.items.map((item) => (
              <li key={item.productId}>
                {item.quantity} ×{' '}
                {proposal.display.products.find((p) => p.id === item.productId)?.name}
              </li>
            ))}
          </ul>
          <p>
            {PAYMENT_METHOD_LABELS[proposal.payload.paymentMethod]} · Total estimado{' '}
            <span className="font-medium text-foreground tabular-nums">
              {formatMoney(proposal.estimatedTotal)}
            </span>
          </p>
        </div>
      )}

      <div className="mt-3 flex items-center gap-2">
        {state === 'pending' && (
          <>
            <Button size="sm" onClick={() => setReviewing(true)}>
              Revisar y confirmar
            </Button>
            <Button size="sm" variant="ghost" onClick={onDiscard}>
              Descartar
            </Button>
          </>
        )}
        {state === 'confirmed' && (
          <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-4" /> {isProduct ? 'Producto creado' : 'Venta registrada'}
          </span>
        )}
        {state === 'discarded' && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <XCircle className="size-4" /> Descartada
          </span>
        )}
      </div>

      {proposal.type === 'product' ? (
        <Dialog open={reviewing} onOpenChange={setReviewing}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Revisar producto propuesto</DialogTitle>
              <DialogDescription>
                Propuesto por el asistente. Revisa y edita lo que haga falta antes de crearlo.
              </DialogDescription>
            </DialogHeader>
            {reviewing && (
              <ProductForm
                initialValues={{
                  ...proposal.payload,
                  description: proposal.payload.description ?? '',
                }}
                initialBrand={proposal.display.brand}
                onCancel={() => setReviewing(false)}
                onDone={(product: Product) => {
                  setReviewing(false);
                  onConfirmed(`Listo: se creó el producto **${product.name}**.`);
                }}
              />
            )}
          </DialogContent>
        </Dialog>
      ) : (
        reviewing && (
          <GenerateSaleDialog
            open={reviewing}
            onOpenChange={setReviewing}
            initialValues={proposal.payload}
            initialProducts={proposal.display.products}
            onCreated={(sale: Sale) =>
              onConfirmed(
                `Listo: se registró la venta **#${sale.orderNumber}** de **${sale.customer.name}** por **${formatMoney(sale.total)}** (total calculado por el servidor).`,
              )
            }
          />
        )
      )}
    </div>
  );
}

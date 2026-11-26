import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, Package, Shapes, ShoppingCart, Tag } from 'lucide-react';
import type { Route } from 'next';

export interface NavItem {
  title: string;
  href: Route;
  icon: LucideIcon;
}

/**
 * Menú lateral: una entrada por módulo. Un módulo nuevo aparece en el menú
 * (y en los breadcrumbs) al agregar su entrada aquí.
 */
export const navigation: NavItem[] = [
  { title: 'Inicio', href: '/', icon: LayoutDashboard },
  { title: 'Ventas', href: '/ventas', icon: ShoppingCart },
  { title: 'Categorías', href: '/categorias', icon: Shapes },
  { title: 'Marcas', href: '/marcas', icon: Tag },
  { title: 'Productos', href: '/productos', icon: Package },
];

/** Etiquetas de segmentos de ruta que no son módulos (para los breadcrumbs). */
export const segmentLabels: Record<string, string> = {
  new: 'Nuevo',
  edit: 'Editar',
};

export const HOME_ROUTE: Route = '/';

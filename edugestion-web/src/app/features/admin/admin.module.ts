import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ADMIN_ROUTES } from './admin.routes';

/**
 * Módulo funcional del ADMINISTRADOR.
 * Se carga de forma diferida (lazy loading) desde app.routes.ts con loadChildren
 * y registra sus rutas con RouterModule.forChild.
 */
@NgModule({
  imports: [RouterModule.forChild(ADMIN_ROUTES)]
})
export class AdminModule {}

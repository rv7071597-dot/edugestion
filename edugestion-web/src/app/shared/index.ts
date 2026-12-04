// Punto único de exportación de los elementos compartidos.
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Cargando } from './components/cargando';
import { EncabezadoPagina } from './components/encabezado-pagina';
import { ErrorCampo } from './components/error-campo';
import { EstadoVacio } from './components/estado-vacio';
import { TarjetaIndicador } from './components/tarjeta-indicador';
import { NotaColorDirective } from './directives/nota-color.directive';
import { SoloNumerosDirective } from './directives/solo-numeros.directive';
import { TieneRolDirective } from './directives/tiene-rol.directive';
import { CalificacionPipe } from './pipes/calificacion.pipe';
import { EstadoAcademicoPipe } from './pipes/estado-academico.pipe';
import { EstadoPipe } from './pipes/estado.pipe';
import { InicialesPipe } from './pipes/iniciales.pipe';
import { NombreCompletoPipe } from './pipes/nombre-completo.pipe';
import { RolPipe } from './pipes/rol.pipe';

export * from './components/cargando';
export * from './components/encabezado-pagina';
export * from './components/error-campo';
export * from './components/estado-vacio';
export * from './components/tarjeta-indicador';
export * from './directives/nota-color.directive';
export * from './directives/solo-numeros.directive';
export * from './directives/tiene-rol.directive';
export * from './pipes/calificacion.pipe';
export * from './pipes/estado-academico.pipe';
export * from './pipes/estado.pipe';
export * from './pipes/iniciales.pipe';
export * from './pipes/nombre-completo.pipe';
export * from './pipes/rol.pipe';
export * from './validators/edu.validators';

/** Todo lo que suele necesitar una página: se importa con ...SHARED en `imports`. */
export const SHARED = [
  RouterLink,
  ReactiveFormsModule,
  EncabezadoPagina,
  TarjetaIndicador,
  EstadoVacio,
  Cargando,
  ErrorCampo,
  TieneRolDirective,
  NotaColorDirective,
  SoloNumerosDirective,
  RolPipe,
  InicialesPipe,
  NombreCompletoPipe,
  EstadoAcademicoPipe,
  EstadoPipe,
  CalificacionPipe
] as const;

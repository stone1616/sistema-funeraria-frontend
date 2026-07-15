import { Injectable } from '@angular/core';
import { ConfiguracionGeneral } from './configuracion-general.model';

const STORAGE_KEY = 'blancaflor_configuracion_general';

const DEFAULT_CONFIG: ConfiguracionGeneral = {
  datosFuneraria: {
    razonSocial: 'Fábrica de Ataúdes Blanca Flor S.A.C.',
    ruc: '20606577843',
    telefono: '(01) 555-0192',
    direccion: 'Distrito de Carabayllo, Lima, Perú',
  },
  plantillas: [
    { id: 'factura', nombre: 'Factura', contenido: '', ultimaEdicion: '2026-06-12' },
    { id: 'recibo', nombre: 'Recibo de pago', contenido: '', ultimaEdicion: '2026-06-12' },
    { id: 'presupuesto', nombre: 'Presupuesto / Cotización', contenido: '', ultimaEdicion: '2026-06-03' },
  ],
  causasDefuncion: ['Paro cardiorespiratorio', 'Insuficiencia renal', 'Accidente', 'No especificada'],
  tiposServicio: ['Velación', 'Cremación', 'Inhumación', 'Traslado'],
};

@Injectable({ providedIn: 'root' })
export class ConfiguracionGeneralService {
  obtener(): ConfiguracionGeneral {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_CONFIG);
    try {
      const parsed = JSON.parse(raw);
      return {
        datosFuneraria: { ...DEFAULT_CONFIG.datosFuneraria, ...parsed.datosFuneraria },
        plantillas: parsed.plantillas?.length ? parsed.plantillas : structuredClone(DEFAULT_CONFIG.plantillas),
        causasDefuncion: parsed.causasDefuncion ?? structuredClone(DEFAULT_CONFIG.causasDefuncion),
        tiposServicio: parsed.tiposServicio ?? structuredClone(DEFAULT_CONFIG.tiposServicio),
      };
    } catch {
      return structuredClone(DEFAULT_CONFIG);
    }
  }

  guardar(config: ConfiguracionGeneral): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }
}

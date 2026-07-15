export interface DatosFuneraria {
  razonSocial: string;
  ruc: string;
  telefono: string;
  direccion: string;
}

export interface PlantillaDocumento {
  id: string;
  nombre: string;
  contenido: string;
  ultimaEdicion: string;
}

export interface ConfiguracionGeneral {
  datosFuneraria: DatosFuneraria;
  plantillas: PlantillaDocumento[];
  causasDefuncion: string[];
  tiposServicio: string[];
}

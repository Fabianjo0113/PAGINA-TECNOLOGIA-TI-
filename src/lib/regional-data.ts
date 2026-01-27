

"use client";

import { regionalData } from './nomenclatura-data';

export const regions = [
  { slug: 'general', name: 'General', color: 'sky' },
  { slug: 'atlantico', name: 'ATLÁNTICO', color: 'emerald', auxiliar: 'Rafael Ricardo Buelvas Canoles', initials: 'RB' },
  { slug: 'magdalena', name: 'MAGDALENA', color: 'amber', auxiliar: 'Elkin Damian Gomez Fuentes', initials: 'EG' },
  {
    slug: 'bolivar',
    name: 'BOLÍVAR',
    color: 'rose',
    subRegions: [
      { slug: 'bolivar/norte', name: 'BOLIVAR NORTE', auxiliar: 'Luis Angel Chiquillo Ruiz', initials: 'LC' },
      { slug: 'bolivar/centro', name: 'BOLIVAR CENTRO', auxiliar: 'Kevin Andres Julio Ramos', initials: 'KJ' },
      { slug: 'bolivar/sur', name: 'BOLIVAR SUR', auxiliar: 'Fabian Jose Carbal Gonzalez', initials: 'FC' },
    ]
  },
  {
    slug: 'cordoba',
    name: 'CÓRDOBA',
    color: 'indigo',
    subRegions: [
      { slug: 'cordoba/bajo-sinu', name: 'Córdoba Bajo Sinú', auxiliar: 'Jairo David Ayala Parra', initials: 'JA' },
      { slug: 'cordoba/alto-sinu', name: 'Córdoba Alto Sinú', auxiliar: 'Jose David Velasquez Anaya', initials: 'JV' },
    ]
  },
  { slug: 'central', name: 'CENTRAL', color: 'fuchsia', auxiliar: 'Ibrahim David Bello Espinosa / David Alberto Thomas Muñoz', initials: 'IB/DT' },
  { slug: 'sucre', name: 'SUCRE', color: 'orange', auxiliar: 'Jose Gregorio Dominguez Madera', initials: 'JD' },
  { slug: 'bogota', name: 'BOGOTA', color: 'slate', auxiliar: 'N/A', initials: 'BG' },
  { slug: 'oficina-central', name: 'Oficina Central', color: 'purple', auxiliar: 'N/A', initials: 'OC'}
];


export const getRegionalInfoByMunicipio = (municipio?: string): { color: string; initials: string; name: string } => {
    if (!municipio) return { color: 'bg-gray-400', initials: '??', name: 'Indefinido' };

    const municipioUpper = municipio.toUpperCase();
    const sedeInfo = regionalData.find(s => s.municipio.toUpperCase() === municipioUpper);
    const departamento = sedeInfo?.departamento || 'INDEFINIDO';

    for (const region of regions) {
        if (region.name.toUpperCase() === departamento) {
            return {
                ...region,
                color: `bg-${region.color}-500`
            };
        }
        if (region.subRegions) {
            const subRegion = region.subRegions.find(sub => sub.name.toUpperCase() === departamento);
            if (subRegion) {
                return {
                    ...subRegion,
                    color: `bg-${region.color}-500`
                };
            }
        }
    }

    return { color: 'bg-gray-400', initials: '??', name: 'Indefinido' };
};



"use client";

import { regionalData } from './nomenclatura-data';

export const regions = [
  { slug: 'general', name: 'General', color: 'sky' },
  { slug: 'atlantico', name: 'Atlántico', color: 'emerald', auxiliar: 'Rafael Ricardo Buelvas Canoles', initials: 'RB' },
  { slug: 'magdalena', name: 'Magdalena', color: 'amber', auxiliar: 'Elkin Damian Gomez Fuentes', initials: 'EG' },
  {
    slug: 'bolivar',
    name: 'Bolívar',
    color: 'rose',
    subRegions: [
      { slug: 'bolivar/norte', name: 'Bolívar Norte', auxiliar: 'Luis Angel Chiquillo Ruiz', initials: 'LC' },
      { slug: 'bolivar/centro', name: 'Bolívar Centro', auxiliar: 'Kevin Andres Julio Ramos', initials: 'KJ' },
      { slug: 'bolivar/sur', name: 'Bolívar Sur', auxiliar: 'Fabian Jose Carbal Gonzalez', initials: 'FC' },
    ]
  },
  {
    slug: 'cordoba',
    name: 'Córdoba',
    color: 'indigo',
    subRegions: [
      { slug: 'cordoba/bajo-sinu', name: 'Córdoba Bajo Sinú', auxiliar: 'Jairo David Ayala Parra', initials: 'JA' },
      { slug: 'cordoba/alto-sinu', name: 'Córdoba Alto Sinú', auxiliar: 'Jose David Velasquez Anaya', initials: 'JV' },
    ]
  },
  { slug: 'central', name: 'Central', color: 'fuchsia', auxiliar: 'Ibrahim David Bello Espinosa / David Alberto Thomas Muñoz', initials: 'IB/DT' },
  { slug: 'sucre', name: 'Sucre', color: 'orange', auxiliar: 'Jose Gregorio Dominguez Madera', initials: 'JD' },
  { slug: 'bogota', name: 'Bogotá', color: 'slate', auxiliar: 'N/A', initials: 'BG' },
  { slug: 'oficina-central', name: 'Oficina Central', color: 'purple', auxiliar: 'N/A', initials: 'OC'}
];


export const getRegionalInfoByMunicipio = (municipio?: string): { color: string; initials: string; name: string } => {
    if (!municipio) return { color: 'bg-gray-400', initials: '??', name: 'Indefinido' };

    const municipioUpper = municipio.toUpperCase();
    const sedeInfo = regionalData.find(s => s.municipio.toUpperCase() === municipioUpper);
    const departamento = sedeInfo?.departamento || 'INDEFINIDO';

    for (const region of regions) {
        if (region.name.toUpperCase() === departamento.toUpperCase()) {
            return {
                ...region,
                color: `bg-${region.color}-500`
            };
        }
        if (region.subRegions) {
            const subRegion = region.subRegions.find(sub => sub.name.toUpperCase() === departamento.toUpperCase());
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

// Define and export municipality arrays for dependent dropdowns
export const atlanticoMunicipios = regionalData.filter(r => r.departamento === 'Atlántico').map(r => r.municipio);
export const magdalenaMunicipios = regionalData.filter(r => r.departamento === 'Magdalena').map(r => r.municipio);
export const sucreMunicipios = regionalData.filter(r => r.departamento === 'Sucre').map(r => r.municipio);
export const centralMunicipios = regionalData.filter(r => r.departamento === 'Oficina Central').map(r => r.municipio);

// Manual or approximated separation for Bolivar and Cordoba
export const bolivarNorteMunicipios = ['Cartagena', 'Arjona', 'Clemencia', 'Mahates', 'San Cristobal', 'San Estanislao', 'Santa Catalina', 'Santa Rosa', 'Soplaviento', 'Turbaco', 'Turbaná', 'Villanueva'];
export const bolivarCentroMunicipios = ['El Carmen de Bolívar', 'San Juan Nepomuceno', 'San Jacinto', 'Córdoba', 'Zambrano', 'El Guamo', 'Calamar', 'Arroyo Hondo'];
export const bolivarSurMunicipios = ['Magangué', 'Achí', 'Altos del Rosario', 'Arenal', 'Barranco de Loba', 'Cantagallo', 'Cicuco', 'El Peñón', 'Hatillo de Loba', 'Margarita', 'Mompós', 'Montecristo', 'Morales', 'Pinillos', 'Regidor', 'Río Viejo', 'San Fernando', 'San Jacinto del Cauca', 'San Martín de Loba', 'San Pablo', 'Simití', 'Talaigua Nuevo', 'Tiquisio'];

export const cordobaBajoSinuMunicipios = ['Lorica', 'Cereté', 'Chimá', 'Ciénaga de Oro', 'Cotorra', 'Momil', 'Moñitos', 'Purísima', 'San Andrés de Sotavento', 'San Antero', 'San Pelayo', 'Tuchín'];
export const cordobaAltoSinuMunicipios = ['Montería', 'Tierralta', 'Valencia', 'Ayapel', 'Buenavista', 'Canalete', 'La Apartada', 'Los Córdobas', 'Montelíbano', 'Planeta Rica', 'Pueblo Nuevo', 'Puerto Escondido', 'Puerto Libertador', 'Sahagún'];

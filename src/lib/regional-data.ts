
"use client";

export const regions = [
  { slug: 'general', name: 'General', color: 'bg-sky-500', hoverColor: 'hover:bg-sky-500/90' },
  { slug: 'atlantico', name: 'ATLANTICO', color: 'bg-emerald-500', hoverColor: 'hover:bg-emerald-500/90', auxiliar: 'Rafael Ricardo Buelvas Canoles', initials: 'RB' },
  { slug: 'magdalena', name: 'MAGDALENA', color: 'bg-amber-500', hoverColor: 'hover:bg-amber-500/90', auxiliar: 'Elkin Damian Gomez Fuentes', initials: 'EG' },
  {
    slug: 'bolivar',
    name: 'BOLÍVAR',
    color: 'bg-rose-500',
    hoverColor: 'hover:bg-rose-500/90',
    subRegions: [
      { slug: 'bolivar/norte', name: 'Bolívar Norte', auxiliar: 'Luis Angel Chiquillo Ruiz', initials: 'LC' },
      { slug: 'bolivar/centro', name: 'Bolívar Centro', auxiliar: 'Kevin Andres Julio Ramos', initials: 'KJ' },
      { slug: 'bolivar/sur', name: 'Bolívar Sur', auxiliar: 'Fabian Jose Carbal Gonzalez', initials: 'FC' },
    ]
  },
  {
    slug: 'cordoba',
    name: 'CÓRDOBA',
    color: 'bg-indigo-500',
    hoverColor: 'hover:bg-indigo-500/90',
    subRegions: [
      { slug: 'cordoba/bajo-sinu', name: 'Córdoba Bajo Sinú', auxiliar: 'Jairo David Ayala Parra', initials: 'JA' },
      { slug: 'cordoba/alto-sinu', name: 'Córdoba Alto Sinú', auxiliar: 'Jose David Velasquez Anaya', initials: 'JV' },
    ]
  },
  { slug: 'central', name: 'CENTRAL', color: 'bg-fuchsia-500', hoverColor: 'hover:bg-fuchsia-500/90', auxiliar: 'Ibrahim David Bello Espinosa / David Alberto Thomas Muñoz', initials: 'IB/DT' },
  { slug: 'sucre', name: 'SUCRE', color: 'bg-orange-500', hoverColor: 'hover:bg-orange-500/90', auxiliar: 'Jose Gregorio Dominguez Madera', initials: 'JD' },
];

export const getRegionalInfoByMunicipio = (municipio?: string): { color: string; initials: string; name: string } => {
    if (!municipio) return { color: 'bg-gray-400', initials: '??', name: 'Indefinido' };

    const municipioUpper = municipio.toUpperCase();

    // Find in main regions first
    const mainRegion = regions.find(r => r.name === municipioUpper || (r.slug.toUpperCase() === municipioUpper && !r.subRegions));
    if (mainRegion && mainRegion.initials) {
        return { color: mainRegion.color, initials: mainRegion.initials, name: mainRegion.name };
    }
    
    // Check inside subregions for Bolivar
    const bolivar = regions.find(r => r.slug === 'bolivar');
    const bolivarSurMunicipios = ['MAGANGUE', 'BARRANCO DE LOBA', 'ALTO DEL ROSARIO', 'MOMPOS', 'HATILLO DE LOBA', 'RIO VIEJO', 'TALAIGUA NUEVO', 'CICUCO', 'EL PEÑON', 'PINILLOS', 'MONTECRISTO', 'TIQUISIO', 'NOROSI', 'SIMITI', 'REGIDOR', 'ACHI', 'SAN JACINTO DEL CAUCA', 'MARGARITA'];
    const bolivarCentroMunicipios = ['EL CARMEN DE BOLIVAR', 'SAN JUAN NEPOMUCENO', 'SAN JACINTO', 'CORDOBA', 'ZAMBRANO', 'EL GUAMO', 'CALAMAR', 'ARROYO HONDO'];
    const bolivarNorteMunicipios = ['CARTAGENA', 'TURBACO', 'TURBANA', 'ARJONA', 'VILLANUEVA', 'SAN CRISTOBAL', 'SANTA ROSA', 'MAHATES', 'MARIA LA BAJA', 'SAN ESTANISLAO', 'SOPLAVIENTO'];

    if (bolivarSurMunicipios.includes(municipioUpper)) return { ...bolivar!.subRegions![2], color: bolivar!.color, name: 'Bolívar Sur' };
    if (bolivarCentroMunicipios.includes(municipioUpper)) return { ...bolivar!.subRegions![1], color: bolivar!.color, name: 'Bolívar Centro' };
    if (bolivarNorteMunicipios.includes(municipioUpper)) return { ...bolivar!.subRegions![0], color: bolivar!.color, name: 'Bolívar Norte' };

    // Check inside subregions for Cordoba
    const cordoba = regions.find(r => r.slug === 'cordoba');
    const cordobaBajoSinu = ['MONTERIA', 'CERETE', 'SAN PELAYO', 'COTORRA', 'LORICA', 'SAN ANTERO', 'SAN BERNARDO', 'MOÑITOS', 'PURISIMA', 'MOMIL', 'TUCHIN', 'SAN ANDRES DE SOTAVENTO', 'CHINU', 'SAHAGUN'];
    const cordobaAltoSinu = ['PLANETA RICA', 'CANALETE', 'PUERTO ESCONDIDO', 'BUENAVISTA', 'LA APARTADA', 'AYAPEL', 'MONTELIBANO', 'SAN JOSE DE URE', 'PUERTO LIBERTADOR', 'TIERRALTA', 'VALENCIA', 'SAN CARLOS', 'PUEBLO NUEVO', 'CIENAGA DE ORO'];
    
    if (cordobaBajoSinu.includes(municipioUpper)) return { ...cordoba!.subRegions![0], color: cordoba!.color, name: 'Córdoba Bajo Sinú' };
    if (cordobaAltoSinu.includes(municipioUpper)) return { ...cordoba!.subRegions![1], color: cordoba!.color, name: 'Córdoba Alto Sinú' };

    // Find regional by direct match
    const regional = regions.find(r => r.name === municipioUpper.toUpperCase() || r.slug.toUpperCase() === municipioUpper.toUpperCase());
    if (regional && regional.initials) {
        return { color: regional.color, initials: regional.initials, name: regional.name };
    }
    
    // Default fallback
    return { color: 'bg-gray-400', initials: '??', name: 'Indefinido' };
};

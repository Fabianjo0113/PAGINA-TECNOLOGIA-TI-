
"use client";

export const regions = [
  { slug: 'general', name: 'General', color: 'sky' },
  { slug: 'atlantico', name: 'ATLANTICO', color: 'emerald', auxiliar: 'Rafael Ricardo Buelvas Canoles', initials: 'RB' },
  { slug: 'magdalena', name: 'MAGDALENA', color: 'amber', auxiliar: 'Elkin Damian Gomez Fuentes', initials: 'EG' },
  {
    slug: 'bolivar',
    name: 'BOLÍVAR',
    color: 'rose',
    subRegions: [
      { slug: 'bolivar/norte', name: 'Bolívar Norte', auxiliar: 'Luis Angel Chiquillo Ruiz', initials: 'LC' },
      { slug: 'bolivar/centro', name: 'Bolívar Centro', auxiliar: 'Kevin Andres Julio Ramos', initials: 'KJ' },
      { slug: 'bolivar/sur', name: 'Bolívar Sur', auxiliar: 'Fabian Jose Carbal Gonzalez', initials: 'FC' },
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
];

export const bolivarSurMunicipios = ['MAGANGUE', 'BARRANCO DE LOBA', 'ALTOS DEL ROSARIO', 'MOMPOS', 'HATILLO DE LOBA', 'RIO VIEJO', 'TALAIGUA NUEVO', 'CICUCO', 'EL PEÑON', 'PINILLOS', 'MONTECRISTO', 'TIQUISIO', 'NOROSI', 'SIMITI', 'REGIDOR', 'ACHI', 'SAN JACINTO DEL CAUCA', 'MARGARITA'].map(m => m.trim().toUpperCase());
export const bolivarCentroMunicipios = ['EL CARMEN DE BOLIVAR', 'SAN JUAN NEPOMUCENO', 'SAN JACINTO', 'CORDOBA', 'ZAMBRANO', 'EL GUAMO', 'CALAMAR', 'ARROYO HONDO'].map(m => m.trim().toUpperCase());
export const bolivarNorteMunicipios = ['CARTAGENA', 'TURBACO', 'TURBANA', 'ARJONA', 'VILLANUEVA', 'SAN CRISTOBAL', 'SANTA ROSA', 'MAHATES', 'MARIA LA BAJA', 'SAN ESTANISLAO', 'SOPLAVIENTO'].map(m => m.trim().toUpperCase());
export const cordobaBajoSinuMunicipios = ['MONTERIA', 'CERETE', 'SAN PELAYO', 'COTORRA', 'LORICA', 'SAN ANTERO', 'SAN BERNARDO', 'MOÑITOS', 'PURISIMA', 'MOMIL', 'TUCHIN', 'SAN ANDRES DE SOTAVENTO', 'CHINU', 'SAHAGUN'].map(m => m.trim().toUpperCase());
export const cordobaAltoSinuMunicipios = ['PLANETA RICA', 'CANALETE', 'PUERTO ESCONDIDO', 'BUENAVISTA', 'LA APARTADA', 'AYAPEL', 'MONTELIBANO', 'SAN JOSE DE URE', 'PUERTO LIBERTADOR', 'TIERRALTA', 'VALENCIA', 'SAN CARLOS', 'PUEBLO NUEVO', 'CIENAGA DE ORO'].map(m => m.trim().toUpperCase());
export const sucreMunicipios = ['SINCELEJO', 'BUENAVISTA', 'CHALAN', 'COLOSO', 'COROZAL', 'GALERAS', 'LA UNION', 'LOS PALMITOS', 'MAJAGUAL', 'MORROA', 'OVEJAS', 'MUESTRAS', 'SAN JUAN DE BETULIA', 'SAN MARCOS', 'SAN ONOFRE', 'SAN PEDRO', 'DESDE', 'SUCRE', 'TOLU', 'TOLUVIEJO', 'BETULIA'].map(m => m.trim().toUpperCase());
export const atlanticoMunicipios = ['BARRANQUILLA', 'BARANOA', 'CAMPO DE LA CRUZ', 'CANDELARIA', 'GALAPA', 'JUAN DE ACOSTA', 'LURUACO', 'MALAMBO', 'MANATI', 'PALMAR DE VARELA', 'PIOJO', 'POLO NUEVO', 'PONEDERA', 'PUERTO COLOMBIA', 'REPELON', 'SABANAGRANDE', 'SABANALARGA', 'SANTA LUCIA', 'SANTO TOMAS', 'SOLEDAD', 'SUAN', 'TUBARA', 'USIACURI'].map(m => m.trim().toUpperCase());
export const magdalenaMunicipios = ['SANTA MARTA', 'ALGARROBO', 'ARACATACA', 'ARIGUANI', 'CERRO SAN ANTONIO', 'CHIVOLO', 'CIENAGA', 'CONCORDIA', 'EL BANCO', 'EL PEÑON', 'EL RETEN', 'FUNDACION', 'GUAMAL', 'NUEVA GRANADA', 'PEDRAZA', 'PIJIÑO DEL CARMEN', 'PIVIJAY', 'PLATO', 'PUEBLOVIEJO', 'REMOLINO', 'SABANAS DE SAN ANGEL', 'SALAMINA', 'SAN SEBASTIAN DE BUENAVISTA', 'SAN ZENON', 'SANTA ANA', 'SANTA BARBARA DE PINTO', 'SITIONUEVO', 'TENERIFE', 'ZAPAYAN'].map(m => m.trim().toUpperCase());
export const centralMunicipios = ['RONDA P1', 'RONDA P2', 'RONDA P7', 'CANAPOTE', 'SAN FERNANDO', 'CENTRAL'].map(m => m.trim().toUpperCase());


export const getRegionalInfoByMunicipio = (municipio?: string): { color: string; initials: string; name: string } => {
    if (!municipio) return { color: 'bg-gray-400', initials: '??', name: 'Indefinido' };

    const municipioUpper = municipio.toUpperCase();

    // Check inside subregions for Bolivar
    if (bolivarSurMunicipios.includes(municipioUpper)) return { ...regions[3].subRegions![2], color: `bg-${regions[3].color}-500`, name: 'Bolívar Sur' };
    if (bolivarCentroMunicipios.includes(municipioUpper)) return { ...regions[3].subRegions![1], color: `bg-${regions[3].color}-500`, name: 'Bolívar Centro' };
    if (bolivarNorteMunicipios.includes(municipioUpper)) return { ...regions[3].subRegions![0], color: `bg-${regions[3].color}-500`, name: 'Bolívar Norte' };

    // Check inside subregions for Cordoba
    if (cordobaBajoSinuMunicipios.includes(municipioUpper)) return { ...regions[4].subRegions![0], color: `bg-${regions[4].color}-500`, name: 'Córdoba Bajo Sinú' };
    if (cordobaAltoSinuMunicipios.includes(municipioUpper)) return { ...regions[4].subRegions![1], color: `bg-${regions[4].color}-500`, name: 'Córdoba Alto Sinú' };
    
    // Check main regions by municipality list
    if (atlanticoMunicipios.includes(municipioUpper)) return { ...regions[1], color: `bg-${regions[1].color}-500`};
    if (magdalenaMunicipios.includes(municipioUpper)) return { ...regions[2], color: `bg-${regions[2].color}-500`};
    if (centralMunicipios.includes(municipioUpper)) return { ...regions[5], color: `bg-${regions[5].color}-500`};
    if (sucreMunicipios.includes(municipioUpper)) return { ...regions[6], color: `bg-${regions[6].color}-500`};

    // Find regional by direct match
    const regional = regions.find(r => r.name === municipioUpper.toUpperCase() || r.slug.toUpperCase() === municipioUpper.toUpperCase());
    if (regional && regional.initials) {
        return { color: `bg-${regional.color}-500`, initials: regional.initials, name: regional.name };
    }
    
    // Default fallback
    return { color: 'bg-gray-400', initials: '??', name: 'Indefinido' };
};

export const getRegionalNameByMunicipio = (municipio?: string): string => {
    if (!municipio) return '';
    const info = getRegionalInfoByMunicipio(municipio);
    return info.name !== 'Indefinido' ? info.name.toUpperCase() : '';
};

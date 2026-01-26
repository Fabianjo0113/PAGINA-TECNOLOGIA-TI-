
"use client";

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
    if (bolivarSurMunicipios.includes(municipioUpper)) return { ...regions.find(r => r.slug === 'bolivar')!.subRegions![2], color: `bg-${regions.find(r => r.slug === 'bolivar')!.color}-500`, name: 'Bolívar Sur' };
    if (bolivarCentroMunicipios.includes(municipioUpper)) return { ...regions.find(r => r.slug === 'bolivar')!.subRegions![1], color: `bg-${regions.find(r => r.slug === 'bolivar')!.color}-500`, name: 'Bolívar Centro' };
    if (bolivarNorteMunicipios.includes(municipioUpper)) return { ...regions.find(r => r.slug === 'bolivar')!.subRegions![0], color: `bg-${regions.find(r => r.slug === 'bolivar')!.color}-500`, name: 'Bolívar Norte' };

    // Check inside subregions for Cordoba
    if (cordobaBajoSinuMunicipios.includes(municipioUpper)) return { ...regions.find(r => r.slug === 'cordoba')!.subRegions![0], color: `bg-${regions.find(r => r.slug === 'cordoba')!.color}-500`, name: 'Córdoba Bajo Sinú' };
    if (cordobaAltoSinuMunicipios.includes(municipioUpper)) return { ...regions.find(r => r.slug === 'cordoba')!.subRegions![1], color: `bg-${regions.find(r => r.slug === 'cordoba')!.color}-500`, name: 'Córdoba Alto Sinú' };
    
    // Check for other main regions
    if (atlanticoMunicipios.includes(municipioUpper)) {
        const region = regions.find(r => r.slug === 'atlantico');
        return { ...region!, color: `bg-${region!.color}-500` };
    }
    if (magdalenaMunicipios.includes(municipioUpper)) {
        const region = regions.find(r => r.slug === 'magdalena');
        return { ...region!, color: `bg-${region!.color}-500` };
    }
    if (centralMunicipios.includes(municipioUpper)) {
        const region = regions.find(r => r.slug === 'central');
        return { ...region!, color: `bg-${region!.color}-500` };
    }
    if (sucreMunicipios.includes(municipioUpper)) {
        const region = regions.find(r => r.slug === 'sucre');
        return { ...region!, color: `bg-${region!.color}-500` };
    }

    return { color: 'bg-gray-400', initials: '??', name: 'Indefinido' };
};

    


export const viaticoDescriptionOptions = [
  {
    label: "Mantenimiento preventivo (Completo)",
    value: "Solicitud de Viáticos para Mantenimiento preventivo de Equipos de Cómputo. Ruta: Programada por el área de TI, Incluye: Transporte intermunicipal y urbano, Viáticos pernoctados y sin pernotar, Alimentación",
    icon: "🔧",
    type: 'intermunicipal' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Revisión técnica (Completo)",
    value: "Solicitud de Viáticos para revisión técnica. Tipo de actividad: Ruta: Programada por el área de TI. Incluye: Transporte intermunicipal y urbano, Viáticos pernoctados y sin pernotar, Alimentación",
    icon: "📋",
    type: 'intermunicipal' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Reunión en Nivel Central (Completo)",
    value: "Solicitud de Viáticos para Reunión en Nivel Central. Tipo de actividad: Reunión administrativa o estratégica. Destino: Transporte intermunicipal y urbano, Viáticos pernoctados y sin pernotar, Alimentación",
    icon: "🏢",
    type: 'interregional' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Reunión en Oficina Regional (Completo)",
    value: "Solicitud de Viáticos para Reunión en Oficina Regional. Tipo de actividad: Reunión operativa o de coordinación. Destino: Oficina regional. Incluye: Transporte intermunicipal y urbano, Viáticos pernoctados y sin pernotar, Alimentación",
    icon: "🤝",
    type: 'interregional' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Entrega o Retiro de Equipos (Completo)",
    value: "Solicitud de Viáticos para Entrega o Retiro de Equipos. Tipo de actividad: Logística de equipos TI. Ruta: Programada por el área de TI. Incluye: Transporte intermunicipal y urbano, Viáticos pernoctados y sin pernotar, Alimentación",
    icon: "📦",
    type: 'intermunicipal' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Acompañamiento Técnico (Completo)",
    value: "Solicitud de Viáticos para Acompañamiento Técnico en municipio. Ruta: Programada por el área de TI. Incluye: Transporte intermunicipal y urbano, Viáticos pernoctados y sin pernotar, Alimentación",
    icon: "🧑‍🔧",
    type: 'intermunicipal' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Mantenimiento preventivo (Básico)",
    value: "Solicitud de Viáticos para Mantenimiento preventivo de Equipos de Cómputo. Ruta: Programada por el área de TI. Incluye: Transporte intermunicipal, Viáticos sin pernotar",
    icon: "🔧",
    type: 'intermunicipal' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Revisión técnica (Básico)",
    value: "Solicitud de Viáticos para revisión técnica. Tipo de actividad: Ruta: Programada por el área de TI. Incluye: Transporte intermunicipal, Viáticos sin pernotar",
    icon: "📋",
    type: 'intermunicipal' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Reunión en Nivel Central (Básico)",
    value: "Solicitud de Viáticos para Reunión en Nivel Central. Tipo de actividad: Reunión administrativa o estratégica. Destino: Oficina central. Incluye: Transporte intermunicipal, Viáticos sin pernotar",
    icon: "🏢",
    type: 'interregional' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Reunión en Oficina Regional (Básico)",
    value: "Solicitud de Viáticos para Reunión en Oficina Regional. Tipo de actividad: Reunión operativa o de coordinación. Destino: Oficina regional. Incluye: Transporte intermunicipal, Viáticos sin pernotar",
    icon: "🤝",
    type: 'interregional' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Entrega o Retiro de Equipos (Básico)",
    value: "Solicitud de Viáticos para Entrega o Retiro de Equipos. Tipo de actividad: Logística de equipos TI. Ruta: Programada por el área de TI. Incluye: Transporte intermunicipal, Viáticos sin pernotar",
    icon: "📦",
    type: 'intermunicipal' as 'intermunicipal' | 'interregional'
  },
  {
    label: "Acompañamiento Técnico (Básico)",
    value: "Solicitud de Viáticos para Acompañamiento Técnico en municipio. Ruta: Programada por el área de TI. Incluye: Transporte intermunicipal, Viáticos sin pernotar",
    icon: "🧑‍🔧",
    type: 'intermunicipal' as 'intermunicipal' | 'interregional'
  }
];


export const viaticosData = [
  // BOLIVAR NORTE
  { id: 'cartagena-bolivar-norte', municipio: "CARTAGENA", section: "BOLIVAR NORTE", diasMaximos: 5, cartagena: [], barranquilla: [150000, 110000, 140000], santaMarta: [150000, 110000, 160000], monteria: [150000, 110000, 180000], sincelejo: [150000, 110000, 160000], elCarmen: [150000, 110000, 120000], magangue: [150000, 110000, 180000] },
  { id: 'turbaco-bolivar-norte', municipio: "TURBACO", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [undefined, 30000, 32000] },
  { id: 'turbana-bolivar-norte', municipio: "TURBANA", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [100000, 30000, 38000] },
  { id: 'arjona-bolivar-norte', municipio: "ARJONA", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [100000, 30000, 46000] },
  { id: 'villanueva-bolivar-norte', municipio: "VILLANUEVA", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [100000, 30000, 52000] },
  { id: 'san-cristobal-bolivar-norte', municipio: "SAN CRISTOBAL", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [100000, 30000, 95000] },
  { id: 'santa-rosa-bolivar-norte', municipio: "SANTA ROSA", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [100000, 30000, 45000] },
  { id: 'mahates-bolivar-norte', municipio: "MAHATES", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [100000, 30000, 63000] },
  { id: 'maria-la-baja-bolivar-norte', municipio: "MARIA LA BAJA", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [100000, 30000, 70000] },
  { id: 'san-estanislao-bolivar-norte', municipio: "SAN ESTANISLAO", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [100000, 30000, 77000] },
  { id: 'soplaviento-bolivar-norte', municipio: "SOPLAVIENTO", section: "BOLIVAR NORTE", diasMaximos: 3, cartagena: [100000, 30000, 84000] },

  // BOLIVAR CENTRO
  { id: 'el-carmen-de-bolivar-bolivar-centro', municipio: "EL CARMEN DE BOLIVAR", section: "BOLIVAR CENTRO", diasMaximos: 5, cartagena: [200000, 110000, 120000], barranquilla: [150000, 110000, 120000], santaMarta: [150000, 110000, 150000], monteria: [150000, 110000, 100000], sincelejo: [150000, 110000, 80000], elCarmen: [], magangue: [150000, 110000, 80000] },
  { id: 'san-juan-nepomuceno-bolivar-centro', municipio: "SAN JUAN NEPOMUCENO", section: "BOLIVAR CENTRO", diasMaximos: 3, cartagena: [200000, 110000, 100000], elCarmen: [100000, 30000, 40000] },
  { id: 'san-jacinto-bolivar-centro', municipio: "SAN JACINTO", section: "BOLIVAR CENTRO", diasMaximos: 3, cartagena: [200000, 110000, 115000], elCarmen: [100000, 30000, 30000] },
  { id: 'cordoba-bolivar-centro', municipio: "CORDOBA", section: "BOLIVAR CENTRO", diasMaximos: 3, cartagena: [200000, 110000, 160000], elCarmen: [100000, 30000, 75000] },
  { id: 'zambrano-bolivar-centro', municipio: "ZAMBRANO", section: "BOLIVAR CENTRO", diasMaximos: 3, cartagena: [200000, 110000, 160000], elCarmen: [100000, 30000, 66000] },
  { id: 'el-guamo-bolivar-centro', municipio: "EL GUAMO", section: "BOLIVAR CENTRO", diasMaximos: 3, cartagena: [200000, 110000, 90000], elCarmen: [100000, 30000, 75000] },
  { id: 'calamar-bolivar-centro', municipio: "CALAMAR", section: "BOLIVAR CENTRO", diasMaximos: 3, cartagena: [200000, 110000, 110000], elCarmen: [100000, 30000, 100000] },
  { id: 'arroyo-hondo-bolivar-centro', municipio: "ARROYO HONDO", section: "BOLIVAR CENTRO", diasMaximos: 3, cartagena: [200000, 110000, 130000], elCarmen: [100000, 30000, 120000] },
  
  // BOLIVAR SUR
  { id: 'magangue-bolivar-sur', municipio: "MAGANGUE", section: "BOLIVAR SUR", diasMaximos: 5, cartagena: [200000, 110000, 180000], barranquilla: [150000, 110000, 120000], santaMarta: [150000, 110000, 160000], monteria: [150000, 110000, 100000], sincelejo: [150000, 110000, 70000], elCarmen: [150000, 110000, 80000], magangue: [] },
  { id: 'barranco-de-loba-bolivar-sur', municipio: "BARRANCO DE LOBA", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 148000] },
  { id: 'altos-del-rosario-bolivar-sur', municipio: "ALTOS DEL ROSARIO", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 180000] },
  { id: 'mompos-bolivar-sur', municipio: "MOMPOS", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 70000] },
  { id: 'hatillo-de-loba-bolivar-sur', municipio: "HATILLO DE LOBA", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 148000] },
  { id: 'rio-viejo-bolivar-sur', municipio: "RIO VIEJO", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 240000] },
  { id: 'talaigua-nuevo-bolivar-sur', municipio: "TALAIGUA NUEVO", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 60000] },
  { id: 'cicuco-bolivar-sur', municipio: "CICUCO", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 60000] },
  { id: 'el-penon-bolivar-sur', municipio: "EL PEÑON", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 148000] },
  { id: 'pinillos-bolivar-sur', municipio: "PINILLOS", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 80000] },
  { id: 'montecristo-bolivar-sur', municipio: "MONTECRISTO", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 160000] },
  { id: 'tiquisio-bolivar-sur', municipio: "TIQUISIO", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 180000] },
  { id: 'norosi-bolivar-sur', municipio: "NOROSI", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 270000] },
  { id: 'simiti-bolivar-sur', municipio: "SIMITI", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 310000] },
  { id: 'regidor-bolivar-sur', municipio: "REGIDOR", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 240000] },
  { id: 'achi-bolivar-sur', municipio: "ACHI", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 130000] },
  { id: 'san-jacinto-del-cauca-bolivar-sur', municipio: "SAN JACINTO DEL CAUCA", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 190000] },
  { id: 'margarita-bolivar-sur', municipio: "MARGARITA", section: "BOLIVAR SUR", diasMaximos: 3, magangue: [100000, 30000, 130000] },
  
  // ATLANTICO
  { id: 'barranquilla-atlantico', municipio: "BARRANQUILLA", section: "ATLANTICO", diasMaximos: 5, cartagena: [200000, 110000, 140000], barranquilla: [], santaMarta: [150000, 110000, 50000], monteria: [150000, 110000, 150000], sincelejo: [150000, 110000, 110000], elCarmen: [150000, 110000, 120000], magangue: [150000, 110000, 160000] },
  { id: 'campo-de-la-cruz-atlantico', municipio: "CAMPO DE LA CRUZ", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 60000] },
  { id: 'candelaria-atlantico', municipio: "CANDELARIA", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 60000] },
  { id: 'galapa-atlantico', municipio: "GALAPA", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 30000] },
  { id: 'juan-de-acosta-atlantico', municipio: "JUAN DE ACOSTA", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 38000] },
  { id: 'malambo-atlantico', municipio: "MALAMBO", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 25000] },
  { id: 'manati-atlantico', municipio: "MANATI", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 80000] },
  { id: 'sabanagrande-atlantico', municipio: "SABANAGRANDE", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 30000] },
  { id: 'soledad-atlantico', municipio: "SOLEDAD", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 25000] },
  { id: 'sabanalarga-atlantico', municipio: "SABANALARGA", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 45000] },
  { id: 'baranoa-atlantico', municipio: "BARANOA", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 45000] },
  { id: 'suan-atlantico', municipio: "SUAN", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 80000] },
  { id: 'santo-tomas-atlantico', municipio: "SANTO TOMAS", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 45000] },
  { id: 'repelon-atlantico', municipio: "REPELON", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 100000] },
  { id: 'piojo-atlantico', municipio: "PIOJO", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 100000] },
  { id: 'polonuevo-atlantico', municipio: "POLONUEVO", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 100000] },
  { id: 'ponedera-atlantico', municipio: "PONEDERA", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 100000] },
  { id: 'puerto-colombia-atlantico', municipio: "PUERTO COLOMBIA", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 30000] },
  { id: 'santa-lucia-atlantico', municipio: "SANTA LUCIA", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 100000] },
  { id: 'tubara-atlantico', municipio: "TUBARA", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 100000] },
  { id: 'usiacuri-atlantico', municipio: "USIACURI", section: "ATLANTICO", diasMaximos: 3, barranquilla: [100000, 30000, 100000] },

  // MAGDALENA
  { id: 'santa-marta-magdalena', municipio: "SANTA MARTA", section: "MAGDALENA", diasMaximos: 5, cartagena: [200000, 110000, 160000], barranquilla: [150000, 110000, 50000], santaMarta: [], monteria: [150000, 110000, 200000], sincelejo: [150000, 110000, 150000], elCarmen: [150000, 110000, 150000], magangue: [150000, 110000, 180000] },
  { id: 'cienaga-magdalena', municipio: "CIENAGA", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 50000] },
  { id: 'puebloviejo-magdalena', municipio: "PUEBLOVIEJO", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 50000] },
  { id: 'zona-bananera-magdalena', municipio: "ZONA BANANERA", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 80000] },
  { id: 'fundacion-magdalena', municipio: "FUNDACION", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 100000] },
  { id: 'aracataca-magdalena', municipio: "ARACATACA", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 130000] },
  { id: 'el-reten-magdalena', municipio: "EL RETEN", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 130000] },
  { id: 'pivijay-magdalena', municipio: "PIVIJAY", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 130000] },
  { id: 'algarrobo-magdalena', municipio: "ALGARROBO", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 140000] },
  { id: 'sabanas-de-san-angel-magdalena', municipio: "SABANAS DE SAN ANGEL", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 140000] },
  { id: 'ariguani-magdalena', municipio: "ARIGUANI", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 160000] },
  { id: 'plato-magdalena', municipio: "PLATO", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 180000] },
  { id: 'chibolo-magdalena', municipio: "CHIBOLO", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 180000] },
  { id: 'tenerife-magdalena', municipio: "TENERIFE", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 180000] },
  { id: 'el-banco-magdalena', municipio: "EL BANCO", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 180000] },
  { id: 'san-sebastian-magdalena', municipio: "SAN SEBASTIAN", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 180000] },
  { id: 'guamal-magdalena', municipio: "GUAMAL", section: "MAGDALENA", diasMaximos: 3, santaMarta: [100000, 30000, 180000] },
  { id: 'valledupar-magdalena', municipio: "VALLEDUPAR", section: "MAGDALENA", diasMaximos: 5, santaMarta: [150000, 110000, 170000] },

  // BOGOTA
  { id: 'bogota-bogota', municipio: "BOGOTA", section: "BOGOTA", diasMaximos: 5, cartagena: [250000, 110000, 0], barranquilla: [250000, 110000, 0], santaMarta: [250000, 110000, 0], monteria: [250000, 110000, 0], sincelejo: [250000, 110000, 0], elCarmen: [250000, 110000, 0], magangue: [250000, 110000, 0] },

  // SUCRE
  { id: 'sincelejo-sucre', municipio: "SINCELEJO", section: "SUCRE", diasMaximos: 5, cartagena: [200000, 110000, 160000], barranquilla: [150000, 110000, 110000], santaMarta: [150000, 110000, 150000], monteria: [150000, 110000, 80000], sincelejo: [], elCarmen: [150000, 110000, 80000], magangue: [150000, 110000, 70000] },
  { id: 'corozal-sucre', municipio: "COROZAL", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 25000] },
  { id: 'los-palmitos-sucre', municipio: "LOS PALMITOS", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 40000] },
  { id: 'morroa-sucre', municipio: "MORROA", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 25000] },
  { id: 'ovejas-sucre', municipio: "OVEJAS", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 50000] },
  { id: 'san-juan-de-betulia-sucre', municipio: "SAN JUAN DE BETULIA", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 100000] },
  { id: 'san-pedro-sucre', municipio: "SAN PEDRO", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 70000] },
  { id: 'san-onofre-sucre', municipio: "SAN ONOFRE", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 120000] },
  { id: 'sampues-sucre', municipio: "SAMPUES", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 40000] },
  { id: 'tolu-sucre', municipio: "TOLU", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 70000] },
  { id: 'toluviejo-sucre', municipio: "TOLUVIEJO", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 100000] },
  { id: 'galeras-sucre', municipio: "GALERAS", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 120000] },
  { id: 'la-union-sucre', municipio: "LA UNION", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 120000] },
  { id: 'majagual-sucre', municipio: "MAJAGUAL", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 245000] },
  { id: 'san-marcos-sucre', municipio: "SAN MARCOS", section: "SUCRE", diasMaximos: 3, sincelejo: [100000, 30000, 150000] },

  // CORDOBA
  { id: 'monteria-cordoba', municipio: "MONTERIA", section: "CORDOBA", diasMaximos: 5, cartagena: [200000, 110000, 180000], barranquilla: [150000, 110000, 150000], santaMarta: [150000, 110000, 200000], monteria: [], sincelejo: [150000, 110000, 80000], elCarmen: [150000, 110000, 100000], magangue: [150000, 110000, 100000] },
  { id: 'sahagun-cordoba', municipio: "SAHAGUN", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 50000] },
  { id: 'san-andres-sotavento-cordoba', municipio: "SAN ANDRES SOTAVENTO", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 125000] },
  { id: 'san-antero-cordoba', municipio: "SAN ANTERO", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 80000] },
  { id: 'san-carlos-cordoba', municipio: "SAN CARLOS", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 72000] },
  { id: 'san-pelayo-cordoba', municipio: "SAN PELAYO", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 30000] },
  { id: 'cerete-cordoba', municipio: "CERETE", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 42000] },
  { id: 'chima-cordoba', municipio: "CHIMA", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 120000] },
  { id: 'chinu-cordoba', municipio: "CHINU", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 120000] },
  { id: 'cienaga-de-oro-cordoba', municipio: "CIENAGA DE ORO", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 50000] },
  { id: 'cotorra-cordoba', municipio: "COTORRA", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 120000] },
  { id: 'la-apartada-cordoba', municipio: "LA APARTADA", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 180000] },
  { id: 'los-cordobas-cordoba', municipio: "LOS CORDOBAS", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 135000] },
  { id: 'momil-cordoba', municipio: "MOMIL", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 135000] },
  { id: 'montelibano-cordoba', municipio: "MONTELIBANO", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 140000] },
  { id: 'pueblo-nuevo-cordoba', municipio: "PUEBLO NUEVO", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 130000] },
  { id: 'puerto-escondido-cordoba', municipio: "PUERTO ESCONDIDO", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 80000] },
  { id: 'puerto-libertador-cordoba', municipio: "PUERTO LIBERTADOR", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 160000] },
  { id: 'purisima-cordoba', municipio: "PURISIMA", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 70000] },
  { id: 'tuchin-cordoba', municipio: "TUCHIN", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 120000] },
  { id: 'valencia-cordoba', municipio: "VALENCIA", section: "CORDOBA", diasMaximos: 3, monteria: [100000, 30000, 180000] },
];

export const transporteUrbanoData = [
  { ciudad: 'CARTAGENA', valorDiario: 30000, trasladoAeropuerto: 40000 },
  { ciudad: 'BARRANQUILLA', valorDiario: 30000, trasladoAeropuerto: null },
  { ciudad: 'CARMEN DE BOLIVAR', valorDiario: 15000, trasladoAeropuerto: null },
  { ciudad: 'MAGANGUE', valorDiario: 15000, trasladoAeropuerto: null },
  { ciudad: 'SINCELEJO', valorDiario: 20000, trasladoAeropuerto: null },
  { ciudad: 'SANTA MARTA', valorDiario: 20000, trasladoAeropuerto: null },
  { ciudad: 'MONTERIA', valorDiario: 20000, trasladoAeropuerto: 40000 },
  { ciudad: 'BOGOTA', valorDiario: 50000, trasladoAeropuerto: 50000 },
  { ciudad: 'MUNICIPIOS', valorDiario: 10000, trasladoAeropuerto: null },
];

export const alimentacionData = [
  { ciudad: 'CARTAGENA', valorDiario: 20000 },
  { ciudad: 'BARRANQUILLA', valorDiario: 20000 },
  { ciudad: 'CARMEN DE BOLIVAR', valorDiario: 20000 },
  { ciudad: 'MAGANGUE', valorDiario: 20000 },
  { ciudad: 'SINCELEJO', valorDiario: 20000 },
  { ciudad: 'SANTA MARTA', valorDiario: 20000 },
  { ciudad: 'MONTERIA', valorDiario: 20000 },
  { ciudad: 'BOGOTA', valorDiario: 60000 },
  { ciudad: 'MUNICIPIOS', valorDiario: 30000 },
];

export type CityKey = 'cartagena' | 'barranquilla' | 'santaMarta' | 'monteria' | 'sincelejo' | 'elCarmen' | 'magangue';
export type RateTuple = { pernoctado?: number, sinPernotar?: number, transporte?: number, diasMaximos?: number };

const cityMap: { [key: string]: CityKey } = {
    CARTAGENA: 'cartagena',
    BARRANQUILLA: 'barranquilla',
    'SANTA MARTA': 'santaMarta',
    MONTERIA: 'monteria',
    SINCELEJO: 'sincelejo',
    'EL CARMEN': 'elCarmen',
    'EL CARMEN DE BOLIVAR': 'elCarmen',
    MAGANGUE: 'magangue',
};

const HUB_MUNICIPIO = 'MAGANGUE'; // Define a primary hub for indirect routes

export function getViaticoRates(municipioA: string, municipioB: string, dynamicData: any[]): RateTuple | null {
    const aUpper = municipioA?.trim().toUpperCase();
    const bUpper = municipioB?.trim().toUpperCase();

    if (!aUpper || !bUpper) return null;
    
    const combinedViaticosData = [...dynamicData];
    const dynamicMunicipios = new Set(dynamicData.map(d => d.municipio.toUpperCase()));
    viaticosData.forEach(staticItem => {
        if (!dynamicMunicipios.has(staticItem.municipio.toUpperCase())) {
            combinedViaticosData.push(staticItem);
        }
    });

    const getRatesFromEntry = (entry: any, hubKey: CityKey): RateTuple | null => {
        const rates = entry[hubKey as keyof typeof entry] as unknown as [number, number, number] | undefined;
        if (Array.isArray(rates) && rates.length > 0) {
            return { pernoctado: rates[0], sinPernotar: rates[1], transporte: rates[2], diasMaximos: entry.diasMaximos };
        }
        return { diasMaximos: entry.diasMaximos };
    };
    
    // --- 1. Direct Route Check (A is a Hub) ---
    const hubKeyA = cityMap[aUpper];
    if (hubKeyA) {
        const entryB = combinedViaticosData.find(item => item.municipio.toUpperCase() === bUpper);
        if (entryB) {
            const rates = getRatesFromEntry(entryB, hubKeyA);
            if (rates && rates.transporte !== undefined) return rates;
        }
    }

    // --- 2. Direct Route Check (B is a Hub) ---
    const hubKeyB = cityMap[bUpper];
    if (hubKeyB) {
        const entryA = combinedViaticosData.find(item => item.municipio.toUpperCase() === aUpper);
        if (entryA) {
            const rates = getRatesFromEntry(entryA, hubKeyB);
            if (rates && rates.transporte !== undefined) return rates;
        }
    }
    
    // --- 3. Indirect Route through a Primary Hub (e.g., Magangué) ---
    const hubKeyMagangue = cityMap[HUB_MUNICIPIO];
    const entryA_fromHub = combinedViaticosData.find(item => item.municipio.toUpperCase() === aUpper);
    const entryB_fromHub = combinedViaticosData.find(item => item.municipio.toUpperCase() === bUpper);

    if (entryA_fromHub && entryB_fromHub) {
        const ratesB = getRatesFromEntry(entryB_fromHub, hubKeyMagangue);
        if (ratesB && ratesB.transporte !== undefined) {
             return { ...ratesB, diasMaximos: entryB_fromHub.diasMaximos };
        }
        const ratesA = getRatesFromEntry(entryA_fromHub, hubKeyMagangue);
        if (ratesA && ratesA.transporte !== undefined) {
             return { ...ratesA, diasMaximos: entryA_fromHub.diasMaximos };
        }
    }
    
    // Fallback for any other case
    const fallbackEntry = combinedViaticosData.find(item => item.municipio.toUpperCase() === bUpper);
    return fallbackEntry ? { diasMaximos: fallbackEntry.diasMaximos } : { diasMaximos: 3 };
}

export const auxiliaresPorRegional: { [key: string]: string } = {
    'ATLANTICO': 'Rafael Ricardo Buelvas Canoles',
    'MAGDALENA': 'Elkin Damian Gomez Fuentes',
    'BOLIVAR NORTE': 'Luis Angel Chiquillo Ruiz',
    'BOLIVAR CENTRO': 'Kevin Andres Julio Ramos',
    'BOLIVAR SUR': 'Fabian Jose Carbal Gonzalez',
    'CORDOBA BAJO SINU': 'Jairo David Ayala Parra',
    'CORDOBA ALTO SINU': 'Jose David Velasquez Anaya',
    'CENTRAL': 'Ibrahim David Bello Espinosa / David Alberto Thomas Muñoz',
    'SUCRE': 'Jose Gregorio Dominguez Madera',
};

    


export const viaticosData = [
  { municipio: "MAGANGUE", cartagena: [200000, 110000, 180000], barranquilla: [150000, 110000, 120000], santaMarta: [150000, 110000, 160000], monteria: [150000, 110000, 100000], sincelejo: [150000, 110000, 70000], elCarmen: [150000, 110000, 80000], magangue: [] },
  { municipio: "BARRANCO DE LOBA", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 148000] },
  { municipio: "ALTO DEL ROSARIO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 148000] },
  { municipio: "MOMPOS", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 70000] },
  { municipio: "HATILLO DE LOBA", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 148000] },
  { municipio: "RIO VIEJO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 240000] },
  { municipio: "TALAIGUA NUEVO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 60000] },
  { municipio: "CICUCO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 60000] },
  { municipio: "EL PEÑON", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 148000] },
  { municipio: "PINILLOS", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 80000] },
  { municipio: "MONTECRISTO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 160000] },
  { municipio: "TIQUISIO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 160000] },
  { municipio: "NOROSI", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 270000] },
  { municipio: "SIMITI", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 310000] },
  { municipio: "REGIDOR", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 240000] },
  { municipio: "ACHI", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 130000] },
  { municipio: "SAN JACINTO DEL CAUCA", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [], sincelejo: [], elCarmen: [], magangue: [100000, 30000, 190000] },
];

export type CityKey = 'cartagena' | 'barranquilla' | 'santaMarta' | 'monteria' | 'sincelejo' | 'elCarmen' | 'magangue';
export type RateTuple = [number, number, number]; // [pernoctado, sinPernoctar, transporte]

const cityMap: { [key: string]: CityKey } = {
    CARTAGENA: 'cartagena',
    BARRANQUILLA: 'barranquilla',
    'SANTA MARTA': 'santaMarta',
    MONTERIA: 'monteria',
    SINCELEJO: 'sincelejo',
    'EL CARMEN': 'elCarmen',
    MAGANGUE: 'magangue',
};

export function getViaticoRates(municipio: string, ciudadDestino: string): RateTuple | null {
    const municipioUpper = municipio.toUpperCase();
    const destinoUpper = ciudadDestino.toUpperCase();

    const cityKey = cityMap[destinoUpper];
    if (!cityKey) return null;

    const entry = viaticosData.find(item => item.municipio.toUpperCase() === municipioUpper);
    if (!entry || !(entry as any)[cityKey] || (entry as any)[cityKey].length === 0) {
        return null;
    }
    
    const rates = (entry as any)[cityKey] as unknown;
    if (Array.isArray(rates) && rates.length >= 3) {
      return rates as RateTuple;
    }

    return null;
}

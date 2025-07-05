
export const viaticosData = [
  { municipio: "MAGANGUE", cartagena: [200000, 110000, 180000], barranquilla: [150000, 110000, 120000], santaMarta: [150000, 110000, 160000], monteria: [150000, 110000, 100000] },
  { municipio: "BARRANCO DE LOBA", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "ALTO DEL ROSARIO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "MOMPOS", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "HATILLO DE LOBA", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "RIO VIEJO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "TALAIGUA NUEVO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "CICUCO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "EL PEÑON", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "PINILLOS", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "MONTECRISTO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "TIQUISIO", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "NOROSI", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "SIMITI", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "REGIDOR", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "ACHI", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
  { municipio: "SAN JACINTO DEL CAUCA", cartagena: [200000, 110000, 160000], barranquilla: [], santaMarta: [], monteria: [] },
];

export type CityKey = 'cartagena' | 'barranquilla' | 'santaMarta' | 'monteria';
export type RateTuple = [number, number, number]; // [pernoctado, sinPernoctar, transporte]

const cityMap: { [key: string]: CityKey } = {
    CARTAGENA: 'cartagena',
    BARRANQUILLA: 'barranquilla',
    'SANTA MARTA': 'santaMarta',
    MONTERIA: 'monteria',
};

export function getViaticoRates(municipio: string, ciudadDestino: string): RateTuple | null {
    const municipioUpper = municipio.toUpperCase();
    const destinoUpper = ciudadDestino.toUpperCase();

    const cityKey = cityMap[destinoUpper];
    if (!cityKey) return null;

    const entry = viaticosData.find(item => item.municipio.toUpperCase() === municipioUpper);
    if (!entry || !entry[cityKey] || entry[cityKey].length === 0) {
        return null;
    }
    
    const rates = entry[cityKey] as unknown;
    if (Array.isArray(rates) && rates.length >= 3) {
      return rates as RateTuple;
    }

    return null;
}

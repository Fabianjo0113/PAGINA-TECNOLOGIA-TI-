const admin = require('firebase-admin');
const fs = require('fs');
const csv = require('csv-parser');

// --- CONFIGURACIÓN ---
// IMPORTANTE:
// 1. Coloca este script en la raíz de tu proyecto.
// 2. Coloca el archivo CSV que quieres importar en la misma carpeta y renómbralo a 'import_inventario.csv'.
// 3. Descarga tu clave de servicio de Firebase y guárdala como 'serviceAccountKey.json' en la misma carpeta.
const ARCHIVO_CSV = 'import_inventario.csv'; 
const ARCHIVO_KEY = './serviceAccountKey.json'; 

// 1. Inicializar Firebase
try {
    const serviceAccount = require(ARCHIVO_KEY);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
} catch (error) {
    console.error("❌ Error de inicialización de Firebase. Asegúrate de que 'serviceAccountKey.json' existe y es válido.");
    process.exit(1);
}

const db = admin.firestore();
const batchSize = 400; // Límite de Firebase por lote
let batch = db.batch();
let contadorBatch = 0;
let totalSubidos = 0;

// Lista para almacenar las filas del CSV antes de procesar
const resultados = [];

console.log(`🔄 Leyendo archivo CSV '${ARCHIVO_CSV}'...`);

// Función auxiliar para limpiar datos vacíos o no válidos
function limpiar(val) {
  if (val === undefined || val === null || (typeof val === 'string' && (val.trim() === '' || ['nan', 'ninguna', 'no tiene', 'n/a', 'ninguno'].includes(val.trim().toLowerCase())))) {
    return null;
  }
  return String(val).trim();
}

// 2. Leer y Procesar el archivo CSV
fs.createReadStream(ARCHIVO_CSV)
  .pipe(csv({ separator: ';' })) // Asegúrate que tu CSV usa punto y coma como separador
  .on('data', (data) => resultados.push(data))
  .on('error', (error) => {
    console.error("❌ Error al leer el archivo CSV:", error.message);
    console.log("Asegúrate de que el archivo se llame 'import_inventario.csv' y esté en la raíz del proyecto.");
  })
  .on('end', async () => {
    console.log(`📂 Se encontraron ${resultados.length} filas. Iniciando carga a Firebase...`);

    for (let i = 0; i < resultados.length; i++) {
      const row = resultados[i];

      // --- A. PROCESAR EQUIPO PADRE ---
      let serialPadre = limpiar(row['No Serial']);
      const placaPadre = limpiar(row['Placa de Inventario']);

      if (!serialPadre && !placaPadre) {
        console.warn(`⚠️ Fila ${i + 2} omitida: Se requiere 'No Serial' o 'Placa de Inventario' para el equipo principal.`);
        continue;
      }
      
      // ID del documento: Prioriza placa, si no, serial. Limpio de caracteres inválidos.
      const docIdPadre = (placaPadre || serialPadre || `GEN-ID-${i}`).replace(/[^a-zA-Z0-9-_]/g, '').trim();
        if (!docIdPadre) {
             console.warn(`⚠️ Fila ${i + 2} omitida: No se pudo generar un ID de documento válido.`);
             continue;
        }

      const dispositivosAdicionales = [];

      // --- B. PROCESAR PERIFÉRICOS (HIJOS) ---
      const perifericosConfig = [
        { tipo: 'Monitor', marca: 'Monitor Marca', modelo: 'Monitor Modelo', serial: 'Monitor Serial', placa: 'Monitor Placa' },
        { tipo: 'Impresora', marca: 'Impresora Marca', modelo: 'Impresora Modelo', serial: 'Impresora Serial', placa: 'Impresora Placa' },
        { tipo: 'Escaner', marca: 'Escaner Marca', modelo: 'Escaner Modelo', serial: 'Escáner serial', placa: 'Escáner placa' },
        { tipo: 'Telefono IP', marca: 'Teléfono IP Marca', modelo: 'Teléfono IP', serial: 'Teléfono IP Serial', placa: 'Teléfono IP Placa' }
      ];

      for (const p of perifericosConfig) {
        let serialP = limpiar(row[p.serial]);
        let modeloP = limpiar(row[p.modelo]);
        
        if (serialP || modeloP) {
          const dataHijo = {
            serial: serialP || `SN-GEN-${i}-${p.tipo}`,
            tipo: p.tipo,
            marca: limpiar(row[p.marca]),
            modelo: modeloP,
            placa: limpiar(row[p.placa]),
          };
          dispositivosAdicionales.push(dataHijo);
        }
      }

      const dataPadre = {
        serial: serialPadre,
        placa: placaPadre,
        tipo: limpiar(row['Tipo de Activo']) || 'Equipo Principal',
        nombreEquipo: limpiar(row['Nombre']) || `${limpiar(row['Tipo de Activo'])} ${limpiar(row['Fabricante'])}`,
        marca: limpiar(row['Fabricante']),
        modelo: limpiar(row['Modelo']),
        
        usuarioAsignado: limpiar(row['Usuario']),
        cedula: limpiar(row['Cedula']),
        email: limpiar(row['Correo Electronico Responsable']),
        
        regional: limpiar(row['Regional']),
        ubicacion: limpiar(row['Sede']),
        area: limpiar(row['Area']),
        
        discoDuro: limpiar(row['Tamaño de Disco']),
        processorType: limpiar(row['Processor Type']),
        memoria: limpiar(row['Memoria']),
        sistemaOperativo: limpiar(row['Sistema operativo']),
        
        estado: 'ASIGNADO', // Estado inicial por defecto
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        dispositivosAdicionales: dispositivosAdicionales,
      };

      // Agregar Padre al Batch
      const refPadre = db.collection('inventario').doc(docIdPadre);
      batch.set(refPadre, dataPadre);
      contadorBatch++;

      // --- C. CONTROL DE LOTES (BATCH) ---
      if (contadorBatch >= batchSize) {
        await batch.commit();
        totalSubidos += contadorBatch;
        console.log(`⏳ Subidos ${totalSubidos} documentos...`);
        batch = db.batch(); // Reiniciar lote
        contadorBatch = 0;
      }
    }

    // Subir remanentes
    if (contadorBatch > 0) {
      await batch.commit();
      totalSubidos += contadorBatch;
    }

    console.log(`🎉 ¡ÉXITO! Migración completada. Total documentos creados/actualizados: ${totalSubidos}`);
  });

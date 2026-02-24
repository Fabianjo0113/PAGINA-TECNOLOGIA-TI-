
const admin = require('firebase-admin');
const fs = require('fs');
const csv = require('csv-parser');

console.log("1. --- INICIO DEL SCRIPT DE MIGRACIÓN ---");

// --- CONFIGURACIÓN ---
const ARCHIVO_CSV = 'datos.csv'; 
const ARCHIVO_KEY = './serviceAccountKey.json';

// Verificaciones previas
if (!fs.existsSync(ARCHIVO_CSV)) {
    console.error(`❌ ERROR FATAL: No se encuentra el archivo '${ARCHIVO_CSV}'.`);
    console.error("   Asegúrate de que el archivo esté en esta carpeta y se llame exactamente así.");
    process.exit(1); // Detiene la ejecución si el archivo no existe
}

if (!fs.existsSync(ARCHIVO_KEY)) {
    console.error(`❌ ERROR FATAL: No se encuentra la llave de servicio '${ARCHIVO_KEY}'.`);
    console.error("   Descárgala desde Firebase Console y colócala en la misma carpeta.");
    process.exit(1); // Detiene la ejecución si la llave no existe
}

console.log("2. Archivos de configuración encontrados. Conectando a Firebase...");

try {
    const serviceAccount = require(ARCHIVO_KEY);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
    console.log("3. ✅ Conectado a Firebase exitosamente.");
} catch (e) {
    console.error("❌ Error conectando a Firebase:", e.message);
    process.exit(1);
}

const db = admin.firestore();
const resultados = [];

console.log(`4. Leyendo archivo '${ARCHIVO_CSV}'...`);

fs.createReadStream(ARCHIVO_CSV)
  .pipe(csv({ separator: ';' })) // Tu separador es punto y coma
  .on('error', (err) => {
      console.error("❌ ERROR LEYENDO CSV:", err.message);
  })
  .on('data', (data) => {
      if (resultados.length === 0) {
          console.log("   -> Primera fila detectada! Ejemplo:", JSON.stringify(data).substring(0, 150) + "...");
      }
      resultados.push(data);
  })
  .on('end', async () => {
    console.log(`5. 📂 Lectura finalizada. Se encontraron ${resultados.length} filas.`);

    if (resultados.length === 0) {
        console.error("⚠️ El CSV parece estar vacío o el separador ';' no es correcto.");
        return;
    }

    console.log("6. Iniciando carga a la colección 'inventario'...");
    
    let batch = db.batch();
    let contadorBatch = 0;
    let totalSubidos = 0;

    // Función auxiliar de limpieza
    function limpiar(val) {
        if (!val || typeof val !== 'string' || val.trim() === '' || ['nan', 'ninguna', 'no tiene', 'n/a', 'ninguno'].includes(val.trim().toLowerCase())) return null;
        return val.trim();
    }

    for (let i = 0; i < resultados.length; i++) {
        const row = resultados[i];

        // --- A. PROCESAR EQUIPO PADRE ---
        let serialPadre = limpiar(row['No Serial']);
        let placaPadre = limpiar(row['Placa de Inventario']);

        if (!serialPadre && !placaPadre) {
            console.warn(`⚠️ Fila ${i + 2} omitida: Se requiere 'No Serial' o 'Placa de Inventario'.`);
            continue;
        }

        // ID del documento: Prioriza placa, si no, serial.
        const docIdPadre = (placaPadre || serialPadre).replace(/[^a-zA-Z0-9-_]/g, '').trim();
        if (!docIdPadre) {
            console.warn(`⚠️ Fila ${i + 2} omitida: No se pudo generar un ID válido para el documento.`);
            continue;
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
            
            estado: 'ASIGNADO',
            padreId: null, // Los padres no tienen padre
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        const refPadre = db.collection('inventario').doc(docIdPadre);
        batch.set(refPadre, dataPadre);
        contadorBatch++;

        // --- B. PROCESAR PERIFÉRICOS (HIJOS) ---
        const perifericosConfig = [
            { tipo: 'Monitor', marca: 'Monitor Marca', modelo: 'Monitor Modelo', serial: 'Monitor Serial', placa: 'Monitor Placa' },
            { tipo: 'Impresora', marca: 'Impresora Marca', modelo: 'Impresora Modelo', serial: 'Impresora Serial', placa: 'Impresora Placa' },
            { tipo: 'Escaner', marca: 'Escaner Marca', modelo: 'Escaner Modelo', serial: 'Escáner serial', placa: 'Escáner placa' },
            { tipo: 'Telefono IP', marca: 'Teléfono IP Marca', modelo: 'Teléfono IP', serial: 'Teléfono IP Serial', placa: 'Teléfono IP Placa' }
        ];

        for (const p of perifericosConfig) {
            let serialHijo = limpiar(row[p.serial]);
            let modeloHijo = limpiar(row[p.modelo]);

            if (serialHijo || modeloHijo) {
                if (!serialHijo) serialHijo = `SN-${docIdPadre}-${p.tipo}`;
                
                const docIdHijo = serialHijo.replace(/[^a-zA-Z0-9-_]/g, '').trim();
                if (!docIdHijo) continue;

                const dataHijo = {
                    serial: serialHijo,
                    placa: limpiar(row[p.placa]),
                    tipo: p.tipo,
                    marca: limpiar(row[p.marca]),
                    modelo: modeloHijo,
                    nombreEquipo: `${p.tipo} ${limpiar(row[p.marca]) || ''}`.trim(),
                    padreId: docIdPadre, // Vinculación clave
                    estado: 'ASIGNADO',
                    // Hereda datos del padre
                    usuarioAsignado: dataPadre.usuarioAsignado,
                    cedula: dataPadre.cedula,
                    email: dataPadre.email,
                    regional: dataPadre.regional,
                    ubicacion: dataPadre.ubicacion,
                    area: dataPadre.area,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                };
                
                const refHijo = db.collection('inventario').doc(docIdHijo);
                batch.set(refHijo, dataHijo);
                contadorBatch++;
            }
        }
        
        // --- C. CONTROL DE LOTES (BATCH) ---
        if (contadorBatch >= 400) { // Un poco menos del límite para estar seguros
            await batch.commit();
            totalSubidos += contadorBatch;
            console.log(`   -> Guardados ${totalSubidos} documentos...`);
            batch = db.batch();
            contadorBatch = 0;
        }
    }

    // Subir los registros restantes del último lote
    if (contadorBatch > 0) {
        await batch.commit();
        totalSubidos += contadorBatch;
    }

    console.log(`🎉 ¡ÉXITO! Migración completada. Total de documentos procesados: ${totalSubidos}`);
  });


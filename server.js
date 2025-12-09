// server.js (Versión FINAL: Usa ID_LIBRO y ID_DESTINATARIO de dos tablas)
import express from 'express';
import { Pool } from 'pg'; 
import dotenv from 'dotenv';
import { sendEmailWithAttachment } from './mailer.js'; 
import { createEncryptedPDFWithData, deleteFile } from './pdf_creator.js'; 

dotenv.config();

const app = express();
const port = 3000;

app.use(express.json());

// -------------------------------------------------------------------
// 🛠️ CONFIGURACIÓN DE POSTGRES
// -------------------------------------------------------------------

const pool = new Pool({
    user: process.env.PG_USER, 
    host: process.env.PG_HOST,
    database: process.env.PG_DATABASE, 
    password: process.env.PG_PASSWORD, 
    port: process.env.PG_PORT || 5432, 
});

pool.query('SELECT NOW()')
    .then(() => console.log('✅ [CONEXIÓN] Conexión exitosa a PostgreSQL.'))
    .catch(err => {
        console.error('❌ [CONEXIÓN] Fallo al conectar con PostgreSQL. Revisa tus credenciales en .env.');
        console.error(`Detalle: ${err.stack.split('\n')[0]}`);
    });


// -------------------------------------------------------------------
// 🔐 RUTA FINAL: CREAR PDF ENCRIPTADO Y ENVIAR
// Recibe dos IDs: ID del Libro y ID del Destinatario
// -------------------------------------------------------------------
app.get('/pdf/generar/:libroId/:destinatarioId', async (req, res) => {
    // Capturamos los dos IDs de la URL
    const libroId = req.params.libroId; 
    const destinatarioId = req.params.destinatarioId; 

    let destinatarios = ""; 
    let password = ""; 
    let libroData = {};
    let pdfPath = null; 

    try {
        // --- 1. CONSULTAR DATOS DEL LIBRO (Tabla libros) ---
        const libroResult = await pool.query(
            'SELECT titulo, autor, anio_publicacion FROM libros WHERE id = $1', 
            [libroId]
        );

        if (libroResult.rows.length === 0) {
            return res.status(404).send({ error: `Libro con ID ${libroId} no encontrado.` });
        }
        libroData = libroResult.rows[0];
        
        // --- 2. CONSULTAR DATOS DEL DESTINATARIO (Tabla destinatarios) ---
        const destResult = await pool.query(
            'SELECT correo, cedula, nombre FROM destinatarios WHERE id = $1',
            [destinatarioId]
        );

        if (destResult.rows.length === 0) {
            return res.status(404).send({ error: `Destinatario con ID ${destinatarioId} no encontrado.` });
        }
        
        const destData = destResult.rows[0];
        
        // 🚨 ASIGNACIÓN DE VARIABLES: CORREO y CÉDULA
        destinatarios = destData.correo; // Correo donde se enviará el reporte
        password = destData.cedula;      // Cédula usada como contraseña para encriptar
        const nombreDestinatario = destData.nombre;

        // 3. Crear el PDF encriptado (con la cédula del destinatario)
        pdfPath = await createEncryptedPDFWithData(libroId, password, libroData); 

        // 4. Enviar el correo con el PDF adjunto
        await sendEmailWithAttachment(
            destinatarios, 
            `Reporte Encriptado Libro #${libroId}: ${libroData.titulo}`,
            `Estimado ${nombreDestinatario},\n\nAdjunto encontrarás el reporte del libro #${libroId}: ${libroData.titulo}.
            
            IMPORTANTE: La contraseña para abrir el PDF es tu Cédula: ${password}`,
            pdfPath
        );

        // 5. LIMPIAR: Eliminar el archivo PDF temporal
        deleteFile(pdfPath); 
        pdfPath = null; 

        res.status(200).send({
            mensaje: `PDF enviado con éxito al destinatario #${destinatarioId} (${destinatarios})`,
            libro: libroData.titulo,
            contraseña_usada: password
        });

    } catch (error) {
        console.error('🔴 [GET /pdf/generar] Error en la operación:', error.message);
        
        if (pdfPath) {
            console.log('⚠️ Limpiando archivo temporal debido a un error...');
            deleteFile(pdfPath);
        }
        res.status(500).send({ error: `Error en el servidor: ${error.message}` });
    }
});


// ⚠️ Manejo de rutas no definidas
app.use((req, res) => {
    res.status(404).send("Ruta no encontrada. La única ruta activa es /pdf/generar/:libroId/:destinatarioId");
});


// --- 🚀 Iniciar el servidor ---
app.listen(port, () => {
    console.log(`\n🚀 Servidor Express escuchando en http://localhost:${port}`);
    console.log('\n--- Nueva Ruta Activa ---');
    console.log(`Para ejecutar, ve a: http://localhost:3000/pdf/generar/ID_LIBRO/ID_DESTINATARIO`);
});
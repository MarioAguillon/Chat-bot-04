// server.js (Versión COMPLETA y CORREGIDA con limpieza de archivos)
import express from 'express';
import { Pool } from 'pg'; 
import dotenv from 'dotenv';
// Importamos funciones avanzadas
import { sendEmailWithAttachment } from './mailer.js'; 
// ✅ Importamos la función de creación del PDF Y la función de limpieza
import { createEncryptedPDFWithData, deleteFile } from './pdf_creator.js'; 

dotenv.config(); // Carga las variables del archivo .env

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

// Verificación de conexión
pool.query('SELECT NOW()')
    .then(() => console.log('✅ [CONEXIÓN] Conexión exitosa a PostgreSQL.'))
    .catch(err => {
        console.error('❌ [CONEXIÓN] Fallo al conectar con PostgreSQL. Revisa tus credenciales en .env.');
        console.error(`Detalle: ${err.stack.split('\n')[0]}`);
    });


// -------------------------------------------------------------------
// 🔐 RUTA ÚNICA: CREAR PDF ENCRIPTADO Y ENVIAR (GET)
// -------------------------------------------------------------------
app.get('/pdf/generar/:id', async (req, res) => {
    const libroId = req.params.id; 
    
    // 💡 CORREO FIJO: REEMPLAZA ESTA DIRECCIÓN
    const destinatarios = "malaver6@gmail.com"; 
    
    // 🔑 Contraseña Fija (se puede cambiar por algo dinámico si se requiere)
    const password = "secreto1234"; 
    
    let libroData = {};
    let pdfPath = null; // Inicializamos para poder usarlo en el bloque finally

    try {
        // --- 1. CONSULTAR LA BASE DE DATOS (Lectura del libro) ---
        const result = await pool.query('SELECT titulo, autor, anio_publicacion FROM libros WHERE id = $1', [libroId]);

        if (result.rows.length === 0) {
            return res.status(404).send({ error: `Libro con ID ${libroId} no encontrado en la base de datos.` });
        }
        
        libroData = result.rows[0]; 

        // 2. Crear el PDF encriptado
        pdfPath = await createEncryptedPDFWithData(libroId, password, libroData); 

        // 3. Enviar el correo con el PDF adjunto
        await sendEmailWithAttachment(
            destinatarios, 
            `Reporte Encriptado Libro #${libroId}: ${libroData.titulo}`,
            `Adjunto encontrarás el reporte del libro #${libroId} del autor ${libroData.autor} (${libroData.anio_publicacion}). 
            
            IMPORTANTE: La contraseña para abrir el PDF es: ${password}`,
            pdfPath
        );

        // ✅ 4. LIMPIAR: Eliminar el archivo PDF temporal del servidor
        // Lo hacemos justo después de enviarlo para no desperdiciar espacio.
        deleteFile(pdfPath); 
        pdfPath = null; // Limpiamos la referencia

        res.status(200).send({
            mensaje: `PDF encriptado creado y enviado con éxito a ${destinatarios}`,
            datos_enviados: libroData,
            contraseña: password
        });

    } catch (error) {
        console.error('🔴 [GET /pdf/generar/:id] Error en la operación:', error.message);
        
        // Si el error ocurrió DESPUÉS de crear el PDF pero ANTES o DURANTE el envío, borramos el archivo.
        if (pdfPath) {
            console.log('⚠️ Intentando limpiar archivo temporal debido a un error...');
            deleteFile(pdfPath);
        }
        
        res.status(500).send({ error: `Error en el servidor: ${error.message}` });
    }
});


// ⚠️ Manejo de rutas no definidas
app.use((req, res) => {
    res.status(404).send("Ruta no encontrada. La única ruta activa es /pdf/generar/:id");
});


// --- 🚀 Iniciar el servidor ---
app.listen(port, () => {
    console.log(`\n🚀 Servidor Express (Conexión DB, Solo PDF) escuchando en http://localhost:${port}`);
    console.log('\n--- Única Ruta Activa ---');
    console.log(`Para ejecutar, ve a: http://localhost:3000/pdf/generar/ID_DEL_LIBRO`);
});
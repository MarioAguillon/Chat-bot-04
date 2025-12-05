// pdf_creator.js
import fs from 'fs';
import PDFDocument from 'pdfkit';
import path from 'path'; // 👈 Necesitamos 'path' para rutas consistentes

const TEMP_DIR = path.join(process.cwd(), 'temp_pdfs');

/**
 * Crea una carpeta temporal si no existe y define una ruta de archivo.
 */
function ensureTempDir() {
    if (!fs.existsSync(TEMP_DIR)){
        fs.mkdirSync(TEMP_DIR);
    }
}

// Función de creación y encriptación (uso de path.join para la ruta)
export async function createEncryptedPDFWithData(id, password, data) { 
    ensureTempDir(); // Asegura que el directorio exista
    
    return new Promise((resolve, reject) => {
        // La ruta del archivo temporal debe estar en una carpeta controlada
        const filePath = path.join(TEMP_DIR, `reporte_libro_${id}_secreto.pdf`);

        const doc = new PDFDocument({
            info: {
                Title: `Reporte Libro ${id}`,
                Author: data.autor || 'Sistema'
            },
            userPassword: password, // ✅ Esto encripta el PDF
            permissions: {
                modifying: false, 
                annotating: false
            }
        });

        doc.pipe(fs.createWriteStream(filePath));

        // -------------------------------------------------------------
        // Contenido Dinámico
        // -------------------------------------------------------------
        doc.fontSize(25).text(`Reporte Oficial de Libro #${id}`, 100, 100);
        doc.moveDown();
        doc.fontSize(14).text(`Título: ${data.titulo}`); 
        doc.text(`Autor: ${data.autor}`);
        doc.text(`Año de Publicación: ${data.anio_publicacion}`);
        doc.moveDown();
        doc.fontSize(12).text(`Este documento está encriptado. Contraseña: ${password}`);
        
        doc.end();

        doc.on('end', () => resolve(filePath));
        doc.on('error', (err) => reject(err));
    });
}

// Función para la limpieza que usará server.js
export function deleteFile(filePath) {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`🗑️ Archivo temporal eliminado: ${filePath}`);
        }
    } catch (error) {
        console.error(`❌ Error al eliminar el archivo ${filePath}:`, error.message);
    }
}
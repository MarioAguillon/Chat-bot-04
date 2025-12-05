// mailer.js (Código CORREGIDO y COMPLETO para Adjuntos)
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Configuración del transportador para Gmail (lee desde .env)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS 
    }
});

/**
 * Función para enviar correo. 
 * Acepta la ruta de un archivo local (attachmentPath) para adjuntarlo.
 * Si no se pasa attachmentPath, funciona como envío de correo normal (para la ruta /tareas/crear).
 */
export async function sendEmailWithAttachment(to, subject, text, attachmentPath = null) {
    const attachments = [];
    
    // Si se proporciona una ruta de adjunto (como el PDF), la agrega
    if (attachmentPath) {
        attachments.push({
            filename: attachmentPath.split(/[/\\]/).pop(), // Obtiene solo el nombre del archivo (funciona en Windows y Linux)
            path: attachmentPath 
        });
    }

    const mailOptions = {
        from: process.env.MAIL_USER,
        to: to, // Acepta un correo o una cadena de correos separados por comas
        subject: subject,
        text: text,
        attachments: attachments // Aquí se adjunta el PDF (si existe)
    };

    try {
        let info = await transporter.sendMail(mailOptions);
        console.log(`✉️ Correo enviado a ${to}: ${info.response}`);
        return info;
    } catch (error) {
        console.error("❌ Error al enviar correo:", error);
        throw new Error(`Fallo en el envío del correo: ${error.message}`); 
    }
}
// telegram_bot.js (CÓDIGO FINAL LIMPIO Y CON TRAZABILIDAD EN CONSOLA)
import TelegramBot from 'node-telegram-bot-api';
import dotenv from 'dotenv';
import { Pool } from 'pg'; 

dotenv.config();

const token = process.env.TELEGRAM_TOKEN;
const bot = new TelegramBot(token, { polling: true });

// -------------------------------------------------------------------
// CONEXIÓN A POSTGRESQL
// -------------------------------------------------------------------
const pool = new Pool({
    user: process.env.PG_USER,         
    host: process.env.PG_HOST,
    database: process.env.PG_DATABASE,  
    password: process.env.PG_PASSWORD, 
    port: process.env.PG_PORT || 5432,         
});

console.log('[INFO] Chatbot de Telegram iniciado y conectado a PostgreSQL...');

// -------------------------------------------------------------------
// COMANDOS DEL BOT (Manejo de la tabla 'libros')
// -------------------------------------------------------------------

// 1. Comando /start
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    // TRAZABILIDAD EN CONSOLA
    console.log(`[START] Usuario ${msg.from.first_name} (${chatId}) ha iniciado el bot.`);
    bot.sendMessage(chatId, `Hola ${msg.from.first_name}!
Soy el Bot de Consulta de Libros.

Comandos disponibles:
/libros - Muestra los 5 libros más recientes.
/libro <ID> - Busca un libro por su ID.
`);
});

// 2. Comando /libros (Muestra los 5 libros más recientes)
bot.onText(/\/libros/, async (msg) => {
    const chatId = msg.chat.id;
    // TRAZABILIDAD EN CONSOLA
    console.log(`[COMANDO] Usuario ${msg.from.first_name} (${chatId}) solicitó /libros. Ejecutando consulta...`);


    try {
        const query = 'SELECT id, titulo, autor FROM libros ORDER BY id DESC LIMIT 5';
        const result = await pool.query(query);

        // TRAZABILIDAD EN CONSOLA (Muestra los datos consultados)
        console.log(`[RESULTADO] Consulta /libros exitosa. Registros encontrados: ${result.rows.length}`);
        console.log('Datos devueltos:', result.rows.map(r => r.titulo));

        if (result.rows.length === 0) {
            return bot.sendMessage(chatId, 'No hay libros registrados en la base de datos.');
        }

        let mensaje = '📚 **Últimos 5 libros registrados:**\n\n'; // Mantenemos el emoji en el mensaje de Telegram
        result.rows.forEach(libro => {
            mensaje += `**ID:** ${libro.id}\n`;
            mensaje += `**Título:** ${libro.titulo}\n`;
            mensaje += `**Autor:** ${libro.autor}\n`;
            mensaje += '---\n';
        });

        bot.sendMessage(chatId, mensaje, { parse_mode: 'Markdown' });
        
    } catch (error) {
        bot.sendMessage(chatId, 'Hubo un error al consultar la base de datos.');
        console.error('[ERROR] Error de BD al listar libros:', error);
    }
});


// 3. Comando /libro <ID> (Busca un libro por su ID)
bot.onText(/\/libro (\d+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const libroId = parseInt(match[1]);

    // TRAZABILIDAD EN CONSOLA
    console.log(`[COMANDO] Usuario ${msg.from.first_name} (${chatId}) solicitó /libro ${libroId}. Ejecutando consulta...`);

    try {
        const query = 'SELECT titulo, autor, anio_publicacion FROM libros WHERE id = $1';
        const result = await pool.query(query, [libroId]);

        // TRAZABILIDAD EN CONSOLA (Muestra los datos consultados)
        if (result.rows.length > 0) {
            console.log(`[RESULTADO] Consulta /libro ${libroId} exitosa. Título: ${result.rows[0].titulo}`);
        } else {
            console.log(`[RESULTADO] Consulta /libro ${libroId} fallida. Libro no encontrado.`);
        }

        if (result.rows.length === 0) {
            return bot.sendMessage(chatId, `El libro con ID ${libroId} no fue encontrado.`);
        }

        const libro = result.rows[0];
        const mensaje = `📖 **Detalle del Libro #${libroId}**:\n\n` + // Mantenemos el emoji en el mensaje de Telegram
                        `**Título:** ${libro.titulo}\n` +
                        `**Autor:** ${libro.autor}\n` +
                        `**Año:** ${libro.anio_publicacion}`;

        bot.sendMessage(chatId, mensaje, { parse_mode: 'Markdown' });

    } catch (error) {
        bot.sendMessage(chatId, 'Hubo un error al buscar el libro en la base de datos.');
        console.error('Error de BD al buscar libro por ID:', error);
    }
});


// Manejo de mensajes de texto simple
bot.on('message', (msg) => {
    const chatId = msg.chat.id;
    if (msg.text.startsWith('/')) return; // Ignora comandos no manejados
    
    // TRAZABILIDAD EN CONSOLA
    console.log(`[MENSAJE] Usuario ${msg.from.first_name} envió texto no reconocido: "${msg.text}"`);

    // El bot responde a mensajes que no son comandos
    bot.sendMessage(chatId, `Escribe un comando como /libros o /libro <ID> para interactuar.`);
});
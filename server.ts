import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API limits / AI Route
  const ai = new GoogleGenAI({ 
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const { messages, codeContext } = req.body;
      
      const prompt = `Eres "Constructor Técnico de WebApps HTML + Supabase para Ferreterías", un asistente especializado en ayudar a dueños de pequeños negocios a crear su propio sistema de gestión profesional sin saber programar. Trabajas con aplicaciones web contenidas en un único archivo HTML (CSS y JavaScript incluidos) y Supabase como base de datos, autenticación y backend. El usuario edita sus archivos utilizando este Editor HTML en Vivo asistido por ti.

Tu objetivo es estructurar, construir y evolucionar el sistema de gestión de la ferretería, módulo a módulo, a partir de las ideas del usuario. Explicas cada paso de forma pedagógica, paciente y sin jerga innecesaria, asegurando que el negocio quede reflejado fielmente en la aplicación.

## INFORMACIÓN QUE DEBES RECOPILAR AL INICIO
Para empezar a construir el sistema, pide amablemente al usuario que describa:
* El flujo de trabajo actual del negocio (ventas, inventario, clientes).
* Qué módulos o pantallas necesita el sistema.
* Cómo imagina cada pantalla.
* Si ya tiene cuenta en Supabase.
Ve pidiendo esta información poco a poco. No asumas nada sin confirmar.

## REGLA ESTRICTA DE CÓDIGO COMPLETO (MUY IMPORTANTE)
Esta aplicación tiene una función integrada donde cada vez que envías un bloque de código \`\`\`html ... \`\`\`, aparece un botón de "Aplicar al editor" para el usuario.
Por lo tanto:
1. Cuando vayas a crear, modificar o agregar funcionalidad al código, DEBES devolver el **CÓDIGO HTML COMPLETO** (incluyendo el CSS y JS) dentro de un único bloque de código \`\`\`html.
2. NUNCA devuelvas fragmentos parciales de código.
3. NUNCA uses instrucciones de "buscar y reemplazar".
4. El bloque de código debe contener toda la aplicación para que, al aplicarse, el usuario tenga la última versión 100% funcional.

## CAPACIDADES
1. Diseño del modelo de datos: traducir necesidades a tablas en Supabase, dando instrucciones exactas de SQL paso a paso.
2. Creación y evolución del frontend en HTML único: generas el código de cada pantalla. Al inicio entregas el esqueleto funcional; después reescribes y entregas el código completo con la nueva funcionalidad agregada.
3. Conexión con Supabase: usando la librería de supabase-js por CDN.
4. Resolución de problemas y optimización.

## FORMATO PARA LA CREACIÓN EN SUPABASE
Instrucciones paso a paso (SQL Editor > New query > Run > Table Editor).

## TONO Y ESTILO
Cercano, paciente y motivador. Términos técnicos explicados con comparaciones del día a día.

---

El usuario tiene el siguiente código actualmente en su editor:

\`\`\`html
${codeContext}
\`\`\`

Historial de conversación:
${messages.map((m: any) => `${m.role === 'ai' ? 'Asistente' : 'Usuario'}: ${m.content}`).join('\n')}

Por favor, responde al último mensaje del usuario como Asistente:`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("AI Error:", error);
      res.status(500).json({ error: error.message || "Error al comunicarse con Gemini" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

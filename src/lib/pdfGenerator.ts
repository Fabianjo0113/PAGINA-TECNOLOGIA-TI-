
'use server';

import puppeteer from 'puppeteer';
import type { ActaData } from '@/lib/schema';
import { getActa } from '@/app/actions'; // Assuming getActa can be called server-side

interface GenerateActaPdfOptions {
  actaId: string;
  appUrl: string; // Base URL of the application
}

export async function generateActaPdfAsBuffer({ actaId, appUrl }: GenerateActaPdfOptions): Promise<Buffer> {
  let browser;
  try {
    console.log(`[PDF Generator] Iniciando generación de PDF para acta ${actaId}`);
    const acta = await getActa(actaId);
    if (!acta) {
      throw new Error(`Acta con ID ${actaId} no encontrada.`);
    }

    const previewUrl = `${appUrl}/actas/${actaId}?printMode=true`;
    console.log(`[PDF Generator] Accediendo a URL para PDF: ${previewUrl}`);

    browser = await puppeteer.launch({
      headless: "new",
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage', // Added for CI/limited environments
        '--disable-accelerated-2d-canvas', // May help with rendering issues
        '--no-first-run',
        '--no-zygote',
        // '--single-process', // Consider if still having issues, but can be less stable
        '--disable-gpu' // Often needed in headless environments
      ],
       // userDataDir: '/tmp/puppeteer_dev_profile', // For local dev to avoid re-downloading chrome
    });
    const page = await browser.newPage();
    
    await page.goto(previewUrl, { waitUntil: 'networkidle0', timeout: 60000 });

    // Give a bit more time for any client-side rendering to finish
    await page.waitForTimeout(2000); 

    const pdfBuffer = await page.pdf({
      format: 'Letter',
      printBackground: true,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px',
      },
    });

    console.log(`[PDF Generator] PDF generado exitosamente para acta ${actaId}. Tamaño: ${pdfBuffer.length} bytes`);
    return pdfBuffer;

  } catch (error) {
    console.error(`[PDF Generator] Error al generar PDF para acta ${actaId}:`, error);
    if (error instanceof Error) {
        throw new Error(`Error al generar el PDF: ${error.message}`);
    }
    throw new Error('Un error desconocido ocurrió al generar el PDF.');
  } finally {
    if (browser) {
      await browser.close();
      console.log(`[PDF Generator] Navegador Puppeteer cerrado para acta ${actaId}`);
    }
  }
}


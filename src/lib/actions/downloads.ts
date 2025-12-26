
'use server';

import puppeteer from 'puppeteer';

export async function generatePdfFromHtml(
  htmlContent: string, 
  fileName: string, 
  orientation: 'portrait' | 'landscape' = 'portrait'
): Promise<{ success: boolean; pdfData?: string; error?: string }> {
  let browser;
  try {
    // Launch a headless browser
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();

    // Set the HTML content of the page
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    // Generate the PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      orientation: orientation,
    });

    await browser.close();

    // Convert the buffer to a base64 string to send to the client
    return { success: true, pdfData: pdfBuffer.toString('base64') };

  } catch (error: any) {
    console.error("Error generating PDF with Puppeteer:", error);
    if (browser) {
      await browser.close();
    }
    return { success: false, error: error.message };
  }
}

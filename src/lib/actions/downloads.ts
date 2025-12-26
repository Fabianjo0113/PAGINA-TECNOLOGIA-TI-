
'use server';

import puppeteer from 'puppeteer';

// This is a server-only action
export async function generatePdfFromHtml(
    html: string,
    fileName: string,
    orientation: 'portrait' | 'landscape' = 'portrait'
): Promise<{ success: boolean; pdfData?: string; error?: string }> {
    let browser = null;
    try {
        // Launch Puppeteer. The `executablePath` might need adjustment based on your deployment environment.
        // In many serverless environments, you might need to use a library like `chrome-aws-lambda`.
        browser = await puppeteer.launch({ 
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox'] 
        });

        const page = await browser.newPage();
        
        // Set a reasonable viewport size
        await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });

        // Set the HTML content
        await page.setContent(html, { waitUntil: 'networkidle0' });

        // Generate the PDF as a buffer
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            landscape: orientation === 'landscape',
            margin: {
                top: '10mm',
                right: '10mm',
                bottom: '10mm',
                left: '10mm',
            },
        });
        
        // Return the PDF as a base64 string
        return { success: true, pdfData: pdfBuffer.toString('base64') };

    } catch (error: any) {
        console.error('Error generating PDF with Puppeteer:', error);
        return { success: false, error: error.message };
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

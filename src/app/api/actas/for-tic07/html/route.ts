import { NextResponse } from 'next/server'
import { buildFOR_TIC07_HTML } from '@/lib/export/for_tic07_html'
import { uploadHtmlToStorage } from '@/lib/storageHtml'
import type { EntregaRetiroActaData } from '@/lib/schema'

export async function POST(request: Request) {
  try{
    const acta: EntregaRetiroActaData = await request.json() // objeto ActaData desde tu front
    if(!acta || !acta.noCaso){
      return NextResponse.json({ error:'Faltan datos (noCaso)' }, { status:400 })
    }

    const html = buildFOR_TIC07_HTML(acta)
    const safeNoCaso = String(acta.noCaso).replace(/[^A-Za-z0-9-_]/g,'_')
    const path = `actas_html/FOR-TIC-07_${safeNoCaso}_${Date.now()}.html`

    const { url } = await uploadHtmlToStorage(path, html)
    return NextResponse.json({ url, path }, { status:200 })
  }catch(e:any){
    return NextResponse.json({ error: e.message || 'Error generando HTML' }, { status:500 })
  }
}

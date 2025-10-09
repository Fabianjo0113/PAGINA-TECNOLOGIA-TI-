import { NextResponse } from 'next/server';

const extensions = [
  {
    "id": 1,
    "name": "Fabian Jose Carbal Gonzalez",
    "department": "Tecnología de la Información",
    "extension": "101",
    "celular": "3001234567",
    "location": "Oficina Principal",
    "address": "Calle Falsa 123",
    "regional": "BOLIVAR SUR",
    "imageUrl": "https://i.ibb.co/LQrM2Th/image.png"
  },
  {
    "id": 2,
    "name": "Jose Gregorio Dominguez Madera",
    "department": "Tecnología de la Información",
    "extension": "102",
    "celular": "3002345678",
    "location": "Oficina Principal",
    "address": "Avenida Siempre Viva 742",
    "regional": "REGIONAL SUCRE",
    "imageUrl": "https://i.ibb.co/fQd8gD7/image.png"
  },
  {
    "id": 3,
    "name": "Diana Carolina Giraldo Rosero",
    "department": "Gerencia de TI",
    "extension": "103",
    "celular": "3003456789",
    "location": "Oficina Principal",
    "address": "Calle 1, #2-3",
    "regional": "BOLIVAR CENTRO",
    "imageUrl": "https://i.ibb.co/yN9X7dC/image.png"
  },
  {
    "id": 4,
    "name": "Usuario de Prueba",
    "department": "Recursos Humanos",
    "extension": "201",
    "celular": "3101234567",
    "location": "Sede Norte",
    "address": "Carrera 5, #6-7",
    "regional": "REGIONAL ATLANTICO",
    "imageUrl": "https://i.ibb.co/LQrM2Th/image.png"
  }
];

export async function GET() {
  return NextResponse.json(extensions);
}

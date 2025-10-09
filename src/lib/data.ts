export type Extension = {
  id: number;
  name: string;
  department: string;
  extension: string;
  celular: string;
  location?: string;
  address?: string;
  regional: Regional;
  imageUrl?: string;
};

export type Regional =
  | 'REGIONAL SUCRE'
  | 'REGIONAL CORDOBA'
  | 'BOLIVAR SUR'
  | 'BOLIVAR CENTRO'
  | 'REGIONAL MAGDALENA'
  | 'REGIONAL ATLANTICO';

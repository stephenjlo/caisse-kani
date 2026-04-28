export interface HydraCollection<T> {
  'hydra:member'?: T[];
  member?: T[];
  items?: T[];
  'hydra:totalItems'?: number;
  totalItems?: number;
}

export interface ApiResource {
  '@id'?: string;
  id?: number;
}

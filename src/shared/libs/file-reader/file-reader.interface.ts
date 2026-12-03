import { Offer } from '../../types/index.js';

export interface FileReader {
  read(): AsyncIterable<Offer>;
}

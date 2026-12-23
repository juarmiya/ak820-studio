import { AjazzApi } from '../../shared/types';

declare global {
  interface Window {
    ajazz: AjazzApi;
  }
}

export {};

import { useApp } from '../context/AppContext';
import { t } from './translations';

export function useT() {
  const { config } = useApp();
  return (key: string) => t(config.language, key);
}

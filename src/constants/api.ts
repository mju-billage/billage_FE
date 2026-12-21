import Config from 'react-native-config';

const FALLBACK_API_BASE_URL = 'https://billage.bluerack.org';

export const API_BASE_URL = Config.API_BASE_URL || FALLBACK_API_BASE_URL;
